/*
 * The daily learning-time goal and the suggestions for reaching it (D-048). Pure rules: each takes the current state
 * and returns the next one, or what to show. A first version, to be developed: the goal is the same for every learner,
 * and the suggestions follow the map's order.
 */

/** The daily goal, in minutes of learning. */
export const DAILY_GOAL_MINUTES = 10;
/**
 * The most one opened lesson, page or conversation adds, in seconds: one left open and forgotten is not a day's
 * learning.
 */
export const STUDY_CAP_SECONDS = 20 * 60;

/** The learning time of one calendar day of the device (`day` is its local date, YYYY-MM-DD). */
export type StudyTime = Readonly<{ day: string; seconds: number }>;

/** The device's local date as the study time keeps it. */
export function dayKey(date: Date): string {
  const two = (n: number) => String(n).padStart(2, '0');
  return `${String(date.getFullYear())}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

/** Seconds learned on `day`: another day's record counts for nothing. */
export const studiedOn = (time: StudyTime | null | undefined, day: string): number =>
  time?.day === day ? time.seconds : 0;

/**
 * `ms` of learning added to `day`. Less than a second adds nothing, one stretch adds at most STUDY_CAP_SECONDS, and
 * a new day starts from zero.
 */
export function addStudy(time: StudyTime | null, day: string, ms: number): StudyTime | null {
  const seconds = Math.min(Math.floor(ms / 1000), STUDY_CAP_SECONDS);
  if (!(seconds >= 1)) return time;
  return { day, seconds: Math.min(studiedOn(time, day) + seconds, 24 * 3600) };
}

/**
 * One record from two devices': the later day's, and on the same day the longer one. Times are never added up: the
 * same minutes, reported by both, count once (as XP does).
 */
export function mergeStudy(
  a: StudyTime | null | undefined,
  b: StudyTime | null | undefined,
): StudyTime | null {
  if (!a || !b) return a ?? b ?? null;
  if (a.day !== b.day) return a.day > b.day ? a : b;
  return a.seconds >= b.seconds ? a : b;
}

export type GoalState = Readonly<{
  /** Whole minutes learned today. */
  minutes: number;
  goal: number;
  /** Minutes still to learn today; 0 once the goal is reached. */
  left: number;
  reached: boolean;
}>;

export function goalState(seconds: number, goal = DAILY_GOAL_MINUTES): GoalState {
  const minutes = Math.floor(seconds / 60),
    left = Math.max(0, goal - minutes);
  return { minutes, goal, left, reached: left === 0 };
}

/** Where a suggestion leads: a chapter's teaching page, a lesson of a chapter, or a checkpoint's lesson or test. */
export type SuggestionTarget = Readonly<
  | { kind: 'chapter'; key: string }
  | { kind: 'step'; id: string; key: string; n: number }
  | { kind: 'lesson'; key: string; test: boolean }
>;

/**
 * Why it is suggested: it is the next lesson and the goal is not reached (`goal`), a lesson today continues the
 * bridge (`bridge`), the goal is reached and it is optional (`extra`), the level test waits (`test`), a chapter waits
 * for its teaching page to be read (`chapter`), or a finished lesson is worth repeating (`repeat`).
 */
export type SuggestionWhy = 'goal' | 'bridge' | 'extra' | 'test' | 'chapter' | 'repeat';

export type Suggestion = Readonly<{
  target: SuggestionTarget;
  why: SuggestionWhy;
  /** How long it takes, where its content says. */
  minutes: number | null;
}>;

export type SuggestionInput = Readonly<{
  /** The next thing on the map, with its length where known; null once everything is finished. */
  next: Readonly<{ target: SuggestionTarget; minutes: number | null }> | null;
  /** The lesson finished last, to repeat; null before the first one. */
  last: Readonly<{ target: SuggestionTarget; minutes: number | null }> | null;
  goal: GoalState;
  /** A lesson was finished today (today's plank is on the bridge). */
  plankToday: boolean;
  streak: number;
}>;

/**
 * What to learn now, most useful first, at most two:
 * - the next thing on the map, for the reason that fits the day (the test, the chapter's page, the bridge, the goal,
 *   or as an extra once the goal is reached);
 * - a finished lesson to repeat, while the goal is not reached or when nothing new is left.
 */
export function suggestions(input: SuggestionInput): readonly Suggestion[] {
  const { next, last, goal } = input,
    out: Suggestion[] = [];
  if (next) {
    const t = next.target;
    const why: SuggestionWhy =
      t.kind === 'lesson' && t.test
        ? 'test'
        : goal.reached
          ? 'extra'
          : t.kind === 'chapter'
            ? 'chapter'
            : !input.plankToday && input.streak > 0
              ? 'bridge'
              : 'goal';
    out.push({ target: t, why, minutes: next.minutes });
  }
  if (last && (!goal.reached || !next))
    out.push({ target: last.target, why: 'repeat', minutes: last.minutes });
  return out;
}
