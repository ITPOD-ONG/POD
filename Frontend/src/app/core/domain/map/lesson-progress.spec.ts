import {
  CATEGORIES,
  CHAPTER_PAGES,
  COURSE_STEPS,
  DIFFICULTY,
  lastStep,
  ORDER,
  roadNeed,
  ROLLOUT,
  SPACING,
  SPECIAL,
  STEP_CONTENT,
  stepCount,
  STOPS,
} from './lesson-path';
import {
  createPathEngine,
  PATH,
  type PathRecord,
  type Statuses,
  type StepState,
} from './lesson-progress';
import { N } from './world-map';

// The prototype's tests/prototype/unit/lesson-path.unit.mjs and chapter.unit.mjs (the gate), assertion for assertion.

/** The engine without teaching pages: the order rules on their own. */
const STEP_COUNT = 5;
/**
 * The path's general rules are told with five-lesson chapters, as the prototype's tests tell them. A chapter of the
 * real path may have another length (Greetings has three, D-061); that is tested on its own below.
 */
const FIVE = CATEGORIES.map((c) => ({
  ...c,
  steps: Array.from({ length: STEP_COUNT }, (_, i) => `${c.id}.${String(i + 1)}`),
}));
const E = createPathEngine({ CATEGORIES: FIVE, ROLLOUT });
/** The same five-lesson chapters with their teaching pages: the gate's rules. */
const G = createPathEngine({ CATEGORIES: FIVE, ROLLOUT, CHAPTER_PAGES });
/** Chapter states as the map keeps them: the first `done` finished, the next one current. */
const statusAt = (done: number): Statuses =>
  Object.fromEntries(
    ORDER.map((id, i) => [id, i < done ? 'done' : i === done ? 'current' : 'locked']),
  );
const S0 = statusAt(0),
  S1 = statusAt(1);
const ids = (rec: PathRecord): string[] => Object.keys(rec.done).sort();
const states = (rec: PathRecord, status: Statuses, cat: string, e = E): StepState[] =>
  e.steps(rec, status, cat).map((s) => s.st);
const fourDone = (): PathRecord => {
  let rec = E.fresh();
  for (const n of [1, 2, 3, 4]) rec = E.complete(rec, S0, `l1.${String(n)}`).rec;
  return rec;
};

describe('the learning path: structure and content', () => {
  it('has eight chapters: Greetings with three lessons (D-061), the others with five; 38 stable, unique lesson ids', () => {
    expect(CATEGORIES).toHaveLength(8);
    const all = CATEGORIES.flatMap((c) => c.steps);
    expect(all).toHaveLength(38);
    expect(new Set(all).size).toBe(38);
    for (const c of CATEGORIES) {
      const count = c.id === 'l1' ? 3 : 5;
      expect(stepCount(c.id)).toBe(count);
      expect(c.steps).toEqual(Array.from({ length: count }, (_, i) => `${c.id}.${String(i + 1)}`));
      expect(lastStep(c.id)).toBe(`${c.id}.${String(count)}`);
    }
    expect(stepCount('p1')).toBe(0);
    expect(lastStep('nope')).toBeUndefined();
    expect(all[0]).toBe('l1.1');
    expect(all[37]).toBe('l8.5');
  });

  it('keeps every existing checkpoint in order; the level test stays separate and is not a chapter', () => {
    expect(ORDER).toEqual(['l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'p1', 'l7', 'l8']);
    expect(SPECIAL).toEqual(['p1']);
    expect(CATEGORIES.some((c) => c.id === 'p1')).toBe(false);
    expect(N).toHaveLength(ORDER.length);
  });

  it('has content for every lesson: the last is the chapter’s existing lesson, the ones before it are marked pending', () => {
    const all = CATEGORIES.flatMap((c) => c.steps);
    expect(Object.keys(STEP_CONTENT).sort()).toEqual([...all].sort());
    for (const c of CATEGORIES.filter((x) => x.id !== 'l1'))
      c.steps.forEach((id, i) => {
        // No invented curriculum: only the existing lesson is a lesson
        expect(STEP_CONTENT[id]).toEqual(
          i < 4 ? { kind: 'pending' } : { kind: 'lesson', lesson: c.id },
        );
      });
  });

  it('gives Greetings its three course lessons, by their stable ids; only the last one closes the chapter (D-061)', () => {
    expect(COURSE_STEPS).toEqual({ 'l1.1': 'P01L01', 'l1.2': 'P01L02', 'l1.3': 'P01L03' });
    expect(STEP_CONTENT['l1.1']).toEqual({ kind: 'course', lesson: 'P01L01', closes: false });
    expect(STEP_CONTENT['l1.2']).toEqual({ kind: 'course', lesson: 'P01L02', closes: false });
    expect(STEP_CONTENT['l1.3']).toEqual({ kind: 'course', lesson: 'P01L03', closes: true });
    expect(STEP_CONTENT['l1.4']).toBeUndefined();
    expect(DIFFICULTY['l1']).toEqual([1, 2, 3]);
  });

  it('rolls out all eight chapters, each with its stones on its own road and a teaching page', () => {
    expect(ROLLOUT).toEqual(CATEGORIES.map((c) => c.id));
    expect(CHAPTER_PAGES).toEqual(CATEGORIES.map((c) => c.id));
    for (const id of ROLLOUT) expect(STOPS[id]).toBeDefined();
    for (const id of Object.keys(STOPS)) expect(CATEGORIES.some((c) => c.id === id)).toBe(true);
  });

  it('configures difficulty apart from state: easy to hard', () => {
    expect(DIFFICULTY['all']).toEqual([1, 2, 3, 4, 5]);
  });

  it('gives every chapter the one spacing: no chapter places its own stones', () => {
    expect(SPACING).toEqual({ lead: 50.5, gap: 27.4, tail: 46.4 });
    for (const [cat, o] of Object.entries(STOPS)) {
      expect(
        Object.keys(o).filter((k) => !['lead', 'tail', 'off', 'narrow'].includes(k)),
        cat,
      ).toEqual([]);
      for (const v of [o.lead, o.tail]) expect(v === undefined || v > 0, cat).toBe(true);
      for (const list of [o.off, o.narrow])
        expect(list === undefined || list.length === stepCount(cat), cat).toBe(true);
    }
    // the road a chapter needs depends on its lessons only: two lessons less, two gaps less
    expect(roadNeed(5)).toBeCloseTo(206.5, 6);
    expect(roadNeed(3)).toBeCloseTo(151.7, 6);
    expect(roadNeed(5) - roadNeed(3)).toBeCloseTo(2 * SPACING.gap, 6);
    expect(roadNeed(1)).toBeCloseTo(SPACING.lead + SPACING.tail, 6);
    expect(roadNeed(5, 50.5, 62.2)).toBeCloseTo(222.3, 6);
  });
});

describe('the learning path: progression rules', () => {
  it('parses only lesson ids of a chapter, 1–5', () => {
    expect(E.parse('l1.3')).toEqual({ cat: 'l1', n: 3 });
    for (const bad of ['l1.0', 'l1.6', 'l9.1', 'p1.1', 'x', '', null, undefined, 3, 'l1.1.1'])
      expect(E.parse(bad), String(bad)).toBeNull();
  });

  it('keeps strict order: only the next lesson is current; skipping is refused', () => {
    let rec = E.fresh();
    expect(states(rec, S0, 'l1')).toEqual(['current', 'locked', 'locked', 'locked', 'locked']);
    const skip = E.complete(rec, S0, 'l1.3');
    expect(skip.ok).toBe(false);
    expect(skip.reason).toBe('locked');
    expect(skip.rec).toBe(rec);
    for (const n of [1, 2, 3, 4]) {
      const r = E.complete(rec, S0, `l1.${String(n)}`);
      expect(r.ok && r.first).toBe(true);
      rec = r.rec;
      expect(E.progress(rec, S0, 'l1')).toEqual({ done: n, total: 5 });
    }
    expect(E.stepState(rec, S0, 'l1.5')).toBe('current');
    expect(E.canStart(rec, S0, 'l1.5')).toBe(true);
  });

  it('refuses every out-of-order completion, whatever is asked for', () => {
    const rec = E.complete(E.fresh(), S0, 'l1.1').rec;
    for (const id of ['l1.3', 'l1.4', 'l1.5', 'l2.1', 'l8.5', 'p1.1', 'nonsense']) {
      const r = E.complete(rec, S0, id);
      expect(r.ok, id).toBe(false);
      expect(r.rec, id).toBe(rec);
    }
    expect(E.canStart(rec, S0, 'l1.3')).toBe(false);
    expect(E.canStart(rec, S0, 'l1.2')).toBe(true);
    expect(E.canStart(rec, S0, 'l1.1')).toBe(true);
  });

  it('completes the chapter’s own lesson (lesson 5) only through that lesson, never by marking', () => {
    const r = E.complete(fourDone(), S0, 'l1.5');
    expect(r.ok).toBe(false);
    expect(r.reason).toBe('core');
    expect(E.canStart(E.fresh(), S0, 'l1.5')).toBe(false);
  });

  it('changes nothing when a finished lesson is replayed', () => {
    const rec = E.complete(E.fresh(), S0, 'l1.1').rec,
      again = E.complete(rec, S0, 'l1.1');
    expect(again.ok).toBe(true);
    expect(again.first).toBe(false);
    expect(again.reason).toBe('replay');
    expect(again.rec).toBe(rec);
  });

  it('lets no lesson of a locked chapter start or be recorded', () => {
    const r = E.complete(E.fresh(), S0, 'l2.1');
    expect(r.ok).toBe(false);
    expect(r.reason).toBe('locked');
    expect(E.canStart(E.fresh(), S0, 'l2.1')).toBe(false);
    expect(E.progress(E.fresh(), S0, 'l2')).toEqual({ done: 0, total: 5 });
  });

  it('records lesson 5 once, only after lessons 1–4 and the chapter’s completion', () => {
    const rec = fourDone();
    expect(E.coreDone(rec, S0, 'l1')).toBe(rec); // not while the chapter is still current
    const done = E.coreDone(rec, S1, 'l1');
    expect(ids(done)).toEqual(['l1.1', 'l1.2', 'l1.3', 'l1.4', 'l1.5']);
    expect(E.coreDone(done, S1, 'l1')).toBe(done); // only once
    expect(E.coreDone(E.fresh(), S1, 'l1').done['l1.5']).toBeUndefined(); // never without 1–4
    expect(E.progress(done, S1, 'l1')).toEqual({ done: 5, total: 5 });
    expect(E.stepState(done, S1, 'l1.2')).toBe('done');
    expect(E.canStart(done, S1, 'l1.2')).toBe(true); // a finished chapter can be replayed
  });

  it('clears a legacy finish when the path records the chapter’s own lesson', () => {
    const rec: PathRecord = { ...fourDone(), legacy: { l1: 1, l2: 1 } };
    expect(E.coreDone(rec, S1, 'l1').legacy).toEqual({ l2: 1 });
  });

  it('names the next required lesson, or nothing when the next thing is not a lesson of the path', () => {
    let rec = E.fresh();
    expect(E.next(rec, S0)).toEqual({ cat: 'l1', n: 1, id: 'l1.1' });
    rec = E.complete(rec, S0, 'l1.1').rec;
    expect(E.next(rec, S0)).toEqual({ cat: 'l1', n: 2, id: 'l1.2' });
    expect(E.next(rec, S1)).toEqual({ cat: 'l2', n: 1, id: 'l2.1' });
    // The level test is not a lesson of the path: its own checkpoint is the next thing
    expect(E.next(rec, statusAt(ORDER.indexOf('p1')))).toBeNull();
    expect(E.next(rec, statusAt(7))).toEqual({ cat: 'l7', n: 1, id: 'l7.1' });
    expect(E.next(rec, statusAt(9))).toBeNull();
  });

  it('holds no reward of any kind', () => {
    const rec = E.coreDone(fourDone(), S1, 'l1');
    expect(Object.keys(rec).sort()).toEqual(['done', 'intro', 'legacy', 'v']);
  });
});

describe('the learning path: migration', () => {
  it('counts finished chapters as done without inventing attempts', () => {
    const rec = E.migrate(null, statusAt(3));
    expect(rec).toEqual({ v: 2, done: {}, legacy: { l1: 1, l2: 1, l3: 1 }, intro: {} });
    expect(E.progress(rec, statusAt(3), 'l2')).toEqual({ done: 5, total: 5 });
    expect(states(rec, statusAt(3), 'l1')).toEqual(Array(5).fill('done'));
  });

  it('keeps an unbroken run of lessons for a current or finished chapter', () => {
    expect(ids(E.migrate({ v: 1, done: { 'l1.1': 1, 'l1.2': 1 }, legacy: {} }, S0))).toEqual([
      'l1.1',
      'l1.2',
    ]);
    // A gap ends the run
    expect(ids(E.migrate({ v: 1, done: { 'l1.1': 1, 'l1.3': 1 }, legacy: {} }, S0))).toEqual([
      'l1.1',
    ]);
  });

  it('drops what cannot be true: lessons of a locked chapter, unknown ids and versions, odd values', () => {
    const empty = { v: 2, done: {}, legacy: {}, intro: {} };
    expect(ids(E.migrate({ v: 1, done: { 'l2.1': 1, 'l2.2': 1 } }, S0))).toEqual([]);
    expect(ids(E.migrate({ v: 1, done: { 'l1.9': 1, zz: 1, 'p1.1': 1, 'l1.1': 2 } }, S0))).toEqual(
      [],
    );
    expect(E.migrate({ v: 3, done: { 'l1.1': 1 } }, S0)).toEqual(empty);
    expect(E.migrate('nonsense', S0)).toEqual(empty);
    expect(E.migrate(undefined, S0)).toEqual(empty);
    // Inherited keys are not records
    const proto: unknown = JSON.parse('{"v":1,"done":{"__proto__":{"l1.1":1}}}');
    expect(ids(E.migrate(proto, S0))).toEqual([]);
  });

  it('keeps lesson 5 of a finished chapter only with lessons 1–4, otherwise a legacy finish', () => {
    const done = { 'l1.1': 1, 'l1.2': 1, 'l1.3': 1, 'l1.4': 1, 'l1.5': 1 };
    expect(E.migrate({ v: 1, done, legacy: {} }, S1)).toEqual({
      v: 2,
      done,
      legacy: {},
      intro: {},
    });
    expect(E.migrate({ v: 1, done: { 'l1.1': 1, 'l1.5': 1 }, legacy: {} }, S1)).toEqual({
      v: 2,
      done: { 'l1.1': 1 },
      legacy: { l1: 1 },
      intro: {},
    });
  });

  it('never changes the chapters’ states and carries no reward fields', () => {
    const S = statusAt(4),
      copy = JSON.stringify(S);
    const rec = E.migrate({ v: 1, done: { 'l5.1': 1 }, legacy: { l9: 1 }, xp: 999, planks: 12 }, S);
    expect(JSON.stringify(S)).toBe(copy);
    expect(Object.keys(rec).sort()).toEqual(['done', 'intro', 'legacy', 'v']);
    expect(rec.legacy).toEqual({ l1: 1, l2: 1, l3: 1, l4: 1 }); // an unknown legacy id is dropped
  });

  it('serializes a plain, ordered copy (what a future storage key or API would hold)', () => {
    const rec = {
      v: 2,
      done: { 'l1.2': 1, 'l1.1': 1, junk: 1 },
      legacy: { l3: 1, l2: 1 },
      intro: { zz: 1, l1: 1 },
    } as PathRecord;
    expect(JSON.stringify(E.serialize(rec))).toBe(
      '{"v":2,"done":{"l1.1":1,"l1.2":1},"legacy":{"l2":1,"l3":1},"intro":{"l1":1}}',
    );
  });
});

describe('the learning path: the chapter’s teaching page gates its lessons', () => {
  it('makes the lessons wait for Start; Start opens lesson 1, once, and awards nothing', () => {
    let rec = G.migrate(null, S0);
    expect(G.chapterState(rec, S0, 'l1')).toBe('open');
    expect(states(rec, S0, 'l1', G)).toEqual(Array(5).fill('locked'));
    expect(G.next(rec, S0)).toEqual({ cat: 'l1', n: 0, id: null, chapter: true });
    expect(G.progress(rec, S0, 'l1')).toEqual({ done: 0, total: 5 });
    expect(G.complete(rec, S0, 'l1.1').ok).toBe(false); // not before Start
    expect(G.canStart(rec, S0, 'l1.5')).toBe(false);
    const r = G.startChapter(rec, S0, 'l1');
    expect(r.ok && r.first).toBe(true);
    rec = r.rec;
    expect(G.chapterState(rec, S0, 'l1')).toBe('started');
    expect(states(rec, S0, 'l1', G)).toEqual(['current', 'locked', 'locked', 'locked', 'locked']);
    expect(G.next(rec, S0)?.id).toBe('l1.1');
    const again = G.startChapter(rec, S0, 'l1');
    expect(again.ok).toBe(true);
    expect(again.first).toBe(false);
    expect(again.rec).toBe(rec); // a second Start changes nothing
    expect(Object.keys(rec).sort()).toEqual(['done', 'intro', 'legacy', 'v']); // no XP, planks or other reward
  });

  it('cannot start a locked chapter; every chapter waits for Start; finished chapters stay open for revision', () => {
    const rec = PATH.migrate(null, S0);
    expect(PATH.startChapter(rec, S0, 'l2').ok).toBe(false);
    expect(PATH.startChapter(rec, S0, 'p1').ok).toBe(false); // the level test has no page
    expect(PATH.chapterState(rec, S0, 'l2')).toBe('locked');
    let r1 = PATH.migrate(null, S1);
    expect(PATH.chapterState(r1, S1, 'l1')).toBe('started');
    expect(PATH.next(r1, S1)).toEqual({ cat: 'l2', n: 0, id: null, chapter: true });
    expect(states(r1, S1, 'l2', PATH)).toEqual(Array(5).fill('locked'));
    r1 = PATH.startChapter(r1, S1, 'l2').rec;
    expect(PATH.next(r1, S1)?.id).toBe('l2.1');
  });

  it('migrates the gate: version 1 records are read; lessons already done count as started; nothing is invented', () => {
    expect(
      PATH.chapterState(PATH.migrate({ v: 1, done: { 'l1.1': 1 }, legacy: {} }, S0), S0, 'l1'),
    ).toBe('started');
    expect(PATH.chapterState(PATH.migrate({ v: 1, done: {}, legacy: {} }, S0), S0, 'l1')).toBe(
      'open',
    );
    // Only a current (or finished) chapter with a page
    expect(
      PATH.migrate({ v: 2, done: {}, legacy: {}, intro: { l1: 1, l2: 1, zz: 1 } }, S0).intro,
    ).toEqual({ l1: 1 });
    expect(
      PATH.serialize(PATH.startChapter(PATH.migrate(null, S0), S0, 'l1').rec).intro['l1'],
    ).toBe(1);
  });

  it('walks a whole chapter in order: Start, lessons 1–4, then the chapter’s own lesson', () => {
    let rec = G.startChapter(G.migrate(null, S0), S0, 'l1').rec;
    for (const n of [1, 2, 3, 4]) {
      expect(G.next(rec, S0)).toEqual({ cat: 'l1', n, id: `l1.${String(n)}` });
      expect(G.canStart(rec, S0, 'l1.5')).toBe(false);
      rec = G.complete(rec, S0, `l1.${String(n)}`).rec;
    }
    expect(G.next(rec, S0)).toEqual({ cat: 'l1', n: 5, id: 'l1.5' });
    expect(G.canStart(rec, S0, 'l1.5')).toBe(true);
    rec = G.coreDone(rec, S1, 'l1');
    expect(states(rec, S1, 'l1', G)).toEqual(Array(5).fill('done'));
    expect(G.next(rec, S1)).toEqual({ cat: 'l2', n: 0, id: null, chapter: true });
  });

  it('walks Greetings in order: Start, lessons 1–2, then its third lesson, which is the chapter’s own (D-061)', () => {
    let rec = PATH.migrate(null, S0);
    expect(states(rec, S0, 'l1', PATH)).toEqual(['locked', 'locked', 'locked']);
    expect(PATH.progress(rec, S0, 'l1')).toEqual({ done: 0, total: 3 });
    rec = PATH.startChapter(rec, S0, 'l1').rec;
    expect(states(rec, S0, 'l1', PATH)).toEqual(['current', 'locked', 'locked']);
    for (const n of [1, 2]) {
      expect(PATH.next(rec, S0)).toEqual({ cat: 'l1', n, id: `l1.${String(n)}` });
      expect(PATH.canStart(rec, S0, 'l1.3')).toBe(false);
      rec = PATH.complete(rec, S0, `l1.${String(n)}`).rec;
    }
    expect(PATH.next(rec, S0)).toEqual({ cat: 'l1', n: 3, id: 'l1.3' });
    expect(PATH.canStart(rec, S0, 'l1.3')).toBe(true);
    // The chapter's own lesson is finished through the chapter, never as a plain step
    expect(PATH.complete(rec, S0, 'l1.3').ok).toBe(false);
    expect(PATH.parse('l1.4')).toBeNull();
    rec = PATH.coreDone(rec, S1, 'l1');
    expect(states(rec, S1, 'l1', PATH)).toEqual(['done', 'done', 'done']);
    expect(PATH.progress(rec, S1, 'l1')).toEqual({ done: 3, total: 3 });
    expect(PATH.next(rec, S1)).toEqual({ cat: 'l2', n: 0, id: null, chapter: true });
  });

  it('reads a save made when Greetings had five placeholder lessons: nothing earned is lost, the old marks are dropped', () => {
    // Mid-chapter: placeholders 1–4 marked done. The run within three lessons is kept; the chapter's own lesson is next.
    const old = {
      v: 2,
      done: { 'l1.1': 1, 'l1.2': 1, 'l1.3': 1, 'l1.4': 1 },
      legacy: {},
      intro: { l1: 1 },
    };
    const mid = PATH.migrate(old, S0);
    expect(PATH.chapterState(mid, S0, 'l1')).toBe('started');
    expect(states(mid, S0, 'l1', PATH)).toEqual(['done', 'done', 'current']);
    expect(PATH.next(mid, S0)).toEqual({ cat: 'l1', n: 3, id: 'l1.3' });
    expect(Object.keys(PATH.serialize(mid).done).some((k) => k === 'l1.4' || k === 'l1.5')).toBe(
      false,
    );
    // One placeholder done: the learner goes on from lesson 2
    const one = PATH.migrate({ v: 2, done: { 'l1.1': 1 }, legacy: {}, intro: { l1: 1 } }, S0);
    expect(states(one, S0, 'l1', PATH)).toEqual(['done', 'current', 'locked']);
    // The chapter finished under five lessons stays finished: all three stones done, chapter 2 next
    const done = PATH.migrate(
      {
        v: 2,
        done: { 'l1.1': 1, 'l1.2': 1, 'l1.3': 1, 'l1.4': 1, 'l1.5': 1 },
        legacy: {},
        intro: { l1: 1 },
      },
      S1,
    );
    expect(states(done, S1, 'l1', PATH)).toEqual(['done', 'done', 'done']);
    expect(PATH.next(done, S1)?.cat).toBe('l2');
    // Other chapters are read as before
    const other = PATH.migrate(
      { v: 2, done: { 'l2.1': 1, 'l2.2': 1 }, legacy: {}, intro: { l2: 1 } },
      S1,
    );
    expect(states(other, S1, 'l2', PATH)).toEqual(['done', 'done', 'current', 'locked', 'locked']);
  });
});
