/*
 * The learning path on the map (Phase 8, proposed; the pure part of the prototype's features/lesson-steps.js): where
 * the learner stands, which stone is next, how a stone is drawn. The rules are lesson-progress.ts, the geometry
 * world-space.ts; this joins the two for one world.
 */
import type { Point } from './geometry';
import { CHAPTER_PAGES, DIFFICULTY, ORDER, STEP_COUNT, STOPS, type Nudge } from './lesson-path';
import { PATH, type PathRecord, type Statuses } from './lesson-progress';
import type { PathStone, WorldSpace } from './world-space';

/** The learner's feet on a stone's top face (the main platforms use 5 px, the level test 14 px). */
export const STONE_LIFT = '3px';

/** The next lesson when its stone is on the map. */
export type Here = Readonly<{ cat: string; n: number; id: string; w: PathStone }>;

export const stoneOf = (ws: WorldSpace, id: string): PathStone | undefined =>
  ws.STEPS.find((s) => s.id === id);
export const lastStone = (ws: WorldSpace, cat: string): PathStone | undefined =>
  stoneOf(ws, `${cat}.${String(STEP_COUNT)}`);
/** The chapter's lessons are on this map (never on the classic map). */
export const onMap = (ws: WorldSpace, cat: string): boolean =>
  PATH.onPath(cat) && !!lastStone(ws, cat);
/** The chapter has a teaching page. */
export const hasPage = (cat: string): boolean => CHAPTER_PAGES.includes(cat);
/** The chapter waits for Start on its teaching page: its checkpoint is the current target, its lessons locked. */
export const waits = (rec: PathRecord, status: Statuses, cat: string): boolean =>
  hasPage(cat) && PATH.chapterState(rec, status, cat) === 'open';
/** The stone's element id on the map. */
export const stoneId = (id: string): string => 'step-' + id.replace('.', '-');

/** The current lesson if its stone is on the map, else null (a chapter waiting for Start, the level test, all done). */
export function here(ws: WorldSpace, rec: PathRecord, status: Statuses): Here | null {
  const nx = PATH.next(rec, status);
  if (!nx || nx.id === null) return null;
  const w = stoneOf(ws, nx.id);
  return w ? { cat: nx.cat, n: nx.n, id: nx.id, w } : null;
}
/** The road point the teal progress line reaches: the current stone while a chapter's lessons are under way. */
export function roadIndex(ws: WorldSpace, rec: PathRecord, status: Statuses, cur: number): number {
  return here(ws, rec, status)?.w.r ?? ws.RIDX[cur] ?? 0;
}
/** Where the learner stands when nothing moves (world units). */
export function markerDest(ws: WorldSpace, rec: PathRecord, status: Statuses, cur: number): Point {
  return here(ws, rec, status)?.w.at ?? ws.N[cur] ?? [0, 0];
}
/** All five lessons done: the chapter's stones are mint. */
export function allDone(rec: PathRecord, status: Statuses, cat: string): boolean {
  const pr = PATH.progress(rec, status, cat);
  return pr.done === pr.total;
}
/** The lesson's difficulty level, 1–5: its stone's colour, never its state. */
export const level = (cat: string, n: number): number =>
  (DIFFICULTY[cat] ?? DIFFICULTY['all'] ?? [])[n - 1] ?? n;

const LEAN = [7, 0, 0, 0, 7],
  NUDGE = [2.4, 1.2, 0, 1.2, 2.4];
const isVector = (o: Nudge | undefined): o is readonly [number, number] => Array.isArray(o);
/** The road point after the chapter's last stone. */
const after = (ws: WorldSpace, cat: string): Point | undefined =>
  ws.ROUTE[(ws.RIDX[ORDER.indexOf(cat)] ?? -9) + STEP_COUNT + 1];
/**
 * Per stone, px: the current target's lean (`off`) and the below-340-px nudge (`narrow`), from the configuration when
 * given (an [x, y] vector, or a length along the road), else along the road: stones 1–2 away from the chapter's
 * checkpoint, 4–5 away from the next road point.
 */
export function nudges(
  ws: WorldSpace,
  cat: string,
  n: number,
  key: 'off' | 'narrow',
): readonly [number, number] | null {
  const o = STOPS[cat]?.[key]?.[n - 1];
  if (isVector(o)) return o;
  const k = typeof o === 'number' ? o : (key === 'off' ? LEAN : NUDGE)[n - 1];
  if (!k) return null;
  const from = n <= 2 ? ws.ROUTE[ws.RIDX[ORDER.indexOf(cat)] ?? -1] : after(ws, cat),
    w = stoneOf(ws, `${cat}.${String(n)}`)?.at;
  if (!from || !w) return null;
  const dx = w[0] - from[0],
    dy = w[1] - from[1],
    l = Math.hypot(dx, dy) || 1;
  return [Math.round((dx / l) * k * 10) / 10, Math.round((dy / l) * k * 10) / 10];
}
/** Does the road climb to the left after this stone? Then its lock badge goes on its upper right. */
export function climbsLeft(ws: WorldSpace, cat: string, n: number): boolean {
  const w = stoneOf(ws, `${cat}.${String(n)}`)?.at,
    nx = n < STEP_COUNT ? stoneOf(ws, `${cat}.${String(n + 1)}`)?.at : after(ws, cat);
  return !!w && !!nx && nx[0] < w[0];
}
