import {
  CATEGORIES,
  CHAPTER_PAGES,
  DIFFICULTY,
  ORDER,
  ROLLOUT,
  SPECIAL,
  STEP_CONTENT,
  STEP_COUNT,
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
const E = createPathEngine({ CATEGORIES, ROLLOUT, STEP_COUNT });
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
  it('has eight chapters with five lessons each: 40 stable, unique lesson ids', () => {
    expect(STEP_COUNT).toBe(5);
    expect(CATEGORIES).toHaveLength(8);
    const all = CATEGORIES.flatMap((c) => c.steps);
    expect(all).toHaveLength(40);
    expect(new Set(all).size).toBe(40);
    for (const c of CATEGORIES)
      expect(c.steps).toEqual([1, 2, 3, 4, 5].map((n) => `${c.id}.${String(n)}`));
    expect(all[0]).toBe('l1.1');
    expect(all[39]).toBe('l8.5');
  });

  it('keeps every existing checkpoint in order; the level test stays separate and is not a chapter', () => {
    expect(ORDER).toEqual(['l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'p1', 'l7', 'l8']);
    expect(SPECIAL).toEqual(['p1']);
    expect(CATEGORIES.some((c) => c.id === 'p1')).toBe(false);
    expect(N).toHaveLength(ORDER.length);
  });

  it('has content for every lesson: 1–4 are marked pending, 5 is the chapter’s existing lesson', () => {
    const all = CATEGORIES.flatMap((c) => c.steps);
    expect(Object.keys(STEP_CONTENT).sort()).toEqual([...all].sort());
    for (const c of CATEGORIES)
      c.steps.forEach((id, i) => {
        // No invented curriculum: only the existing lesson is a lesson
        expect(STEP_CONTENT[id]).toEqual(
          i < 4 ? { kind: 'pending' } : { kind: 'lesson', lesson: c.id },
        );
      });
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

  it('places five stones in walking order inside each stretch, with small growth', () => {
    for (const [cat, o] of Object.entries(STOPS)) {
      expect(o.at, cat).toHaveLength(STEP_COUNT);
      o.at.forEach((f, i) => {
        expect(f > 0 && f < 1 && (i === 0 || f > (o.at[i - 1] ?? 1)), `${cat}: ${String(f)}`).toBe(
          true,
        );
      });
      expect(!o.grow || (o.grow > 0 && o.grow <= 80), `${cat}: grow`).toBe(true);
    }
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
    let rec = PATH.migrate(null, S0);
    expect(PATH.chapterState(rec, S0, 'l1')).toBe('open');
    expect(states(rec, S0, 'l1', PATH)).toEqual(Array(5).fill('locked'));
    expect(PATH.next(rec, S0)).toEqual({ cat: 'l1', n: 0, id: null, chapter: true });
    expect(PATH.progress(rec, S0, 'l1')).toEqual({ done: 0, total: 5 });
    expect(PATH.complete(rec, S0, 'l1.1').ok).toBe(false); // not before Start
    expect(PATH.canStart(rec, S0, 'l1.5')).toBe(false);
    const r = PATH.startChapter(rec, S0, 'l1');
    expect(r.ok && r.first).toBe(true);
    rec = r.rec;
    expect(PATH.chapterState(rec, S0, 'l1')).toBe('started');
    expect(states(rec, S0, 'l1', PATH)).toEqual([
      'current',
      'locked',
      'locked',
      'locked',
      'locked',
    ]);
    expect(PATH.next(rec, S0)?.id).toBe('l1.1');
    const again = PATH.startChapter(rec, S0, 'l1');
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
    let rec = PATH.startChapter(PATH.migrate(null, S0), S0, 'l1').rec;
    for (const n of [1, 2, 3, 4]) {
      expect(PATH.next(rec, S0)).toEqual({ cat: 'l1', n, id: `l1.${String(n)}` });
      expect(PATH.canStart(rec, S0, 'l1.5')).toBe(false);
      rec = PATH.complete(rec, S0, `l1.${String(n)}`).rec;
    }
    expect(PATH.next(rec, S0)).toEqual({ cat: 'l1', n: 5, id: 'l1.5' });
    expect(PATH.canStart(rec, S0, 'l1.5')).toBe(true);
    rec = PATH.coreDone(rec, S1, 'l1');
    expect(states(rec, S1, 'l1', PATH)).toEqual(Array(5).fill('done'));
    expect(PATH.next(rec, S1)).toEqual({ cat: 'l2', n: 0, id: null, chapter: true });
  });
});
