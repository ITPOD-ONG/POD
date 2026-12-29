import { rng } from '../map/geometry';
import { checkBuilt, checkLetter, checkWritten, gapped, tilesOf } from './answers';
import { TWO_TERM_BASELINE } from './plan';
import {
  advance,
  currentStep,
  GUIDED_AFTER,
  isAnswered,
  isComplete,
  markOf,
  progress,
  record,
  REVIEW_CAP,
  REVIEW_FORMS,
  score,
  startSession,
  VARIED_FORMS,
  type CourseSession,
  type Step,
} from './session';
import {
  FATHER,
  FIXTURE_PACK as PACK,
  FIXTURE_RECORDINGS,
  HOUSE,
  MOTHER,
  SCHOOL,
} from './testing/fixtures';
import { assessedTerms, baselineAnswers, lessonOf, termOf, type ExerciseSpec } from './types';
import { validateCourse } from './validate';

const start = (lesson = 'P90L01', seed = 7): CourseSession => {
  const s = startSession(PACK, lesson, rng(seed));
  if (!s) throw new Error('no session');
  return s;
};
const step = (s: CourseSession): Step => {
  const x = currentStep(s);
  if (!x) throw new Error('no step');
  return x;
};
/** Answers everything the step asks, right or wrong, and goes on. */
const play = (s: CourseSession, right: (step: Step, term: string) => boolean): CourseSession => {
  const r = rng(99);
  let next = s;
  for (const term of assessedTerms(step(s).spec))
    next = record(PACK, next, term, right(step(s), term), r);
  return advance(next);
};
const finish = (s: CourseSession, right: (step: Step, term: string) => boolean): CourseSession => {
  let next = s,
    guard = 0;
  while (!isComplete(next)) {
    next = play(next, right);
    if (++guard > 500) throw new Error('the lesson does not end');
  }
  return next;
};
const kinds = (s: CourseSession): string[] => s.steps.map((x) => x.spec.kind);

describe('the standard two-term lesson', () => {
  it('has twenty baseline answers, the two pairs included, and cards that are not counted', () => {
    const lesson = lessonOf(PACK, 'P90L01');
    expect(lesson && baselineAnswers(lesson)).toBe(TWO_TERM_BASELINE);
    const s = start();
    expect(s.total).toBe(20);
    expect(kinds(s).slice(0, 4)).toEqual(['intro', 'listen-image', 'intro', 'listen-image']);
    expect(s.steps.filter((x) => x.spec.kind === 'intro').every((x) => !x.baseline)).toBe(true);
    expect(
      s.steps.filter((x) => x.spec.kind === 'match').map((x) => assessedTerms(x.spec).length),
    ).toEqual([2]);
    // by stage: 2 + 3 + 2 + 4 + 3 + 2 + 4, then reinforcement outside the baseline
    const byStage = new Map<number, number>();
    for (const x of s.steps)
      if (x.baseline)
        byStage.set(x.spec.stage, (byStage.get(x.spec.stage) ?? 0) + assessedTerms(x.spec).length);
    expect([...byStage.entries()]).toEqual([
      [1, 2],
      [2, 3],
      [3, 2],
      [4, 4],
      [5, 3],
      [6, 2],
      [7, 4],
    ]);
    expect(s.steps.filter((x) => x.spec.stage === 8).every((x) => !x.baseline)).toBe(true);
  });

  it('is a valid pack', () => {
    expect(validateCourse(PACK, FIXTURE_RECORDINGS)).toEqual([]);
  });

  it('scores 100 when every first answer is right, and adds no review', () => {
    const s = start(),
      done = finish(s, () => true);
    expect(score(done)).toEqual({ first: 20, total: 20, percent: 100 });
    expect(done.steps.length).toBe(s.steps.length);
    expect(done.answered).toBe(20);
  });

  it('offers the options in an order that the seed decides, never the answer first by rule', () => {
    const firstPlaces = new Set<number>();
    for (let seed = 1; seed <= 12; seed++) {
      const x = start('P90L01', seed * 104729 * 7919).steps[1];
      if (x?.spec.kind !== 'listen-image') throw new Error('not the listening step');
      expect([...x.options].sort()).toEqual([HOUSE, SCHOOL].sort());
      firstPlaces.add(x.options.indexOf(x.spec.term));
    }
    expect(firstPlaces.size).toBe(2);
  });
});

describe('first attempts and retries', () => {
  it('counts only the first answer about a term in a step', () => {
    let s = advance(start()); // past the first card
    const listen = step(s);
    s = record(PACK, s, HOUSE, false, rng(1));
    s = record(PACK, s, HOUSE, true, rng(1)); // a second attempt in place
    expect(markOf(s, listen, HOUSE)).toBe(false);
    expect(s.answered).toBe(1);
    expect(s.first).toBe(0);
  });

  it('ignores an answer the step does not ask for', () => {
    const s = advance(start());
    expect(record(PACK, s, SCHOOL, true, rng(1))).toBe(s);
    expect(record(PACK, start(), HOUSE, true, rng(1)).answered).toBe(0); // a card asks nothing
  });

  it('does not leave a step that still waits for an answer', () => {
    const s = advance(start());
    expect(advance(s)).toBe(s);
    expect(isAnswered(s, step(s))).toBe(false);
  });

  it('keeps the score at the first attempts when reviews are answered right', () => {
    // wrong once, on the first question only
    let wrong = true;
    const done = finish(start(), () => {
      const ok = !wrong;
      wrong = false;
      return ok;
    });
    expect(score(done)).toEqual({ first: 19, total: 20, percent: 95 });
    expect(done.answered).toBe(20);
    expect(done.missed).toEqual({ [HOUSE]: 1 });
  });

  it('scores each pair of a match by itself', () => {
    let s = start();
    while (step(s).spec.kind !== 'match') s = play(s, () => true);
    const before = s.first;
    s = record(PACK, s, HOUSE, false, rng(1)); // a wrong pairing charged to the card picked first
    s = record(PACK, s, SCHOOL, true, rng(1));
    expect(s.first - before).toBe(1);
    expect(isAnswered(s, step(s))).toBe(true);
  });
});

describe('repetition', () => {
  /** The lesson with the first question about HOUSE answered wrong. */
  const afterMistake = (): CourseSession => record(PACK, advance(start()), HOUSE, false, rng(3));
  const reviewsAt = (s: CourseSession): number[] =>
    s.steps.flatMap((x, i) => (x.origin === 'review' ? [i] : []));
  const questionsBetween = (s: CourseSession, a: number, b: number): number =>
    s.steps.slice(a + 1, b).filter((x) => assessedTerms(x.spec).length > 0).length;

  it('brings the term back after two other questions and again after four more', () => {
    const s = afterMistake(),
      [first, second] = reviewsAt(s);
    if (first === undefined || second === undefined) throw new Error('no reviews');
    expect(reviewsAt(s).length).toBe(2);
    expect(questionsBetween(s, s.at, first)).toBe(2);
    expect(questionsBetween(s, first, second)).toBe(4);
    // heard and missed: it comes back seen (picture → word), then read (word → picture), never as it was
    expect([first, second].map((i) => s.steps[i]?.spec.kind)).toEqual(['image-word', 'read-image']);
    for (const i of [first, second]) {
      const x = s.steps[i];
      if (!x) throw new Error('no step');
      expect(assessedTerms(x.spec)).toEqual([HOUSE]);
      expect(x.baseline).toBe(false);
      expect([...x.options].sort()).toEqual([HOUSE, SCHOOL].sort()); // this lesson's vocabulary only
    }
  });

  it('adds no second queue while a review of the term is waiting', () => {
    let s = afterMistake();
    const n = s.steps.length;
    s = advance(s);
    while (!assessedTerms(step(s).spec).includes(HOUSE)) s = play(s, () => true);
    s = record(PACK, s, HOUSE, false, rng(3));
    expect(s.steps.length).toBe(n);
  });

  it('reviews a late mistake at the end, once when no other question is left', () => {
    let s = start();
    while (s.at < s.steps.length - 3) s = play(s, () => true);
    // the last assessed step: the second word to write; only recordings of oneself follow
    expect(step(s).spec.kind).toBe('write-word');
    const n = s.steps.length;
    s = record(PACK, s, SCHOOL, false, rng(3));
    expect(s.steps.length).toBe(n + 1);
    expect(s.steps.at(-1)?.origin).toBe('review');
    const done = finish(s, () => true);
    expect(isComplete(done)).toBe(true);
  });

  it('shows the card again after three wrong answers in a row about the same term', () => {
    let s = afterMistake(),
      wrong = 1;
    s = advance(s);
    while (wrong < GUIDED_AFTER) {
      if (assessedTerms(step(s).spec).includes(HOUSE)) {
        s = record(PACK, s, HOUSE, false, rng(3));
        wrong++;
        if (wrong < GUIDED_AFTER) s = advance(s);
      } else s = play(s, () => true);
    }
    const next = s.steps[s.at + 1];
    expect(next?.origin).toBe('guided');
    expect(next?.spec).toMatchObject({ kind: 'intro', term: HOUSE });
    expect(s.fails[HOUSE]).toBe(0);
  });

  it('counts wrong answers in a row: a right one starts the count again', () => {
    let s = afterMistake();
    expect(s.fails[HOUSE]).toBe(1);
    s = advance(s);
    while (!assessedTerms(step(s).spec).includes(HOUSE)) s = play(s, () => true);
    s = record(PACK, s, HOUSE, true, rng(3));
    expect(s.fails[HOUSE]).toBe(0);
  });

  it('always ends, even when every answer is wrong', () => {
    const done = finish(start(), () => false);
    expect(score(done)).toEqual({ first: 0, total: 20, percent: 0 });
    expect(done.reviews[HOUSE]).toBeLessThanOrEqual(REVIEW_CAP);
    expect(done.reviews[SCHOOL]).toBeLessThanOrEqual(REVIEW_CAP);
    expect(done.steps.some((x) => x.origin === 'guided')).toBe(true);
    // however many reviews there were, the lesson was twenty answers long from its first step to its last
    expect(done.steps.length).toBeGreaterThan(25);
    expect(progress(done)).toEqual({ done: 20, total: 20 });
  });

  it('gives every step a number of its own, so nothing is shared between two steps', () => {
    const done = finish(start(), (_x, term) => term === SCHOOL);
    expect(new Set(done.steps.map((x) => x.uid)).size).toBe(done.steps.length);
  });

  it('reviews a pair as its word to recognise', () => {
    let s = start();
    while (step(s).spec.kind !== 'match') s = play(s, () => true);
    s = record(PACK, s, SCHOOL, false, rng(3));
    const reviews = s.steps.filter((x) => x.origin === 'review');
    expect(reviews.map((x) => x.spec.kind)).toEqual(['read-image', 'image-word']);
    expect(reviews.map((x) => assessedTerms(x.spec))).toEqual([[SCHOOL], [SCHOOL]]);
  });

  /** The kinds of the reviews a first mistake at the lesson's first step of `kind` adds. */
  const reviewKinds = (kind: ExerciseSpec['kind'], pack = PACK): string[] => {
    let s = startSession(pack, 'P90L01', rng(7));
    if (!s) throw new Error('no lesson');
    for (let x = currentStep(s); x && x.spec.kind !== kind; x = currentStep(s)) {
      for (const term of assessedTerms(x.spec)) s = record(pack, s, term, true, rng(5));
      s = advance(s);
    }
    const [term] = assessedTerms(step(s).spec);
    if (!term) throw new Error('nothing asked');
    return record(pack, s, term, false, rng(3))
      .steps.filter((x) => x.origin === 'review')
      .map((x) => x.spec.kind);
  };

  it('asks a missed choice question another way each time it comes back', () => {
    for (const kind of ['listen-image', 'read-image', 'image-word'] as const) {
      expect(REVIEW_FORMS[kind]).not.toContain(kind);
      expect(new Set(REVIEW_FORMS[kind]).size).toBe(2);
      expect(reviewKinds(kind), kind).toEqual([...REVIEW_FORMS[kind]]);
    }
  });

  it('never asks by ear about a term that has no recording', () => {
    const silent = { ...PACK, terms: PACK.terms.map((t) => ({ ...t, audio: {} })) };
    expect(reviewKinds('read-image', silent)).toEqual(['image-word', 'image-word']);
    expect(reviewKinds('image-word', silent)).toEqual(['read-image', 'read-image']);
  });

  it('brings a spelling question back as it was: the spelling is what was missed', () => {
    expect(reviewKinds('missing-letter')).toEqual(['missing-letter', 'missing-letter']);
    expect([...new Set(reviewKinds('write-word'))]).toEqual(['write-word']);
  });
});

describe('progress', () => {
  it('counts the baseline answers given out of twenty, whatever else is shown', () => {
    for (const lesson of ['P90L01', 'P90L03']) {
      let s = start(lesson),
        guard = 0;
      const seen: number[] = [];
      while (!isComplete(s)) {
        const before = progress(s),
          x = step(s);
        expect(before.total, lesson).toBe(20);
        seen.push(before.done);
        // every third question is missed, so cards and reviews are added on the way
        s = play(s, () => guard % 3 !== 0);
        const moved = progress(s).done - before.done;
        expect(moved, `${lesson} ${x.spec.kind} ${x.origin}`).toBe(
          x.baseline ? assessedTerms(x.spec).length : 0,
        );
        if (++guard > 500) throw new Error('the lesson does not end');
      }
      expect(
        s.steps.some((x) => x.origin === 'review'),
        lesson,
      ).toBe(true);
      expect(progress(s), lesson).toEqual({ done: 20, total: 20 });
      expect(seen).toEqual([...seen].sort((a, b) => a - b));
    }
  });

  it('gives no credit afterwards for an answer that was wrong at first', () => {
    // every baseline answer wrong, every review right: the reviews are practice, the score stays what it was
    const done = finish(start('P90L03'), (x) => x.origin !== 'plan');
    expect(score(done)).toEqual({ first: 0, total: 20, percent: 0 });
    expect(done.steps.filter((x) => x.origin === 'review').length).toBeGreaterThan(0);
  });
});

describe('a varied lesson', () => {
  const SEEDS = [1, 2, 3, 5, 8, 13, 21, 34, 55, 89];
  const planKinds = (s: CourseSession): string[] =>
    s.steps.filter((x) => x.origin === 'plan').map((x) => x.spec.kind);
  const arts = (x: Step): string[] => [...Object.values(x.art), ...x.also];

  it('has twenty baseline answers: two from each of ten kinds of exercise', () => {
    const s = start('P90L03'),
      byKind = new Map<string, number>();
    for (const x of s.steps)
      if (x.baseline)
        byKind.set(x.spec.kind, (byKind.get(x.spec.kind) ?? 0) + assessedTerms(x.spec).length);
    expect(s.total).toBe(20);
    expect(Object.fromEntries(byKind)).toEqual({
      'listen-image': 2,
      'read-image': 2,
      'image-word': 2,
      match: 2,
      fits: 2,
      'missing-letter': 2,
      'build-word': 2,
      'write-word': 2,
      dialogue: 2,
      story: 2,
    });
    expect(validateCourse(PACK, FIXTURE_RECORDINGS)).toEqual([]);
  });

  it('shows both cards first, and saying each word is a step every learner meets, never scored', () => {
    for (const seed of SEEDS) {
      const s = start('P90L03', seed);
      expect(planKinds(s).slice(0, 2)).toEqual(['intro', 'intro']);
      const say = s.steps.filter((x) => x.spec.kind === 'pronounce');
      expect(say.map((x) => assessedTerms(x.spec).length + (x.baseline ? 1 : 0))).toEqual([0, 0]);
      expect(say.map((x) => (x.spec.kind === 'pronounce' ? x.spec.term : '')).sort()).toEqual(
        [MOTHER, FATHER].sort(),
      );
    }
  });

  it('keeps the stages in order and never asks the same kind twice in a row', () => {
    const orders = new Set<string>();
    for (const seed of SEEDS) {
      const s = start('P90L03', seed),
        stages = s.steps.map((x) => x.spec.stage),
        kindsNow = planKinds(s);
      expect(stages, String(seed)).toEqual([...stages].sort((a, b) => a - b));
      kindsNow.slice(2).forEach((kind, i) => {
        if (i > 0)
          expect(kind, `seed ${String(seed)} step ${String(i + 3)}`).not.toBe(kindsNow[i + 1]);
      });
      orders.add(kindsNow.join(' '));
    }
    // the order is drawn for the session: ten sessions are not ten times the same lesson
    expect(orders.size).toBeGreaterThan(3);
  });

  it('asks for recognising before spelling, spelling before writing, and ends with the story', () => {
    for (const seed of SEEDS) {
      const order = planKinds(start('P90L03', seed)),
        last = (kind: string): number => order.lastIndexOf(kind),
        first = (kind: string): number => order.indexOf(kind);
      expect(last('image-word')).toBeLessThan(first('missing-letter'));
      expect(last('missing-letter')).toBeLessThan(first('build-word'));
      expect(last('build-word')).toBeLessThan(first('write-word'));
      expect(order.at(-1)).toBe('story');
    }
  });

  it('never shows a picture that the step before it showed, with or without mistakes', () => {
    for (const seed of SEEDS)
      for (const right of [() => true, (_x: Step, term: string) => term === MOTHER, () => false]) {
        const done = finish(start('P90L03', seed), right);
        done.steps.forEach((x, i) => {
          const before = done.steps[i - 1];
          if (before)
            expect(
              arts(x).filter((art) => arts(before).includes(art)),
              `seed ${String(seed)} step ${String(i + 1)} (${x.spec.kind} after ${before.spec.kind})`,
            ).toEqual([]);
        });
      }
  });

  it('shows every situation of a word, and shows its card with three of them', () => {
    const s = start('P90L03'),
      card = s.steps[0];
    if (!card) throw new Error('no card');
    expect(new Set(arts(card)).size).toBe(3);
    const shown = new Set(s.steps.flatMap(arts));
    for (const term of [MOTHER, FATHER])
      for (const scene of termOf(PACK, term)?.scenes ?? [])
        expect(shown.has(scene), scene).toBe(true);
  });

  it('never asks the same question about the same picture twice', () => {
    for (const seed of SEEDS) {
      const s = start('P90L03', seed),
        asked = s.steps.flatMap((x) =>
          x.spec.kind === 'intro' || x.spec.kind === 'match' || x.spec.kind === 'story'
            ? []
            : [`${x.spec.kind} ${x.spec.term} ${Object.values(x.art).join('+')}`],
        );
      expect(new Set(asked).size, String(seed)).toBe(asked.length);
    }
  });

  it('tells its story with the illustrations the content chose', () => {
    const story = start('P90L03').steps.at(-1);
    expect(story?.art).toEqual({ [MOTHER]: 'test.mother.3', [FATHER]: 'test.father.3' });
  });

  it('gives the tiles of a word with every letter it has, a repeated one twice, and the extra ones', () => {
    const s = start('P90L03'),
      tiles = (term: string): string[] => {
        const x = s.steps.find((y) => y.spec.kind === 'build-word' && y.spec.term === term);
        return [...(x?.second ?? [])].sort();
      };
    expect(tiles(MOTHER)).toEqual(['M', 'a', 'a', 'm']);
    expect(tiles(FATHER)).toEqual(['T', 'a', 'a', 'o', 't']);
    expect(tilesOf('Mama')).toEqual(['M', 'a', 'm', 'a']);
    expect(checkBuilt('Mama', ['M', 'a', 'm', 'a'])).toBe(true);
    expect(checkBuilt('Mama', ['M', 'a', 'a', 'm'])).toBe(false);
    expect(checkBuilt('Mama', ['M', 'a', 'm'])).toBe(false);
    expect(checkBuilt('Tata', ['T', 'a', 't', 'o'])).toBe(false);
  });

  /** The reviews a first mistake at the lesson's first step of `kind` adds. */
  const reviews = (kind: ExerciseSpec['kind'], seed = 7): Step[] => {
    let s = start('P90L03', seed);
    while (step(s).spec.kind !== kind) s = play(s, () => true);
    const asked = step(s),
      [term] = assessedTerms(asked.spec);
    if (!term) throw new Error('nothing asked');
    return record(PACK, s, term, false, rng(3)).steps.filter((x) => x.origin === 'review');
  };

  it('brings a spelling mistake back as another spelling exercise, then as it was', () => {
    for (const kind of ['missing-letter', 'build-word', 'write-word'] as const) {
      expect(VARIED_FORMS[kind][0]).not.toBe(kind);
      expect(
        reviews(kind).map((x) => x.spec.kind),
        kind,
      ).toEqual([...VARIED_FORMS[kind]]);
    }
  });

  it('builds a word again from the tiles the lesson gives it, the extra ones too', () => {
    // "Tata" is missed as a missing letter: it comes back to be built, from its own five tiles
    let s = start('P90L03');
    while (!(step(s).spec.kind === 'missing-letter' && assessedTerms(step(s).spec)[0] === FATHER))
      s = play(s, () => true);
    const again = record(PACK, s, FATHER, false, rng(3)).steps.find(
      (x) => x.origin === 'review' && x.spec.kind === 'build-word',
    );
    expect([...(again?.second ?? [])].sort()).toEqual(['T', 'a', 'a', 'o', 't']);
    expect(again?.baseline).toBe(false);
  });

  it('brings a missed situation back as a choice about the one word that was missed', () => {
    const expected = {
      fits: ['image-word', 'read-image'],
      dialogue: ['listen-image', 'read-image'],
      // the story is the lesson's last step: no other question is left to put between two reviews, so there is one
      story: ['image-word'],
      match: ['read-image', 'image-word'],
    } as const;
    for (const kind of ['fits', 'dialogue', 'story', 'match'] as const) {
      const added = reviews(kind);
      expect(
        added.map((x) => x.spec.kind),
        kind,
      ).toEqual([...expected[kind]]);
      expect(added.every((x) => assessedTerms(x.spec).length === 1 && !x.baseline)).toBe(true);
    }
  });

  it('brings a missed word back in another situation than the one it was missed in', () => {
    const kinds = [
      'listen-image',
      'read-image',
      'image-word',
      'fits',
      'missing-letter',
      'build-word',
      'write-word',
      'dialogue',
    ] as const;
    for (const seed of SEEDS)
      for (const kind of kinds) {
        let s = start('P90L03', seed);
        while (step(s).spec.kind !== kind) s = play(s, () => true);
        const asked = step(s),
          [term = ''] = assessedTerms(asked.spec),
          shown = asked.art[term],
          after = record(PACK, s, term, false, rng(3)),
          added = after.steps.filter((x) => x.origin === 'review');
        expect(added.length, `${kind} ${String(seed)}`).toBeGreaterThan(0);
        for (const review of added) {
          expect(review.art[term], `${kind} ${String(seed)}`).not.toBe(shown);
          // nor is it the question the lesson asks elsewhere, with the same picture
          const same = after.steps.filter(
            (x) =>
              x !== review &&
              x.spec.kind === review.spec.kind &&
              assessedTerms(x.spec).includes(term) &&
              x.art[term] === review.art[term],
          );
          expect(same, `${kind} ${String(seed)}: ${review.spec.kind}`).toEqual([]);
        }
      }
  });

  it('adds nothing for a learner who answers everything right', () => {
    const done = finish(start('P90L03'), () => true);
    expect(done.steps.every((x) => x.origin === 'plan')).toBe(true);
    expect(done.steps.length).toBe(22);
    expect(score(done)).toEqual({ first: 20, total: 20, percent: 100 });
  });

  it('refuses a story told with a picture that is not a situation of its word', () => {
    const broken = {
      ...PACK,
      lessons: PACK.lessons.map((l) =>
        l.id === 'P90L03'
          ? {
              ...l,
              steps: l.steps.map((x) =>
                x.kind === 'story' ? { ...x, art: ['test.father.1', 'test.mother.1'] } : x,
              ),
            }
          : l,
      ),
    };
    expect(validateCourse(broken, FIXTURE_RECORDINGS).join(' ')).toContain('is not a situation of');
  });
});

describe('a lesson of another length', () => {
  it('counts its own baseline answers', () => {
    const s = start('P90L02');
    expect(s.total).toBe(2);
    expect(kinds(s)).toEqual(['intro', 'intro', 'missing-word', 'substitute']);
    expect(score(finish(s, () => true)).percent).toBe(100);
  });
  it('does not start a lesson the pack does not have', () => {
    expect(startSession(PACK, 'P90L09', rng(1))).toBeNull();
  });
});

describe('writing', () => {
  const house = termOf(PACK, HOUSE),
    school = termOf(PACK, SCHOOL);
  if (!house || !school) throw new Error('fixture');

  it('accepts capitals and keeps the diacritics', () => {
    expect(checkWritten('Casă', 'casă', 'ro')).toBe('ok');
    expect(checkWritten('Casă', '  CASĂ ', 'ro')).toBe('ok');
    expect(checkWritten('Casă', 'casa', 'ro')).toBe('marks');
    expect(checkWritten('Casă', 'casâ', 'ro')).toBe('marks');
    expect(checkWritten('Casă', 'masă', 'ro')).toBe('wrong');
    expect(checkWritten('Casă', '   ', 'ro')).toBe('empty');
  });
  it('reads the cedilla letters of old keyboards as the comma-below letters', () => {
    expect(checkWritten('Școală', 'şcoală', 'ro')).toBe('ok');
    expect(checkWritten('Școală', 'scoala', 'ro')).toBe('marks');
  });
  it('accepts a phrase whatever the spaces around and between its words', () => {
    expect(checkWritten('Bună dimineața', 'bună   dimineața', 'ro')).toBe('ok');
    expect(checkWritten('Bună dimineața', 'buna dimineata', 'ro')).toBe('marks');
  });
  it('leaves one letter out and takes exactly that letter back', () => {
    expect(gapped('Casă', 3)).toEqual({ before: 'Cas', answer: 'ă', after: '' });
    expect(gapped('La revedere', 2)).toBeNull(); // a space is not a letter
    expect(gapped('Pa', 5)).toBeNull();
    const spec: ExerciseSpec & { kind: 'missing-letter' } = {
      kind: 'missing-letter',
      stage: 5,
      term: HOUSE,
      at: 3,
      letters: ['ă', 'a', 'â'],
    };
    expect(checkLetter(spec, house, 'ro', 'ă')).toBe(true);
    expect(checkLetter(spec, house, 'ro', 'a\u0306')).toBe(true); // the same letter, typed as a + breve
    expect(checkLetter(spec, house, 'ro', 'a')).toBe(false);
    expect(checkLetter(spec, house, 'ro', 'â')).toBe(false);
  });
});

describe('the validator', () => {
  const lesson = PACK.lessons[0];
  if (!lesson) throw new Error('fixture');
  const withTerms = (terms: typeof PACK.terms) => ({ ...PACK, terms });
  const notes = (pack: typeof PACK) => validateCourse(pack, FIXTURE_RECORDINGS).join('\n');

  it('refuses two options that mean the same', () => {
    const same = withTerms(PACK.terms.map((t) => ({ ...t, text: { ...t.text, hu: 'Szia' } })));
    expect(notes(same)).toContain('two options mean the same');
  });
  it('refuses two options with one illustration', () => {
    expect(notes(withTerms(PACK.terms.map((t) => ({ ...t, art: 'x' }))))).toContain(
      'two options share an illustration',
    );
  });
  it('refuses a recording that the manifest does not have', () => {
    expect(validateCourse(PACK, [`${HOUSE}.ro`]).join('\n')).toContain(`no recording ${SCHOOL}.ro`);
  });
  it('refuses a lesson whose baseline is not the one it declares', () => {
    const short = { ...PACK, lessons: [{ ...lesson, steps: lesson.steps.slice(0, -6) }] };
    expect(notes(short)).toContain('baseline answers, 20 expected');
  });
  it('refuses a question about a term before its card, and a key row without the answer', () => {
    const early = { ...PACK, lessons: [{ ...lesson, steps: lesson.steps.slice(1) }] };
    expect(notes(early)).toContain('is asked before its card');
    const keys = {
      ...PACK,
      lessons: [
        {
          ...lesson,
          steps: lesson.steps.map((x) =>
            x.kind === 'missing-letter' ? { ...x, letters: ['x', 'y'] } : x,
          ),
        },
      ],
    };
    expect(notes(keys)).toContain('the letter left out must be among the keys, once');
  });
  it('refuses a term id that is not of the stable form', () => {
    const odd = withTerms(PACK.terms.map((t, i) => (i ? t : { ...t, id: 'salut' })));
    expect(notes(odd)).toContain('not a term id');
  });
});
