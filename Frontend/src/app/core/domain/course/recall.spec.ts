import { rng } from '../map/geometry';
import { checkBuilt, isPhrase, tilesOf } from './answers';
import { variedTwoTermPlan } from './plan';
import {
  advance,
  currentStep,
  isComplete,
  progress,
  record,
  score,
  startSession,
  type CourseSession,
  type Step,
} from './session';
import { FATHER, FIXTURE_PACK, FIXTURE_RECORDINGS, HOUSE, MOTHER } from './testing/fixtures';
import { assessedTerms, baselineAnswers, type CoursePack, type ExerciseSpec } from './types';
import { validateCourse } from './validate';

/*
 * A lesson that brings earlier terms back (D-064). Test material only, as the fixtures are: two expressions of two
 * words each, taught after the lesson of "Mama" and "Tata", which they bring back.
 */
const GRANNY = 'P90L04T01',
  GRANDAD = 'P90L04T02',
  WOMAN = 'woman',
  MAN = 'man',
  scenes = (name: string): string[] => [1, 2, 3, 4, 5].map((n) => `test.${name}.${String(n)}`);

const lesson4 = (steps: ExerciseSpec[]): CoursePack['lessons'][number] => ({
  id: 'P90L04',
  terms: [GRANNY, GRANDAD],
  recall: [MOTHER, FATHER],
  baseline: 20,
  varied: true,
  steps,
});
const PLAN = variedTwoTermPlan(GRANNY, GRANDAD, {
  recall: [
    { kind: 'image-word', term: MOTHER, options: [MOTHER, FATHER, GRANDAD] },
    { kind: 'read-image', term: FATHER, options: [FATHER, GRANNY] },
  ],
  missing: [
    { at: 1, letters: ['u', 'o', 'a'] },
    { at: 1, letters: ['u', 'e', 'i'] },
  ],
  fits: [
    { says: 0, scene: 0 },
    { says: 1, scene: 0 },
  ],
  extra: [['meu'], ['mea']],
  offers: { 'image-word': [[GRANNY, GRANDAD, FATHER], null] },
  story: ['test.granny.3', 'test.grandad.3'],
});
const packWith = (steps: ExerciseSpec[] = PLAN): CoursePack => ({
  ...FIXTURE_PACK,
  terms: [
    ...FIXTURE_PACK.terms.map((t) =>
      t.id === MOTHER ? { ...t, said: WOMAN } : t.id === FATHER ? { ...t, said: MAN } : t,
    ),
    {
      id: GRANNY,
      text: { ro: 'Bunica mea', hu: 'A nagymamám' },
      audio: { ro: `${GRANNY}.ro` },
      art: 'test.granny.1',
      scenes: scenes('granny'),
      said: WOMAN,
    },
    {
      id: GRANDAD,
      text: { ro: 'Bunicul meu', hu: 'A nagypapám' },
      audio: { ro: `${GRANDAD}.ro` },
      art: 'test.grandad.1',
      scenes: scenes('grandad'),
      said: MAN,
    },
  ],
  lessons: [...FIXTURE_PACK.lessons, lesson4(steps)],
});
const PACK = packWith(),
  RECORDINGS = [...FIXTURE_RECORDINGS, `${GRANNY}.ro`, `${GRANDAD}.ro`],
  notes = (pack: CoursePack): string => validateCourse(pack, RECORDINGS).join('\n'),
  SEEDS = [1, 7, 23, 99, 2026];

const start = (seed = 7): CourseSession => {
  const s = startSession(PACK, 'P90L04', rng(seed));
  if (!s) throw new Error('no session');
  return s;
};
const step = (s: CourseSession): Step => {
  const x = currentStep(s);
  if (!x) throw new Error('no step');
  return x;
};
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
const recalled = (x: Step): boolean =>
  assessedTerms(x.spec).some((term) => term === MOTHER || term === FATHER);

describe('a lesson that brings earlier terms back (D-064)', () => {
  it('is a valid pack: the earlier terms are asked first, outside the twenty', () => {
    expect(validateCourse(PACK, RECORDINGS)).toEqual([]);
    const lesson = PACK.lessons[3];
    expect(lesson ? baselineAnswers(lesson) : 0).toBe(20);
    expect(PLAN.slice(0, 2)).toEqual([
      { kind: 'image-word', stage: 1, term: MOTHER, options: [MOTHER, FATHER, GRANDAD] },
      { kind: 'read-image', stage: 1, term: FATHER, options: [FATHER, GRANNY] },
    ]);
    // everything else stands one stage later than in a lesson that brings nothing back
    const plain = variedTwoTermPlan(GRANNY, GRANDAD, {
      missing: [
        { at: 1, letters: ['u', 'o', 'a'] },
        { at: 1, letters: ['u', 'e', 'i'] },
      ],
      fits: [
        { says: 0, scene: 0 },
        { says: 1, scene: 0 },
      ],
    });
    expect(PLAN.slice(2).map((x) => `${String(x.stage - 1)} ${x.kind}`)).toEqual(
      plain.map((x) => `${String(x.stage)} ${x.kind}`),
    );
  });

  it('asks what is brought back before the first card, whatever the order', () => {
    for (const seed of SEEDS) {
      const s = start(seed),
        firstCard = s.steps.findIndex((x) => x.spec.kind === 'intro');
      expect(firstCard, String(seed)).toBe(2);
      expect(s.steps.slice(0, firstCard).every(recalled), String(seed)).toBe(true);
      expect(s.steps.slice(firstCard).some(recalled), String(seed)).toBe(false);
      for (const x of s.steps.slice(0, firstCard)) {
        expect(x.baseline).toBe(false);
        expect(x.origin).toBe('plan');
      }
    }
  });

  it('keeps the score about the lesson’s own terms: a term brought back counts for nothing, right or wrong', () => {
    const right = finish(start(), () => true);
    expect(score(right)).toEqual({ first: 20, total: 20, percent: 100 });
    // both earlier terms missed: still twenty out of twenty, and the counter did not move for them
    let s = start();
    expect(progress(s)).toEqual({ done: 0, total: 20 });
    s = play(s, () => false);
    s = play(s, (x) => !recalled(x));
    expect(progress(s).done).toBe(0);
    const done = finish(s, () => true);
    expect(score(done)).toEqual({ first: 20, total: 20, percent: 100 });
    expect(Object.keys(done.missed).sort()).toEqual([FATHER, MOTHER].sort());
  });

  it('practises a missed earlier term again, with the options it was asked among and two pictures at most', () => {
    for (const seed of SEEDS) {
      let s = start(seed);
      while (assessedTerms(step(s).spec)[0] !== MOTHER) s = play(s, () => true);
      const after = record(PACK, s, MOTHER, false, rng(3)),
        added = after.steps.filter((x) => x.origin === 'review');
      expect(added.length, String(seed)).toBeGreaterThan(0);
      for (const review of added) {
        expect(assessedTerms(review.spec)).toEqual([MOTHER]);
        expect(review.baseline).toBe(false);
        expect(review.options).toContain(MOTHER);
        // never a term the learner has not met, and never the lesson's other "woman"
        for (const option of review.options) expect([MOTHER, FATHER, GRANDAD]).toContain(option);
        if (review.spec.kind !== 'image-word') expect(review.options).toHaveLength(2);
      }
      expect(isComplete(finish(after, () => true))).toBe(true);
    }
  });

  it('offers an earlier term among the options of the lesson’s own questions', () => {
    const s = start(),
      asked = s.steps.find((x) => x.spec.kind === 'image-word' && x.spec.term === GRANNY);
    expect([...(asked?.options ?? [])].sort()).toEqual([GRANNY, GRANDAD, FATHER].sort());
    expect(asked?.baseline).toBe(true);
  });
});

describe('an expression is built from its words (D-064)', () => {
  it('gives one tile for each word, and the words left over', () => {
    expect(isPhrase('Bunica mea')).toBe(true);
    expect(isPhrase('Mama')).toBe(false);
    expect(isPhrase(' Mama ')).toBe(false);
    expect(tilesOf('Bunica mea')).toEqual(['Bunica', 'mea']);
    expect(tilesOf('Mama')).toEqual(['M', 'a', 'm', 'a']);
    const tiles = (term: string): string[] => {
      const x = start().steps.find((y) => y.spec.kind === 'build-word' && y.spec.term === term);
      return [...(x?.second ?? [])].sort();
    };
    expect(tiles(GRANNY)).toEqual(['Bunica', 'mea', 'meu']);
    expect(tiles(GRANDAD)).toEqual(['Bunicul', 'mea', 'meu']);
  });

  it('is right only with its own words in their order', () => {
    expect(checkBuilt('Bunica mea', ['Bunica', 'mea'])).toBe(true);
    expect(checkBuilt('Bunica mea', ['mea', 'Bunica'])).toBe(false);
    expect(checkBuilt('Bunica mea', ['Bunica', 'meu'])).toBe(false);
    expect(checkBuilt('Bunica mea', ['Bunica'])).toBe(false);
    // letters laid out for an expression do not make it: its tiles are words
    expect(checkBuilt('Bunica mea', Array.from('Bunicamea'))).toBe(false);
  });
});

describe('the validator, about terms brought back (D-064)', () => {
  const swap = (change: (x: ExerciseSpec) => ExerciseSpec): string =>
    notes(packWith(PLAN.map(change)));

  it('refuses to bring back a term that no earlier lesson taught', () => {
    const own = packWith();
    expect(
      notes({
        ...own,
        lessons: own.lessons.map((l) => (l.id === 'P90L04' ? { ...l, recall: [GRANNY] } : l)),
      }),
    ).toContain(`${GRANNY} is not a term of an earlier lesson`);
    // the lesson that taught it must come before this one
    const [first, second, third, fourth] = own.lessons;
    if (!first || !second || !third || !fourth) throw new Error('fixture');
    expect(notes({ ...own, lessons: [first, second, fourth, third] })).toContain(
      `${MOTHER} is not a term of an earlier lesson`,
    );
  });

  it('refuses to count an answer about a term brought back', () => {
    expect(swap((x) => (x.stage === 1 ? { ...x, baseline: true } : x))).toContain(
      `${MOTHER} is brought back: it cannot count in the score`,
    );
  });

  it('refuses an option that the learner has not met in this lesson', () => {
    expect(
      swap((x) =>
        x.kind === 'dialogue' && x.term === GRANNY ? { ...x, options: [GRANNY, HOUSE] } : x,
      ),
    ).toContain(`${HOUSE} is not of this lesson, nor brought back by it`);
  });

  it('refuses an option that is said where the answer is said: the picture would fit both', () => {
    expect(
      swap((x) =>
        x.kind === 'dialogue' && x.term === GRANNY ? { ...x, options: [GRANNY, MOTHER] } : x,
      ),
    ).toContain('two options fit the same situation');
    // the lesson's other term may always stand beside it: the two are said in different situations
    expect(
      swap((x) =>
        x.kind === 'dialogue' && x.term === GRANNY
          ? { ...x, options: [GRANNY, GRANDAD, FATHER] }
          : x,
      ),
    ).toBe('');
  });

  it('refuses "does it fit?" where the expression would fit', () => {
    expect(
      swap((x) => (x.kind === 'fits' && x.term === GRANDAD ? { ...x, scene: FATHER } : x)),
    ).toContain('the expression would fit the situation');
    expect(
      swap((x) => (x.kind === 'fits' && x.term === GRANDAD ? { ...x, scene: HOUSE } : x)),
    ).toContain(`${HOUSE} is not of this lesson, nor brought back by it`);
  });
});
