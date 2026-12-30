/*
 * The learning path's progression rules (Phase 8, proposed; the prototype's features/lesson-progress.js), verbatim.
 * Pure: no DOM, no storage, no clock. A record holds which lessons of the path were done and which chapters were
 * started on their teaching page; the chapters' own states (done, current, locked) stay the map's. Nothing here reads
 * or writes XP, planks, Podi's growth or any other reward: a record has no such field.
 *
 *   record   { v: 2, done: { 'l1.1': 1, … }, legacy: { l1: 1, … }, intro: { l1: 1, … } }
 *     done     lessons recorded as done (the last one of a chapter by the chapter's completion, the others by the
 *              learner)
 *     legacy   chapters finished before the path existed, or without the path's record of it
 *     intro    chapters started on their teaching page
 *
 * Order is strict: only the lesson after the last one done is current; a chapter with a teaching page keeps all its
 * lessons locked until it is started; a chapter's last lesson is recorded only by the chapter's completion (coreDone).
 *
 * A chapter has as many lessons as its `steps` list says. A record made when a chapter had more lessons stays valid:
 * marks beyond the chapter's length are not lessons any more and are not read (migrate), and nothing else changes.
 */
import type { LessonStatus } from './map-progress';
import { CATEGORIES, CHAPTER_PAGES, ROLLOUT, type Chapter } from './lesson-path';

export const PATH_VERSION = 2;

export type PathRecord = Readonly<{
  v: typeof PATH_VERSION;
  done: Readonly<Record<string, 1>>;
  legacy: Readonly<Record<string, 1>>;
  intro: Readonly<Record<string, 1>>;
}>;
export type StepState = 'done' | 'current' | 'locked';
export type ChapterState = 'locked' | 'open' | 'started';
export type Statuses = Readonly<Record<string, LessonStatus | undefined>>;
export type StepRef = Readonly<{ cat: string; n: number }>;
export type StepInfo = Readonly<{ id: string; n: number; st: StepState }>;
export type CompleteReason = 'unknown' | 'locked' | 'core' | 'replay';
export type CompleteResult = Readonly<{
  rec: PathRecord;
  ok: boolean;
  /** The lesson was recorded now, for the first time. */
  first: boolean;
  reason: CompleteReason | null;
}>;
/** The next thing on the path: a lesson, or (n 0) the chapter's teaching page while it waits for Start. */
export type NextStep = Readonly<
  { cat: string; n: number; id: string } | { cat: string; n: 0; id: null; chapter: true }
>;
export type PathConfig = Readonly<{
  CATEGORIES: readonly Chapter[];
  ROLLOUT: readonly string[];
  CHAPTER_PAGES?: readonly string[];
}>;

/** An own property that is exactly 1: inherited keys and odd values are never records. */
const has = (o: unknown, k: string): boolean =>
  !!o &&
  typeof o === 'object' &&
  Object.prototype.hasOwnProperty.call(o, k) &&
  (o as Record<string, unknown>)[k] === 1;
const field = (o: unknown, k: string): unknown =>
  o && typeof o === 'object' ? (o as Record<string, unknown>)[k] : undefined;

export type PathEngine = ReturnType<typeof createPathEngine>;

export function createPathEngine(cfg: PathConfig) {
  const { CATEGORIES: cats, ROLLOUT: rollout } = cfg;
  const CAT = new Map(cats.map((c) => [c.id, c]));
  /** How many lessons the chapter has; its last one is the chapter's own lesson. */
  const count = (cat: string): number => CAT.get(cat)?.steps.length ?? 0;
  const GATED = new Set(cfg.CHAPTER_PAGES ?? []);
  const fresh = (): PathRecord => ({ v: PATH_VERSION, done: {}, legacy: {}, intro: {} });
  /** A chapter whose lessons still wait for Start on its teaching page. */
  const waiting = (rec: PathRecord, status: Statuses, cat: string): boolean =>
    GATED.has(cat) && status[cat] === 'current' && !has(rec.intro, cat);
  const sid = (cat: string, n: number): string => `${cat}.${String(n)}`;

  function parse(id: unknown): StepRef | null {
    const m = /^(.+)\.(\d+)$/.exec(typeof id === 'string' ? id : '');
    const cat = m?.[1];
    if (!m || cat === undefined || !CAT.has(cat)) return null;
    const n = Number(m[2]);
    return n >= 1 && n <= count(cat) ? { cat, n } : null;
  }
  const onPath = (cat: string): boolean => rollout.includes(cat) && CAT.has(cat);
  /** Lessons 1, 2, … recorded without a gap (the ones before the chapter's own lesson only). */
  const run = (done: unknown, cat: string): number => {
    const last = count(cat);
    let k = 0;
    while (k < last - 1 && has(done, sid(cat, k + 1))) k++;
    return k;
  };

  /**
   * A saved record (or none) made true for the chapters' states now: only unbroken runs of a current or finished
   * chapter are kept, a finished chapter without its own record counts as a legacy finish, and nothing is invented.
   */
  function migrate(saved: unknown, status: Statuses): PathRecord {
    const done: Record<string, 1> = {},
      legacy: Record<string, 1> = {},
      intro: Record<string, 1> = {};
    const v = field(saved, 'v'),
      ok = !!saved && typeof saved === 'object' && (v === PATH_VERSION || v === 1),
      savedDone = field(saved, 'done'),
      savedIntro = field(saved, 'intro');
    cats.forEach(({ id }) => {
      const st = status[id],
        LAST = count(id);
      if (ok && (st === 'current' || st === 'done')) {
        const k = run(savedDone, id);
        for (let n = 1; n <= k; n++) done[sid(id, n)] = 1;
        if (st === 'done' && k === LAST - 1 && has(savedDone, sid(id, LAST)))
          done[sid(id, LAST)] = 1;
      }
      // Started its teaching page (or, in a version 1 record, already did a lesson): never invented for a locked chapter
      if (
        ok &&
        GATED.has(id) &&
        (st === 'current' || st === 'done') &&
        (has(savedIntro, id) || done[sid(id, 1)])
      )
        intro[id] = 1;
      // Finished before the path existed (or without the path's record of it): complete, with no attempts.
      if (st === 'done' && !done[sid(id, LAST)]) legacy[id] = 1;
    });
    return { v: PATH_VERSION, done, legacy, intro };
  }

  function stepState(rec: PathRecord, status: Statuses, id: unknown): StepState {
    const p = parse(id);
    if (!p) return 'locked';
    const st = status[p.cat];
    if (st === 'done') return 'done';
    if (st !== 'current' || waiting(rec, status, p.cat)) return 'locked';
    const k = run(rec.done, p.cat);
    return p.n <= k ? 'done' : p.n === k + 1 ? 'current' : 'locked';
  }
  const steps = (rec: PathRecord, status: Statuses, cat: string): StepInfo[] =>
    Array.from({ length: count(cat) }, (_, i) => ({
      id: sid(cat, i + 1),
      n: i + 1,
      st: stepState(rec, status, sid(cat, i + 1)),
    }));
  function progress(
    rec: PathRecord,
    status: Statuses,
    cat: string,
  ): Readonly<{ done: number; total: number }> {
    const st = status[cat];
    return {
      done:
        st === 'done'
          ? count(cat)
          : st === 'current' && !waiting(rec, status, cat)
            ? run(rec.done, cat)
            : 0,
      total: count(cat),
    };
  }
  /** May this lesson be opened to play: the current one, or a finished one (a replay)? */
  const canStart = (rec: PathRecord, status: Statuses, id: unknown): boolean => {
    const s = stepState(rec, status, id);
    return s === 'current' || s === 'done';
  };

  /**
   * Records a lesson before the chapter's last one as done. Refused when the id is unknown, the lesson is locked, or it is the chapter's own
   * lesson (which only its completion records); a lesson already done changes nothing.
   */
  function complete(rec: PathRecord, status: Statuses, id: unknown): CompleteResult {
    const p = parse(id);
    if (!p || typeof id !== 'string') return { rec, ok: false, first: false, reason: 'unknown' };
    const st = stepState(rec, status, id);
    if (st === 'locked') return { rec, ok: false, first: false, reason: 'locked' };
    if (p.n === count(p.cat)) return { rec, ok: false, first: false, reason: 'core' };
    if (st === 'done') return { rec, ok: true, first: false, reason: 'replay' };
    return { rec: { ...rec, done: { ...rec.done, [id]: 1 } }, ok: true, first: true, reason: null };
  }
  /** The chapter's own lesson was completed: its last lesson is recorded, once, only after the ones before it. */
  function coreDone(rec: PathRecord, status: Statuses, cat: string): PathRecord {
    const LAST = count(cat);
    if (
      !LAST ||
      status[cat] !== 'done' ||
      run(rec.done, cat) !== LAST - 1 ||
      has(rec.done, sid(cat, LAST))
    )
      return rec;
    const legacy = Object.fromEntries(Object.entries(rec.legacy).filter(([k]) => k !== cat));
    return { ...rec, done: { ...rec.done, [sid(cat, LAST)]: 1 }, legacy };
  }
  /** The next required lesson: on the first chapter that is under way, if its path is rolled out. */
  function next(rec: PathRecord, status: Statuses): NextStep | null {
    const cur = cats.find((c) => status[c.id] === 'current');
    if (!cur || !onPath(cur.id)) return null;
    if (waiting(rec, status, cur.id)) return { cat: cur.id, n: 0, id: null, chapter: true };
    const n = run(rec.done, cur.id) + 1;
    return { cat: cur.id, n, id: sid(cur.id, n) };
  }
  function chapterState(rec: PathRecord, status: Statuses, cat: string): ChapterState {
    const st = status[cat];
    return st !== 'current' && st !== 'done'
      ? 'locked'
      : st === 'current' && waiting(rec, status, cat)
        ? 'open'
        : 'started';
  }
  /** Start on a chapter's teaching page: its first lesson opens. Once; it awards nothing. */
  function startChapter(
    rec: PathRecord,
    status: Statuses,
    cat: string,
  ): Readonly<{ rec: PathRecord; ok: boolean; first: boolean }> {
    if (!GATED.has(cat) || chapterState(rec, status, cat) === 'locked')
      return { rec, ok: false, first: false };
    if (has(rec.intro, cat)) return { rec, ok: true, first: false };
    return { rec: { ...rec, intro: { ...rec.intro, [cat]: 1 } }, ok: true, first: true };
  }
  /** A plain, ordered copy (what a future storage key or API would hold). */
  function serialize(rec: PathRecord): PathRecord {
    const done: Record<string, 1> = {},
      legacy: Record<string, 1> = {},
      intro: Record<string, 1> = {};
    cats.forEach(({ id }) => {
      for (let n = 1; n <= count(id); n++) if (has(rec.done, sid(id, n))) done[sid(id, n)] = 1;
      if (has(rec.legacy, id)) legacy[id] = 1;
      if (has(rec.intro, id)) intro[id] = 1;
    });
    return { v: PATH_VERSION, done, legacy, intro };
  }

  return {
    fresh,
    parse,
    onPath,
    migrate,
    stepState,
    steps,
    progress,
    canStart,
    complete,
    coreDone,
    next,
    chapterState,
    startChapter,
    serialize,
    count,
  };
}

/** The map's own engine: all eight chapters, each with a teaching page. */
export const PATH: PathEngine = createPathEngine({
  CATEGORIES,
  ROLLOUT,
  CHAPTER_PAGES,
});
