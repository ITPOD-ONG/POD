import { resolvePlayableAudio } from './audio';
import type { AudioMetadata, Difficulty, Exercise } from './model';
import type { ProgressState } from './progress-state';
import { recommendReviews, type LearningClock } from './vocabulary';

// Exercise selection, ported unchanged from the former src/domain/adaptive-learning.ts.

const difficultyRank: Record<Difficulty, number> = { foundation: 0, practice: 1, challenge: 2 };

export function estimateProficiency(progress: ProgressState): Difficulty {
  const recent = progress.educational.attempts.slice(-12);
  if (!recent.length) {
    return progress.learning.completedLessonIds.length ? 'practice' : 'foundation';
  }
  const accuracy = recent.filter(({ score }) => score === 1).length / recent.length;
  if (accuracy < 0.6) return 'foundation';
  const mastered = Object.values(progress.educational.vocabulary).filter(
    ({ everMastered }) => everMastered,
  ).length;
  if (
    accuracy >= 0.85 &&
    recent.length >= 5 &&
    mastered >= 2 &&
    progress.learning.completedLessonIds.length >= 2
  ) {
    return 'challenge';
  }
  return 'practice';
}

export function selectNextExercise(
  exercises: readonly Exercise[],
  progress: ProgressState,
  clock: LearningClock,
  options: {
    excludedIds?: readonly string[];
    proficiency?: Difficulty;
    audio?: readonly AudioMetadata[];
  } = {},
): Exercise | undefined {
  const excluded = new Set(options.excludedIds);
  const due = new Set(
    recommendReviews(progress.educational.vocabulary, clock).map(
      ({ vocabularyId }) => vocabularyId,
    ),
  );
  const target = difficultyRank[options.proficiency ?? estimateProficiency(progress)];
  const recent = progress.educational.attempts.slice(-24);
  const encountered = new Set(progress.educational.attempts.map(({ exerciseId }) => exerciseId));
  return exercises
    .filter(
      (exercise) =>
        !excluded.has(exercise.id) &&
        (exercise.type !== 'listening_comprehension' ||
          resolvePlayableAudio(exercise.audioAssetId, options.audio ?? [], {
            contentType: 'exercise',
            contentId: exercise.id,
          })),
    )
    .map((exercise) => {
      const attempts = recent.filter(({ exerciseId }) => exerciseId === exercise.id);
      const repeatedMistakes = Math.min(3, attempts.filter(({ score }) => score < 1).length);
      const reviews = exercise.vocabularyIds?.filter((id) => due.has(id)).length ?? 0;
      const distance = Math.abs(difficultyRank[exercise.difficulty ?? 'practice'] - target);
      const score =
        Math.min(reviews, 2) * 4 +
        repeatedMistakes * 2 -
        distance * 3 +
        (encountered.has(exercise.id) ? 0 : 1);
      return { exercise, score };
    })
    .sort((a, b) => b.score - a.score)[0]?.exercise;
}
