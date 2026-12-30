/*
 * A lesson of the course, from its first card to its score (Phase 10, D-061; the varied flow: Phase 10.1). Pure: a
 * session is plain data, every rule takes the session and returns the next one, and randomness is passed in.
 *
 * The timeline. A session is a list of steps: the lesson's own, and the reviews the learner's mistakes add. Each step
 * is made once, with its options already in their random order and its illustrations chosen, and keeps a number of
 * its own (`uid`), so that everything shown for a step (recording, word, illustration, options, answer, selection)
 * is read from that one step and nothing of the previous one survives it.
 *
 * Order. A lesson is played as its steps are listed. A `varied` lesson draws the order inside each stage for every
 * session: no kind of exercise twice in a row where that can be avoided, and the terms taking turns. Stages keep
 * their order (recognising comes before spelling, spelling before writing), and cards are never moved.
 *
 * Illustrations. A term with several situations (`scenes`) shows them in turn, and a step never shows a picture the
 * step before it showed. A term with one illustration shows that one.
 *
 * Scoring. Only baseline steps count, and only the first answer about a term in a step:
 *   score = 100 × baseline answers right at the first attempt / baseline answers of the lesson
 * Cards, reviews, reinforcement and second attempts never change it, and neither do they change how far the lesson
 * is: progress is the baseline answers given out of the lesson's baseline answers, whatever else is shown.
 *
 * Repetition (the teaching specification's proposal). After a wrong first answer about a term, the term comes back
 * after two other questions and again after four more, with this lesson's vocabulary only. A question that was a
 * choice comes back in another form each time (heard → seen, seen → heard: REVIEW_FORMS); a spelling or sentence
 * question comes back as it was, because the spelling or the sentence is what was missed. A `varied` lesson brings
 * every mistake back as another kind of exercise (VARIED_FORMS), spelling included: a missing letter as tiles to
 * build, tiles as a missing letter. After three wrong answers in a row about the same term, its card is shown again
 * first. A term already waiting for a review gets no second queue, and no term is reviewed more than REVIEW_CAP
 * times, so a lesson always ends.
 */
import { shuffle } from '../map/lesson-session';
import { tilesOf } from './answers';
import {
  assessedTerms,
  baselineAnswers,
  lessonOf,
  scenesOf,
  termOf,
  type ChoiceKind,
  type CourseLesson,
  type CoursePack,
  type CourseRandom,
  type ExerciseKind,
  type ExerciseSpec,
} from './types';

/** Questions between a mistake and its first review, and between the first review and the second. */
export const REVIEW_GAPS = [2, 4] as const;
/** Wrong answers in a row about one term before its card is shown again. */
export const GUIDED_AFTER = 3;
/** The most reviews one term gets in one session. */
export const REVIEW_CAP = 6;
/**
 * The forms a missed choice question takes when it comes back, the first time and the second: never its own, so the
 * learner meets the term another way ("if they chose the picture by ear, later they see the picture and look for
 * the word"). A term without a recording is never asked by ear.
 */
export const REVIEW_FORMS: Readonly<Record<ChoiceKind, readonly [ChoiceKind, ChoiceKind]>> = {
  'listen-image': ['image-word', 'read-image'],
  'read-image': ['image-word', 'listen-image'],
  'image-word': ['listen-image', 'read-image'],
};
/** A missed situation comes back as a choice: which one, the first time and the second. */
const SITUATION_FORMS = {
  match: ['read-image', 'image-word'],
  fits: ['image-word', 'read-image'],
  dialogue: ['listen-image', 'read-image'],
  story: ['image-word', 'listen-image'],
} as const satisfies Partial<Record<ExerciseKind, readonly [ChoiceKind, ChoiceKind]>>;
/**
 * A varied lesson's spelling mistakes come back as another spelling exercise first, then as they were:
 * a missing letter as tiles, tiles as a missing letter (when the lesson has one for the term), a typed word as tiles.
 */
export const VARIED_FORMS = {
  'missing-letter': ['build-word', 'missing-letter'],
  'build-word': ['missing-letter', 'build-word'],
  'write-word': ['build-word', 'write-word'],
} as const satisfies Partial<Record<ExerciseKind, readonly [ExerciseKind, ExerciseKind]>>;
/** How many orders of a stage are drawn to find one without the same kind twice in a row. */
const ORDER_TRIES = 24;
/** A card shows this many further situations of its term beside the first. */
export const CARD_EXTRA_SCENES = 2;

export type StepOrigin = 'plan' | 'review' | 'guided';
export type Step = Readonly<{
  uid: number;
  spec: ExerciseSpec;
  origin: StepOrigin;
  /** Counted in the score: a baseline exercise of the lesson's own plan. */
  baseline: boolean;
  /** Choice kinds and sentences: the terms offered, in display order. Match: the words' order. */
  options: readonly string[];
  /** Match: the illustrations' order. Missing letter: the keys' order. Building: the tiles' order. */
  second: readonly string[];
  /** The illustration each term is shown with in this step, by term id. */
  art: Readonly<Record<string, string>>;
  /** A card: further situations of its term, shown beside the first. */
  also: readonly string[];
}>;

export type CourseSession = Readonly<{
  pack: string;
  lesson: string;
  steps: readonly Step[];
  /** The step shown; past the last one the lesson is complete. */
  at: number;
  /** The next step's uid. */
  seq: number;
  /** First answers by `${uid}:${term}`: right or wrong. */
  marks: Readonly<Record<string, boolean>>;
  /** Baseline answers given, and those right at the first attempt. */
  answered: number;
  first: number;
  /** The lesson's baseline answers (the score's denominator). */
  total: number;
  /** Wrong first answers in a row, by term. */
  fails: Readonly<Record<string, number>>;
  /** Reviews added so far, by term. */
  reviews: Readonly<Record<string, number>>;
  /** Every wrong first answer, reviews included (the summary's "to practise again"). */
  missed: Readonly<Record<string, number>>;
  /** How many illustrations of each term have been given out: where its turn of situations stands. */
  scenes: Readonly<Record<string, number>>;
}>;

export type CourseScore = Readonly<{ first: number; total: number; percent: number }>;

/** What making a step needs besides its exercise. `scenes` is counted on as illustrations are given out. */
type Maker = {
  pack: CoursePack;
  lesson: CourseLesson;
  random: CourseRandom;
  scenes: Record<string, number>;
};

const artsOf = (step: Step | undefined): string[] =>
  step ? [...Object.values(step.art), ...step.also] : [];

/**
 * The term's next illustration in its turn that is not among `avoid`, nor among `rather` (lists of illustrations
 * it would rather not repeat, the first list mattering most). Where a term has too few illustrations for that, the
 * lists are given up from the last one; `avoid` is given up last, and then the term's next illustration is taken.
 */
function nextScene(
  maker: Maker,
  term: string,
  avoid: Set<string>,
  rather: readonly (readonly string[])[] = [],
): string {
  const found = termOf(maker.pack, term);
  if (!found) return '';
  const pool = scenesOf(found),
    from = maker.scenes[term] ?? 0;
  let skip = -1;
  for (let keep = rather.length; keep >= 0 && skip < 0; keep--) {
    const among = new Set([...avoid, ...rather.slice(0, keep).flat()]);
    skip = pool.findIndex((_, i) => !among.has(pool[(from + i) % pool.length] ?? ''));
  }
  if (skip < 0) skip = 0;
  maker.scenes[term] = from + skip + 1;
  const art = pool[(from + skip) % pool.length] ?? found.art;
  avoid.add(art);
  return art;
}

/** The terms a step shows an illustration of. */
function pictured(spec: ExerciseSpec, options: readonly string[]): readonly string[] {
  switch (spec.kind) {
    case 'listen-image':
    case 'read-image':
      return options;
    case 'match':
    case 'story':
      return spec.terms;
    case 'fits':
      return [spec.scene];
    case 'missing-word':
      return [];
    default:
      return [spec.term];
  }
}

/**
 * `near`: the illustrations of the steps beside this one, which it does not repeat. `rather`: those a step added
 * after a mistake would rather not repeat (nextScene): the word comes back in another situation.
 */
function makeStep(
  maker: Maker,
  spec: ExerciseSpec,
  origin: StepOrigin,
  uid: number,
  near: readonly string[],
  rather: readonly (readonly string[])[] = [],
): Step {
  const { lesson, random } = maker;
  let options: readonly string[] = [],
    second: readonly string[] = [];
  switch (spec.kind) {
    case 'listen-image':
    case 'read-image':
    case 'image-word':
    case 'missing-word':
    case 'substitute':
    case 'dialogue':
    case 'story':
      options = shuffle(spec.options ?? lesson.terms, random);
      break;
    case 'match':
      options = shuffle(spec.terms, random);
      second = shuffle(spec.terms, random);
      break;
    case 'missing-letter':
      second = shuffle(spec.letters, random);
      break;
    case 'build-word': {
      const word = tilesOf(termOf(maker.pack, spec.term)?.text[maker.pack.langs.target] ?? ''),
        tiles = [...word, ...(spec.extra ?? [])];
      second = shuffle(tiles, random);
      // Tiles that happen to lie in the word's own order would ask for nothing: drawn again, a few times at most.
      for (let i = 0; i < 4 && word.every((letter, at) => second[at] === letter); i++)
        second = shuffle(tiles, random);
      break;
    }
    default:
      break;
  }
  const avoid = new Set(near),
    art: Record<string, string> = {};
  pictured(spec, options).forEach((term, i) => {
    const pinned = spec.kind === 'story' ? spec.art?.[i] : undefined;
    if (pinned) avoid.add(pinned);
    art[term] = pinned ?? nextScene(maker, term, avoid, rather);
  });
  const card = spec.kind === 'intro' ? termOf(maker.pack, spec.term) : undefined,
    also = card
      ? Array.from({ length: Math.min(CARD_EXTRA_SCENES, scenesOf(card).length - 1) }, () =>
          nextScene(maker, card.id, avoid),
        )
      : [];
  return {
    uid,
    spec,
    origin,
    baseline: origin === 'plan' && !!spec.baseline,
    options,
    second,
    art,
    also,
  };
}

const termIn = (spec: ExerciseSpec): string | null =>
  spec.kind === 'match' || spec.kind === 'story' ? null : spec.term;
/** How much an order repeats itself: the same kind twice in a row weighs most, the same term twice a little. */
function repeats(order: readonly ExerciseSpec[], before: ExerciseSpec | undefined): number {
  let weight = 0,
    last = before;
  for (const spec of order) {
    if (last?.kind === spec.kind) weight += 10;
    if (last && termIn(last) !== null && termIn(last) === termIn(spec)) weight += 1;
    last = spec;
  }
  return weight;
}

/**
 * The order a varied lesson is played in: the stages as listed, the exercises of each stage in an order drawn for
 * this session that repeats itself as little as possible. A stage with a card in it is left as listed.
 */
export function arrange(specs: readonly ExerciseSpec[], random: CourseRandom): ExerciseSpec[] {
  const out: ExerciseSpec[] = [];
  for (let from = 0; from < specs.length;) {
    let to = from;
    while (to < specs.length && specs[to]?.stage === specs[from]?.stage) to++;
    const stage = specs.slice(from, to);
    from = to;
    if (stage.length < 2 || stage.some((spec) => spec.kind === 'intro')) {
      out.push(...stage);
      continue;
    }
    let best = stage,
      least = Infinity;
    for (let i = 0; i < ORDER_TRIES && least > 0; i++) {
      const order = shuffle(stage, random),
        weight = repeats(order, out.at(-1));
      if (weight < least) [best, least] = [order, weight];
    }
    out.push(...best);
  }
  return out;
}

/** The illustrations a story will show whatever comes before it: the step before it keeps clear of them. */
const pinnedArt = (spec: ExerciseSpec | undefined): readonly string[] =>
  spec?.kind === 'story' ? (spec.art ?? []) : [];

/** Starts a lesson; null when the pack has no such lesson. */
export function startSession(
  pack: CoursePack,
  lessonId: string,
  random: CourseRandom,
): CourseSession | null {
  const lesson = lessonOf(pack, lessonId);
  if (!lesson) return null;
  const maker: Maker = { pack, lesson, random, scenes: {} },
    specs = lesson.varied ? arrange(lesson.steps, random) : lesson.steps,
    steps: Step[] = [];
  specs.forEach((spec, i) => {
    steps.push(
      makeStep(maker, spec, 'plan', i + 1, [...artsOf(steps.at(-1)), ...pinnedArt(specs[i + 1])]),
    );
  });
  return {
    pack: pack.id,
    lesson: lesson.id,
    steps,
    at: 0,
    seq: steps.length + 1,
    marks: {},
    answered: 0,
    first: 0,
    total: baselineAnswers(lesson),
    fails: {},
    reviews: {},
    missed: {},
    scenes: maker.scenes,
  };
}

export const currentStep = (s: CourseSession): Step | null => s.steps[s.at] ?? null;
export const isComplete = (s: CourseSession): boolean => s.at >= s.steps.length;
const key = (step: Step, term: string): string => `${String(step.uid)}:${term}`;
/** The first answer about `term` in `step`: true, false, or undefined while there is none. */
export const markOf = (s: CourseSession, step: Step, term: string): boolean | undefined =>
  s.marks[key(step, term)];
/** Whether every answer the step asks for has been given (a card or a recording asks for none). */
export const isAnswered = (s: CourseSession, step: Step): boolean =>
  assessedTerms(step.spec).every((term) => markOf(s, step, term) !== undefined);

/**
 * How a mistake in an exercise is reviewed, the first time (`nth` 0) and the second. A choice comes back as another
 * choice; a pair, a situation and a story as a choice about the one term that was missed; spelling as it was, or in
 * a varied lesson as another spelling exercise.
 */
function reviewSpec(
  pack: CoursePack,
  lesson: CourseLesson,
  spec: ExerciseSpec,
  term: string,
  nth: number,
): ExerciseSpec | null {
  const found = termOf(pack, term),
    heard = found?.audio[pack.langs.target] !== undefined,
    form = (forms: readonly ChoiceKind[]): ChoiceKind | undefined => {
      const possible = forms.filter((kind) => heard || kind !== 'listen-image');
      return possible[nth] ?? possible[0];
    },
    /**
     * The options a review keeps. A question about pictures offers two of them, so that each stays large enough
     * to read: the term and the first of the others.
     */
    kept = (
      kind: ChoiceKind,
      options: readonly string[] | undefined,
    ): readonly string[] | undefined =>
      options && options.length > 2 && kind !== 'image-word'
        ? [term, ...options.filter((id) => id !== term).slice(0, 1)]
        : options,
    same = (): ExerciseSpec => {
      const rest: { baseline?: boolean } & ExerciseSpec = { ...spec };
      delete rest.baseline;
      return rest;
    };
  switch (spec.kind) {
    case 'intro':
    case 'pronounce':
      return null;
    case 'match': {
      const kind = form(SITUATION_FORMS.match) ?? 'read-image';
      return { kind, stage: spec.stage, term, options: kept(kind, spec.terms) ?? spec.terms };
    }
    case 'fits':
    case 'story':
      return { kind: form(SITUATION_FORMS[spec.kind]) ?? 'image-word', stage: spec.stage, term };
    case 'dialogue':
    case 'listen-image':
    case 'read-image':
    case 'image-word': {
      const kind =
          form(spec.kind === 'dialogue' ? SITUATION_FORMS.dialogue : REVIEW_FORMS[spec.kind]) ??
          (spec.kind === 'dialogue' ? 'image-word' : spec.kind),
        options = kept(kind, spec.options);
      return { kind, stage: spec.stage, term, ...(options ? { options } : {}) };
    }
    case 'missing-letter':
    case 'build-word':
    case 'write-word': {
      if (!lesson.varied) return same();
      const kind = VARIED_FORMS[spec.kind][nth] ?? spec.kind,
        // Without tiles of the lesson's own, only a single word is built: an expression of two words would ask
        // for nothing.
        word = !!found && !/\s/.test(found.text[pack.langs.target].trim());
      if (kind === spec.kind) return same();
      if (kind === 'build-word') {
        // The lesson's own tiles for the term, with the letters that belong nowhere: a short word needs them.
        const own = lesson.steps.find((x) => x.kind === 'build-word' && x.term === term);
        if (own) return { ...own, stage: spec.stage, baseline: false };
        return word ? { kind, stage: spec.stage, term } : same();
      }
      if (kind === 'missing-letter') {
        const gap = lesson.steps.find((x) => x.kind === 'missing-letter' && x.term === term);
        return gap ? { ...gap, stage: spec.stage, baseline: false } : same();
      }
      return same();
    }
    default:
      return same();
  }
}

const asks = (step: Step): boolean => assessedTerms(step.spec).length > 0;
/** The index in `steps`, from `from` on, that lies just after `gap` more questions (the end when there are fewer). */
function after(steps: readonly Step[], from: number, gap: number): number {
  let seen = 0;
  for (let i = from; i < steps.length; i++) {
    if (seen === gap) return i;
    const step = steps[i];
    if (step && asks(step)) seen++;
  }
  return steps.length;
}

/**
 * Records the first answer about `term` in the step shown. A later answer about the same term in the same step (a
 * second attempt in place) changes nothing, and neither does an answer the step does not ask for.
 */
export function record(
  pack: CoursePack,
  s: CourseSession,
  term: string,
  correct: boolean,
  random: CourseRandom,
): CourseSession {
  const step = currentStep(s),
    lesson = lessonOf(pack, s.lesson);
  if (!step || !lesson || !assessedTerms(step.spec).includes(term)) return s;
  if (markOf(s, step, term) !== undefined) return s;
  const marks = { ...s.marks, [key(step, term)]: correct },
    answered = s.answered + (step.baseline ? 1 : 0),
    first = s.first + (step.baseline && correct ? 1 : 0);
  if (correct) return { ...s, marks, answered, first, fails: { ...s.fails, [term]: 0 } };

  const missed = { ...s.missed, [term]: (s.missed[term] ?? 0) + 1 },
    maker: Maker = { pack, lesson, random, scenes: { ...s.scenes } };
  let fails = (s.fails[term] ?? 0) + 1,
    seq = s.seq,
    added = s.reviews[term] ?? 0;
  const steps = s.steps.slice(),
    /**
     * A step put in at `place`: it repeats no illustration of the steps it comes between. A review would rather
     * not repeat the illustration of the exercise missed either, nor one that the same question about the term
     * was already asked with: the word comes back in a situation that question has not shown.
     */
    insert = (place: number, spec: ExerciseSpec, origin: StepOrigin): void => {
      const near = [...artsOf(steps[place - 1]), ...artsOf(steps[place])],
        asked = steps
          .filter((x) => x.spec.kind === spec.kind && termIn(x.spec) === term)
          .flatMap((x) => (x.art[term] ? [x.art[term]] : [])),
        rather = origin === 'review' ? [artsOf(step), asked] : [];
      steps.splice(place, 0, makeStep(maker, spec, origin, seq++, near, rather));
    };
  let from = s.at + 1;
  // Three in a row: the term's card comes back before anything else.
  if (fails >= GUIDED_AFTER) {
    fails = 0;
    insert(from, { kind: 'intro', stage: step.spec.stage, term }, 'guided');
    from++;
  }
  const waiting = steps
    .slice(from)
    .some((x) => x.origin === 'review' && assessedTerms(x.spec).includes(term));
  if (!waiting) {
    let at = from;
    for (const [nth, gap] of REVIEW_GAPS.entries()) {
      const spec = reviewSpec(pack, lesson, step.spec, term, nth);
      if (!spec || added >= REVIEW_CAP) break;
      const place = after(steps, at, gap);
      // A second review straight after the first, with no other question between them, would repeat it only.
      if (at !== from && !steps.slice(at, place).some(asks)) break;
      insert(place, spec, 'review');
      added++;
      at = place + 1;
    }
  }
  return {
    ...s,
    steps,
    seq,
    marks,
    answered,
    first,
    fails: { ...s.fails, [term]: fails },
    reviews: { ...s.reviews, [term]: added },
    missed,
    scenes: maker.scenes,
  };
}

/** The next step. A step that still waits for an answer is not left. */
export function advance(s: CourseSession): CourseSession {
  const step = currentStep(s);
  if (!step || !isAnswered(s, step)) return s;
  return { ...s, at: s.at + 1 };
}

export function score(s: CourseSession): CourseScore {
  return {
    first: s.first,
    total: s.total,
    percent: s.total ? Math.round((100 * s.first) / s.total) : 0,
  };
}

/**
 * How far the lesson is: the baseline answers given, out of the lesson's baseline answers. Cards, speaking practice
 * and reviews are shown without moving it, and nothing a learner does makes the lesson longer than it said it was.
 */
export const progress = (s: CourseSession): Readonly<{ done: number; total: number }> => ({
  done: Math.min(s.answered, s.total),
  total: s.total,
});
