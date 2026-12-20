/*
 * The learning map's progress rules (the prototype's shared/core.js state and book.js previews). A visit starts from
 * what the account saved (D-039; features/map/services/map-save.ts), from nothing when it has saved nothing
 * (startProgress), or from the ?done= / ?stage= preview in the address. Every rule is pure: it takes the current state
 * and returns the next one.
 */

export type LessonStatus = 'done' | 'current' | 'locked';
export type MedalTier = 'bronze' | 'silver' | 'gold';
export type LessonKind = 'lesson' | 'podium';

/** A map lesson as the API serves it. */
export type MapLesson = Readonly<{
  key: string;
  number: number;
  kind: LessonKind;
  title: Readonly<{ ro: string; hu: string }>;
  minutes: number;
  words: readonly Readonly<{ ro: string; hu: string; swatch?: string }>[];
}>;

export type MapProgress = Readonly<{
  status: Readonly<Record<string, LessonStatus>>;
  xp: number;
  today: number;
  goal: number;
  streak: number;
  /** Bridge planks of the week, Monday first: 1 = a lesson was finished that day. */
  week: readonly number[];
  todayIdx: number;
  tier: MedalTier | null;
}>;

export const STAGE_PRESETS = ['start', 'today', 'bridge', 'town', 'end'] as const;
export type StagePreset = (typeof STAGE_PRESETS)[number];

const isTest = (lesson: MapLesson) => lesson.kind === 'podium';

/** n lessons done, the next one current, the rest locked. */
export function statusesFor(
  lessons: readonly MapLesson[],
  n: number,
): Record<string, LessonStatus> {
  return Object.fromEntries(
    lessons.map((lesson, i) => [lesson.key, i < n ? 'done' : i === n ? 'current' : 'locked']),
  );
}

/**
 * The Design Lab's "today" state (the prototype's seed): three lessons done, the fourth current, 340 XP and a
 * four-day bridge. The previews are measured against it; an account does not start here (see startProgress).
 */
export function initialProgress(lessons: readonly MapLesson[]): MapProgress {
  return {
    status: statusesFor(lessons, 3),
    xp: 340,
    today: 0,
    goal: 30,
    streak: 4,
    week: [1, 1, 1, 1, 0, 0, 0],
    todayIdx: 4,
    tier: null,
  };
}

const statusOf = (p: MapProgress, lesson: MapLesson): LessonStatus | undefined =>
  p.status[lesson.key];

/** The current lesson's index; the last lesson when none is current. */
export function currentIndex(lessons: readonly MapLesson[], p: MapProgress): number {
  const i = lessons.findIndex((lesson) => statusOf(p, lesson) === 'current');
  return i < 0 ? lessons.length - 1 : i;
}

/** Lessons done, the level test left out. */
export const doneCount = (lessons: readonly MapLesson[], p: MapProgress): number =>
  lessons.filter((lesson) => !isTest(lesson) && statusOf(p, lesson) === 'done').length;

/** Checkpoints cleared, the level test included. */
export const clearedCount = (lessons: readonly MapLesson[], p: MapProgress): number =>
  lessons.filter((lesson) => statusOf(p, lesson) === 'done').length;

/** Lessons on the map, the level test left out. */
export const lessonCount = (lessons: readonly MapLesson[]): number =>
  lessons.filter((lesson) => !isTest(lesson)).length;

export const progressPercent = (lessons: readonly MapLesson[], p: MapProgress): number =>
  Math.round((doneCount(lessons, p) / lessonCount(lessons)) * 100);

/** Design Lab preview (?stage= and the progress buttons): a whole journey state at once. */
export function applyStagePreset(
  lessons: readonly MapLesson[],
  p: MapProgress,
  k: StagePreset,
): MapProgress {
  const doneTo = { start: 0, today: 3, bridge: 6, town: 7, end: 9 }[k];
  return {
    ...p,
    status: statusesFor(lessons, doneTo),
    streak: { start: 0, today: 4, bridge: 6, town: 9, end: 14 }[k],
    week: p.week.map((_, i) =>
      k === 'start' ? 0 : i < p.todayIdx ? 1 : i === p.todayIdx && k !== 'today' ? 1 : 0,
    ),
    today: k === 'start' || k === 'today' ? 0 : 30,
    tier: k === 'town' ? 'silver' : k === 'end' ? 'gold' : null,
    xp: { start: 0, today: 340, bridge: 430, town: 520, end: 640 }[k],
  };
}

/** Where a new account starts (D-039): nothing done, the first lesson current, no XP, no streak, no bridge. */
export const startProgress = (lessons: readonly MapLesson[]): MapProgress =>
  applyStagePreset(lessons, initialProgress(lessons), 'start');

/** The Design Lab preset whose state `p` is exactly, or null: the Lab shows that preset as chosen. */
export function matchingPreset(lessons: readonly MapLesson[], p: MapProgress): StagePreset | null {
  const state = JSON.stringify(p);
  return (
    STAGE_PRESETS.find((k) => JSON.stringify(applyStagePreset(lessons, p, k)) === state) ?? null
  );
}

/** The preset a lesson count belongs to (?done= uses its streak, week, goal and XP). */
export const presetForDone = (n: number): StagePreset =>
  n === 0 ? 'start' : n <= 3 ? 'today' : n <= 6 ? 'bridge' : n === 7 ? 'town' : 'end';

/** Design Lab preview (?done=0…9): any lesson count, with the preset of its part of the journey. */
export function applyDone(lessons: readonly MapLesson[], p: MapProgress, n: number): MapProgress {
  const preset = applyStagePreset(lessons, p, presetForDone(n));
  return {
    ...preset,
    status: statusesFor(lessons, n),
    tier: n > 6 ? (preset.tier ?? 'gold') : null,
  };
}

export const PLANKS = 12;

export type BridgeCount = Readonly<{ built: number; daily: number; lessons: number; test: number }>;

/** Bridge: one plank per streak day and per finished lesson (max 11); the level test lays the keystone. */
export function bridgeCount(lessons: readonly MapLesson[], p: MapProgress): BridgeCount {
  const done = doneCount(lessons, p);
  const test = lessons.some((lesson) => isTest(lesson) && statusOf(p, lesson) === 'done') ? 1 : 0;
  const base = Math.min(PLANKS - 1, p.streak + done);
  const daily = Math.min(p.streak, base);
  return { built: base + test, daily, lessons: base - daily, test };
}

export type RegionState = 'future' | 'done' | 'now' | 'locked';
export type RegionInfo = Readonly<{ st: RegionState; done: number; total: number; stage: number }>;

/** A region's state from the lessons placed in it (indices into the map's lessons). */
export function regionInfo(
  lessons: readonly MapLesson[],
  p: MapProgress,
  region: Readonly<{ nodes: readonly number[]; future?: boolean }>,
): RegionInfo {
  if (region.future) return { st: 'future', done: 0, total: 0, stage: 0 };
  const ls = region.nodes.map((i) => {
    const lesson = lessons[i];
    return lesson ? statusOf(p, lesson) : undefined;
  });
  const done = ls.filter((x) => x === 'done').length,
    open = ls.some((x) => x !== 'locked');
  const st = done === ls.length ? 'done' : open ? 'now' : 'locked';
  return {
    st,
    done,
    total: ls.length,
    stage: st === 'locked' ? 0 : st === 'done' ? 3 : done > 0 ? 2 : 1,
  };
}
