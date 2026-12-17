import type { EducationalState } from './learning-state';

// Spaced repetition, ported unchanged from the former src/domain/vocabulary.ts.

export type LearningClock = () => Date;
export type ReviewPolicy = {
  intervalsMinutes: readonly number[];
  relearnMinutes: number;
  masteryBox: number;
};
export const defaultReviewPolicy: ReviewPolicy = {
  intervalsMinutes: [60, 1440, 4320, 10080],
  relearnMinutes: 10,
  masteryBox: 3,
};
type VocabularyEntry = EducationalState['vocabulary'][string];

export function updateVocabulary(
  previous: VocabularyEntry | undefined,
  correct: boolean,
  clock: LearningClock,
  policy = defaultReviewPolicy,
): VocabularyEntry {
  const { intervalsMinutes, relearnMinutes, masteryBox } = policy;
  if (
    !intervalsMinutes.length ||
    intervalsMinutes.some(
      (value, index) => !Number.isSafeInteger(value) || value <= (intervalsMinutes[index - 1] ?? 0),
    ) ||
    !Number.isSafeInteger(relearnMinutes) ||
    relearnMinutes < 1 ||
    relearnMinutes >= (intervalsMinutes[0] ?? 0) ||
    !Number.isInteger(masteryBox) ||
    masteryBox < 1 ||
    masteryBox > intervalsMinutes.length
  ) {
    throw new RangeError('Invalid spaced repetition policy');
  }
  const now = clock();
  if (previous && now.getTime() < Date.parse(previous.lastPracticedAt)) return previous;
  // Early repetitions are useful practice but cannot accelerate mastery.
  if (correct && previous && now.getTime() < Date.parse(previous.dueAt)) {
    return { ...previous, consecutiveMistakes: 0, lastPracticedAt: now.toISOString() };
  }
  const priorBox = previous?.box ?? 0;
  const box = correct ? Math.min(priorBox + 1, intervalsMinutes.length) : Math.max(0, priorBox - 1);
  const interval = correct ? (intervalsMinutes[box - 1] ?? relearnMinutes) : relearnMinutes;
  return {
    box,
    mistakes: (previous?.mistakes ?? 0) + Number(!correct),
    consecutiveMistakes: correct ? 0 : (previous?.consecutiveMistakes ?? 0) + 1,
    everMastered: Boolean(previous?.everMastered) || box >= masteryBox,
    dueAt: new Date(now.getTime() + interval * 60_000).toISOString(),
    lastPracticedAt: now.toISOString(),
  };
}

export function recommendReviews(vocabulary: EducationalState['vocabulary'], clock: LearningClock) {
  const now = clock().getTime();
  return Object.entries(vocabulary)
    .filter(([, entry]) => Date.parse(entry.dueAt) <= now)
    .sort(
      ([aId, a], [bId, b]) =>
        b.consecutiveMistakes - a.consecutiveMistakes ||
        a.box - b.box ||
        b.mistakes - a.mistakes ||
        a.dueAt.localeCompare(b.dueAt) ||
        (aId < bId ? -1 : aId > bId ? 1 : 0),
    )
    .map(([vocabularyId, entry]) => ({ vocabularyId, ...entry }));
}
