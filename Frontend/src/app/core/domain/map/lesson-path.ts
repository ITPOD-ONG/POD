/*
 * The learning path (Phase 8, proposed; the prototype's config/lesson-path.js, config/lesson-content.js and
 * config/path-geometry.js): eight chapters, each followed on the map by its lessons, all walked in one line. Structure
 * only, no logic: the rules that unlock a lesson are in lesson-progress.ts, the map's geometry in world-space.ts.
 *
 * A chapter has as many lessons as its `steps` list says (Phase 10, D-061): Greetings has three, taught by the course
 * (core/domain/course/); the others keep five until their content is approved. Nothing may assume a number: ask
 * stepCount().
 *
 * Lesson ids are `<chapter>.<n>` (l1.1 … l8.5). They are stable: never renumber or reuse one, because saved progress
 * refers to them. The walking order is chapter 1 → 1.1 … 1.3 → chapter 2 → 2.1 … 2.5 → … → chapter 6 → 6.1 … 6.5 →
 * the level test → chapter 7 → … → chapter 8 → 8.1 … 8.5.
 */

/** The main checkpoints in walking order: the same keys and order as the map's lessons, so ORDER[i] is drawn at N[i]. */
export const ORDER: readonly string[] = ['l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'p1', 'l7', 'l8'];
export type Chapter = Readonly<{ id: string; steps: readonly string[] }>;
/**
 * The eight chapters (the map's lessons l1–l8), each with its lesson ids in walking order. Greetings (l1) has three
 * lessons since Phase 10; l1.4 and l1.5, which were placeholders without content, are no longer lessons.
 */
export const CATEGORIES: readonly Chapter[] = [
  { id: 'l1', steps: ['l1.1', 'l1.2', 'l1.3'] },
  { id: 'l2', steps: ['l2.1', 'l2.2', 'l2.3', 'l2.4', 'l2.5'] },
  { id: 'l3', steps: ['l3.1', 'l3.2', 'l3.3', 'l3.4', 'l3.5'] },
  { id: 'l4', steps: ['l4.1', 'l4.2', 'l4.3', 'l4.4', 'l4.5'] },
  { id: 'l5', steps: ['l5.1', 'l5.2', 'l5.3', 'l5.4', 'l5.5'] },
  { id: 'l6', steps: ['l6.1', 'l6.2', 'l6.3', 'l6.4', 'l6.5'] },
  { id: 'l7', steps: ['l7.1', 'l7.2', 'l7.3', 'l7.4', 'l7.5'] },
  { id: 'l8', steps: ['l8.1', 'l8.2', 'l8.3', 'l8.4', 'l8.5'] },
];
/** How many lessons a chapter has (0 for anything that is not a chapter). */
export const stepCount = (cat: string): number =>
  CATEGORIES.find((c) => c.id === cat)?.steps.length ?? 0;
/** The chapter's closing lesson: finishing it completes the chapter. */
export const lastStep = (cat: string): string | undefined =>
  CATEGORIES.find((c) => c.id === cat)?.steps.at(-1);
/** Checkpoints that stay single, without lessons of their own: the level test at the river. */
export const SPECIAL: readonly string[] = ['p1'];
/** Chapters whose lessons are drawn and enforced on the map: all eight (owner, 2026-12-16). */
export const ROLLOUT: readonly string[] = ['l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'l7', 'l8'];
/**
 * Each lesson's difficulty level, 1 (easy) to 5 (hard), by its place in the chapter (`all`); a chapter may have its own
 * list (DIFFICULTY.l3 = [...]). It sets the stone's colour only, never its state.
 */
export const DIFFICULTY: Readonly<Record<string, readonly number[]>> = {
  all: [1, 2, 3, 4, 5],
  l1: [1, 2, 3],
};
/** Chapters with a teaching page: their lessons wait for Start on it (owner direction, 2026-12-16). */
export const CHAPTER_PAGES: readonly string[] = ['l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'l7', 'l8'];

/**
 * What a lesson of the path is:
 *   pending  No content yet. The lesson says so plainly ("in preparation"); it is never presented as curriculum. In
 *            the prototype it can be marked as done so the path can be tried. It awards nothing.
 *   lesson   The chapter's existing lesson (`lesson`: its key): its words, questions and reward are its own, unchanged.
 *            Finishing it completes the chapter.
 *   course   A lesson of the course (`lesson`: its id in the course pack, core/domain/course/). `closes`: it is the
 *            chapter's closing lesson, so finishing it completes the chapter with the chapter's own reward, unchanged.
 */
export type StepContent = Readonly<
  | { kind: 'pending' }
  | { kind: 'lesson'; lesson: string }
  | { kind: 'course'; lesson: string; closes: boolean }
>;

/** The lessons the course teaches, by their place on the path. */
export const COURSE_STEPS: Readonly<Record<string, string>> = {
  'l1.1': 'P01L01',
  'l1.2': 'P01L02',
  'l1.3': 'P01L03',
};

/**
 * A chapter's last lesson closes it: its milestone (XP, bridge plank, Podi's growth, the walk to the next chapter)
 * happens once, when all its lessons are done. Where the course teaches the lesson, it is the course's; elsewhere the
 * last lesson is the chapter's existing lesson and the ones before it wait for approved content.
 */
export const STEP_CONTENT: Readonly<Record<string, StepContent>> = Object.fromEntries(
  CATEGORIES.flatMap((c) =>
    c.steps.map((id, i): [string, StepContent] => {
      const closes = i === c.steps.length - 1,
        course = COURSE_STEPS[id];
      return [
        id,
        course
          ? { kind: 'course', lesson: course, closes }
          : closes
            ? { kind: 'lesson', lesson: c.id }
            : { kind: 'pending' },
      ];
    }),
  ),
);

/**
 * Where a chapter's stones sit on the map (config/path-geometry.js STOPS; owner direction 2026-12-15): directly on
 * the road the chapter already has, between its checkpoint and the next one. The curve is only split at the stones
 * (world-space.ts), so it keeps its exact shape.
 *
 * One spacing for every chapter (owner direction, Phase 10.1, D-063): the stones are SPACING.gap apart along the
 * road whether a chapter has two lessons or seven, and the road between two checkpoints is as long as the lessons
 * need; world-space.ts gives it that length. So a chapter says nothing about where its stones are: its lesson count
 * (CATEGORIES) decides, and a chapter added later needs no geometry of its own. What a chapter may say:
 *   lead    map units along the road from its checkpoint to its first stone, where SPACING.lead does not suit
 *   tail    the same from its last stone to the next road point (a wider platform there needs more)
 *   off     per stone, [dx, dy] in CSS px: where its touch target sits relative to the marker while it is the current
 *           lesson (default: 7 px along the road, away from the neighbouring checkpoint, for the first and last stone)
 *   narrow  per stone, [dx, dy] or a length along the road in CSS px, below 340 px only: a nudge away from the
 *           checkpoints, which keep their size on every screen while the road shrinks (default: 2.4 / 1.2 px)
 */
export type Nudge = number | readonly [number, number];
export type Stop = Readonly<{
  lead?: number;
  tail?: number;
  off?: readonly Nudge[];
  narrow?: readonly Nudge[];
}>;

/**
 * The approved spacing, in map units along the road. It is the spacing the five-lesson chapters had when their roads
 * were laid out by hand (chapters 2 to 4, 2026-12-15): far enough from a checkpoint to clear its platform, and the
 * stones close enough to read as one row on a 360 px phone.
 */
export const SPACING = { lead: 50.5, gap: 27.4, tail: 46.4 } as const;
/** The length of road a chapter with `count` lessons needs between its checkpoint and the next road point. */
export const roadNeed = (
  count: number,
  lead: number = SPACING.lead,
  tail: number = SPACING.tail,
): number => lead + Math.max(0, count - 1) * SPACING.gap + tail;

export const STOPS: Readonly<Record<string, Stop>> = {
  l1: {},
  l2: {},
  l3: {},
  l4: {},
  l5: {},
  // to the level test, whose cairn is half as wide again
  l6: { tail: 62.2, narrow: [2.4, 1.2, 0, 1.2, 3.4] },
  l7: {},
  l8: {},
};
