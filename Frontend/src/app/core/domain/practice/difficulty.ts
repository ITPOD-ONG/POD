import type { PracticeLevel } from './types';

// Automatic difficulty. The supplied prototype raised the level with the number of rounds played, so a learner who
// kept failing still climbed to the top; its thresholds (a window of five results, four clean to go up, fewer than two
// to go down) are kept, but here only results move the level. After a change the window starts again, so the level
// can move by one step at most every four rounds: no jumps, and the reason for a change is always the last few rounds.

export const WINDOW_SIZE = 5;
export const MIN_RESULTS = 4;
export const RAISE_AT = 4;
export const LOWER_AT = 1;
export const FIRST_LEVEL: PracticeLevel = 1;

export type Difficulty = Readonly<{
  level: PracticeLevel;
  /** The latest results since the level last changed: true for a round solved without a mistake. */
  window: readonly boolean[];
}>;

export const firstDifficulty = (): Difficulty => ({ level: FIRST_LEVEL, window: [] });

const LEVEL_UP: Readonly<Record<PracticeLevel, PracticeLevel>> = { 1: 2, 2: 3, 3: 4, 4: 5, 5: 5 };
const LEVEL_DOWN: Readonly<Record<PracticeLevel, PracticeLevel>> = { 1: 1, 2: 1, 3: 2, 4: 3, 5: 4 };

/** The difficulty after one more finished round. */
export function adapt(difficulty: Difficulty, clean: boolean): Difficulty {
  const window = [...difficulty.window, clean].slice(-WINDOW_SIZE);
  const { level } = difficulty;
  if (window.length < MIN_RESULTS) return { level, window };
  const cleanRounds = window.filter(Boolean).length;
  if (cleanRounds >= RAISE_AT && level < 5) return { level: LEVEL_UP[level], window: [] };
  if (cleanRounds <= LOWER_AT && level > 1) return { level: LEVEL_DOWN[level], window: [] };
  return { level, window };
}
