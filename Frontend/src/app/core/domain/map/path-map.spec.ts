import { ORDER, stepCount } from './lesson-path';
import { PATH, type PathRecord, type Statuses } from './lesson-progress';
import {
  allDone,
  climbsLeft,
  hasPage,
  here,
  lastStone,
  level,
  markerDest,
  nudges,
  onMap,
  roadIndex,
  STONE_LIFT,
  stoneId,
  stoneOf,
  waits,
} from './path-map';
import { CLASSIC_WORLD, PATH_WORLD } from './world-space';

/** Chapters before `current` done, `current` current, the rest locked. */
const statuses = (current: number): Statuses =>
  Object.fromEntries(
    ORDER.map((id, i) => [id, i < current ? 'done' : i === current ? 'current' : 'locked']),
  );
const started = (status: Statuses, cat: string, steps = 0): PathRecord => {
  let rec = PATH.startChapter(PATH.migrate(null, status), status, cat).rec;
  for (let n = 1; n <= steps; n++) rec = PATH.complete(rec, status, `${cat}.${String(n)}`).rec;
  return rec;
};

describe('the learning path on the map', () => {
  const ws = PATH_WORLD;

  it('finds each lesson’s stone, on the path map only', () => {
    expect(stoneOf(ws, 'l1.1')?.cat).toBe('l1');
    expect(stoneOf(ws, 'l1.6')).toBeUndefined();
    expect(stoneOf(ws, 'p1.1')).toBeUndefined();
    expect(lastStone(ws, 'l4')?.id).toBe(`l4.${String(stepCount('l4'))}`);
    // Greetings has three lessons (D-061): its last stone is the third, and there is no fourth
    expect(lastStone(ws, 'l1')?.id).toBe('l1.3');
    expect(stoneOf(ws, 'l1.4')).toBeUndefined();
    for (const cat of ['l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'l7', 'l8']) {
      expect(onMap(ws, cat)).toBe(true);
      expect(onMap(CLASSIC_WORLD, cat)).toBe(false);
      expect(hasPage(cat)).toBe(true);
    }
    // the level test is no chapter: no stones, no teaching page
    expect(onMap(ws, 'p1')).toBe(false);
    expect(hasPage('p1')).toBe(false);
    expect(onMap(ws, 'nope')).toBe(false);
    expect(stoneOf(CLASSIC_WORLD, 'l1.1')).toBeUndefined();
  });

  it('names a stone’s element after its lesson, and stands the learner 3 px into its face', () => {
    expect(stoneId('l1.3')).toBe('step-l1-3');
    expect(stoneId('l8.5')).toBe('step-l8-5');
    expect(STONE_LIFT).toBe('3px');
  });

  it('knows where the learner stands: the chapter’s checkpoint while it waits, then the current stone', () => {
    const status = statuses(3),
      fresh = PATH.migrate(null, status);
    expect(waits(fresh, status, 'l4')).toBe(true);
    expect(waits(fresh, status, 'l5')).toBe(false); // locked, not waiting
    expect(waits(fresh, status, 'l1')).toBe(false); // finished
    expect(here(ws, fresh, status)).toBeNull();
    expect(markerDest(ws, fresh, status, 3)).toEqual(ws.N[3]);
    expect(roadIndex(ws, fresh, status, 3)).toBe(ws.RIDX[3]);

    const rec = started(status, 'l4', 2),
      at = here(ws, rec, status);
    expect(waits(rec, status, 'l4')).toBe(false);
    expect(at).toMatchObject({ cat: 'l4', n: 3, id: 'l4.3' });
    expect(at?.w).toBe(stoneOf(ws, 'l4.3'));
    expect(markerDest(ws, rec, status, 3)).toEqual(stoneOf(ws, 'l4.3')?.at);
    // the progress line reaches the current stone: three road points past the chapter's checkpoint
    expect(roadIndex(ws, rec, status, 3)).toBe((ws.RIDX[3] ?? 0) + 3);
  });

  it('has nothing next at the level test, or when everything is finished', () => {
    const test = statuses(6);
    expect(here(ws, PATH.migrate(null, test), test)).toBeNull();
    expect(markerDest(ws, PATH.migrate(null, test), test, 6)).toEqual(ws.N[6]);
    const end = statuses(9);
    expect(here(ws, PATH.migrate(null, end), end)).toBeNull();
    // on the classic map there are no stones, whatever the record says
    const status = statuses(3);
    expect(here(CLASSIC_WORLD, started(status, 'l4', 1), status)).toBeNull();
    expect(roadIndex(CLASSIC_WORLD, started(status, 'l4', 1), status, 3)).toBe(
      CLASSIC_WORLD.RIDX[3],
    );
  });

  it('calls a chapter finished only when all five lessons are', () => {
    const status = statuses(3);
    expect(allDone(PATH.migrate(null, status), status, 'l1')).toBe(true);
    expect(allDone(started(status, 'l4', 4), status, 'l4')).toBe(false);
    expect(allDone(PATH.migrate(null, status), status, 'l5')).toBe(false);
  });

  it('gives every lesson its difficulty level, 1–5, whatever its state', () => {
    for (const cat of ['l1', 'l5', 'l8'])
      expect([1, 2, 3, 4, 5].map((n) => level(cat, n))).toEqual([1, 2, 3, 4, 5]);
  });

  it('leans the current target and nudges narrow screens along the road, from the configuration when given', () => {
    // defaults: stones 1 and 5 lean 7 px, 2–4 not at all; the narrow nudge is 2.4 / 1.2 / 0 / 1.2 / 2.4 px
    for (const n of [2, 3, 4]) expect(nudges(ws, 'l2', n, 'off')).toBeNull();
    for (const n of [1, 5]) {
      const v = nudges(ws, 'l2', n, 'off');
      expect(Math.hypot(v?.[0] ?? 0, v?.[1] ?? 0)).toBeCloseTo(7, 0);
    }
    expect(nudges(ws, 'l2', 3, 'narrow')).toBeNull();
    const n2 = nudges(ws, 'l2', 2, 'narrow');
    expect(Math.hypot(n2?.[0] ?? 0, n2?.[1] ?? 0)).toBeCloseTo(1.2, 0);
    // a three-lesson chapter (Greetings, D-061): its first and last stone lean and are nudged, its middle one is not
    expect(nudges(ws, 'l1', 2, 'off')).toBeNull();
    expect(nudges(ws, 'l1', 2, 'narrow')).toBeNull();
    for (const n of [1, 3]) {
      const off = nudges(ws, 'l1', n, 'off'),
        narrow = nudges(ws, 'l1', n, 'narrow');
      expect(Math.hypot(off?.[0] ?? 0, off?.[1] ?? 0)).toBeCloseTo(7, 0);
      expect(Math.hypot(narrow?.[0] ?? 0, narrow?.[1] ?? 0)).toBeCloseTo(2.4, 0);
    }
    expect(nudges(ws, 'l1', 4, 'off')).toBeNull();
    // chapter 6 sets its own narrow lengths (2.4, 1.2, 0, 1.2, 3.4)
    const n5 = nudges(ws, 'l6', 5, 'narrow');
    expect(Math.hypot(n5?.[0] ?? 0, n5?.[1] ?? 0)).toBeCloseTo(3.4, 0);
    // away from the chapter's checkpoint for stones 1–2, away from the next road point for 4–5
    const cp = ws.N[0] ?? [0, 0],
      s1 = stoneOf(ws, 'l1.1')?.at ?? [0, 0],
      lean = nudges(ws, 'l1', 1, 'off') ?? [0, 0];
    expect(Math.sign(lean[0])).toBe(Math.sign(s1[0] - cp[0]));
    expect(nudges(ws, 'nope', 1, 'off')).toBeNull();
    expect(nudges(CLASSIC_WORLD, 'l1', 1, 'off')).toBeNull();
  });

  it('knows where the road climbs to the left (the lock badge goes on the other side)', () => {
    for (const cat of ['l1', 'l4', 'l8'])
      for (let n = 1; n <= stepCount(cat); n++) {
        const w = stoneOf(ws, `${cat}.${String(n)}`)?.at ?? [0, 0],
          next =
            n < stepCount(cat)
              ? stoneOf(ws, `${cat}.${String(n + 1)}`)?.at
              : ws.ROUTE[(ws.RIDX[ORDER.indexOf(cat)] ?? 0) + stepCount(cat) + 1];
        expect(climbsLeft(ws, cat, n)).toBe((next?.[0] ?? 0) < w[0]);
      }
    expect(climbsLeft(ws, 'nope', 1)).toBe(false);
  });
});
