/*
 * The learning path (Phase 8, proposed; the prototype's config/lesson-path.js, config/lesson-content.js and
 * config/path-geometry.js): eight chapters, each followed on the map by five lessons, all walked in one line. Structure
 * only, no logic: the rules that unlock a lesson are in lesson-progress.ts, the map's geometry in world-space.ts.
 *
 * Lesson ids are `<chapter>.<n>` (l1.1 … l8.5). They are stable: never renumber, reuse or delete one, because saved
 * progress refers to them. The walking order is chapter 1 → 1.1 … 1.5 → chapter 2 → … → chapter 6 → 6.1 … 6.5 → the
 * level test → chapter 7 → … → chapter 8 → 8.1 … 8.5.
 */

/** The main checkpoints in walking order: the same keys and order as the map's lessons, so ORDER[i] is drawn at N[i]. */
export const ORDER: readonly string[] = ['l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'p1', 'l7', 'l8'];
/** Lessons per chapter. */
export const STEP_COUNT = 5;

export type Chapter = Readonly<{ id: string; steps: readonly string[] }>;
/** The eight chapters (the map's lessons l1–l8), each with its five lesson ids in walking order. */
export const CATEGORIES: readonly Chapter[] = [
  { id: 'l1', steps: ['l1.1', 'l1.2', 'l1.3', 'l1.4', 'l1.5'] },
  { id: 'l2', steps: ['l2.1', 'l2.2', 'l2.3', 'l2.4', 'l2.5'] },
  { id: 'l3', steps: ['l3.1', 'l3.2', 'l3.3', 'l3.4', 'l3.5'] },
  { id: 'l4', steps: ['l4.1', 'l4.2', 'l4.3', 'l4.4', 'l4.5'] },
  { id: 'l5', steps: ['l5.1', 'l5.2', 'l5.3', 'l5.4', 'l5.5'] },
  { id: 'l6', steps: ['l6.1', 'l6.2', 'l6.3', 'l6.4', 'l6.5'] },
  { id: 'l7', steps: ['l7.1', 'l7.2', 'l7.3', 'l7.4', 'l7.5'] },
  { id: 'l8', steps: ['l8.1', 'l8.2', 'l8.3', 'l8.4', 'l8.5'] },
];
/** Checkpoints that stay single, without lessons of their own: the level test at the river. */
export const SPECIAL: readonly string[] = ['p1'];
/** Chapters whose lessons are drawn and enforced on the map: all eight (owner, 2026-12-16). */
export const ROLLOUT: readonly string[] = ['l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'l7', 'l8'];
/**
 * Each lesson's difficulty level, 1 (easy) to 5 (hard), by its place in the chapter (`all`); a chapter may have its own
 * list (DIFFICULTY.l3 = [...]). It sets the stone's colour only, never its state.
 */
export const DIFFICULTY: Readonly<Record<string, readonly number[]>> = { all: [1, 2, 3, 4, 5] };
/** Chapters with a teaching page: their lessons wait for Start on it (owner direction, 2026-12-16). */
export const CHAPTER_PAGES: readonly string[] = ['l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'l7', 'l8'];

/**
 * What a lesson of the path is:
 *   pending  No content yet. The lesson says so plainly ("in preparation"); it is never presented as curriculum. In
 *            the prototype it can be marked as done so the path can be tried. It awards nothing.
 *   lesson   The chapter's existing lesson (`lesson`: its key): its words, questions and reward are its own, unchanged.
 *            Finishing it completes the chapter.
 */
export type StepContent = Readonly<{ kind: 'pending' } | { kind: 'lesson'; lesson: string }>;

/**
 * Every chapter's fifth lesson is its existing lesson. Its milestone (XP, bridge plank, Podi's growth, the walk to the
 * next chapter) therefore happens once, when all five are done. Lessons 1–4 wait for approved content.
 */
export const STEP_CONTENT: Readonly<Record<string, StepContent>> = Object.fromEntries(
  CATEGORIES.flatMap((c) =>
    c.steps.map((id, i): [string, StepContent] => [
      id,
      i < STEP_COUNT - 1 ? { kind: 'pending' } : { kind: 'lesson', lesson: c.id },
    ]),
  ),
);

/**
 * Where a chapter's five stones sit on the map (config/path-geometry.js STOPS; owner direction 2026-12-15): directly on
 * the road the chapter already has, between its checkpoint and the next one. The curve is only split at the stones
 * (world-space.ts), so it keeps its exact shape.
 *   at      the stones' places along the road from the chapter's checkpoint to the next road point, as fractions of
 *           that stretch's length, in walking order
 *   grow    map units: the world between the chapter's checkpoint and the next road point is stretched by this much,
 *           where the road is too short for the approved spacing
 *   off     per stone, [dx, dy] in CSS px: where its touch target sits relative to the marker while it is the current
 *           lesson (default: 7 px along the road, away from the neighbouring checkpoint, for stones 1 and 5)
 *   narrow  per stone, [dx, dy] or a length along the road in CSS px, below 340 px only: a nudge away from the
 *           checkpoints, which keep their size on every screen while the road shrinks (default: 2.4 / 1.2 px)
 */
export type Nudge = number | readonly [number, number];
export type Stop = Readonly<{
  at: readonly number[];
  grow?: number;
  off?: readonly Nudge[];
  narrow?: readonly Nudge[];
}>;

// The approved spacing (lesson 1, 2026-12-15): the stones use the whole road from the chapter's checkpoint to the next
// one, in equal steps, with the first and last moved in just far enough to clear the checkpoints' platforms. Where that
// road is shorter than chapter 1's (196 map units), the stretch grows gently until the same spacing fits on a 360 px
// phone.
const EVEN = [0.245, 0.377, 0.51, 0.643, 0.775] as const;
export const STOPS: Readonly<Record<string, Stop>> = {
  l1: { at: EVEN, grow: 10 }, // 196 units: room at 360 px; a little more for the 32 px stones from 385 px
  l2: { at: EVEN, grow: 68 }, // 141 units, almost straight up
  l3: { at: EVEN, grow: 46 }, // 178 units
  l4: { at: EVEN, grow: 70 }, // 143 units
  l5: { at: EVEN, grow: 24 }, // 197 units, with a bend
  // 163 units, to the level test, whose cairn is half as wide again
  l6: { at: [0.22, 0.345, 0.47, 0.595, 0.72], grow: 68, narrow: [2.4, 1.2, 0, 1.2, 3.4] },
  l7: { at: EVEN, grow: 24 }, // 195 units, with a bend
  l8: { at: EVEN, grow: 60 }, // 147 units, to the camp (no platform at its end)
};
