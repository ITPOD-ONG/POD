import { reconcileEvolution, type CompanionJourney } from './companion-evolution';
import { companionJourneys } from './companion-journeys';
import { evaluateExercise, type EvaluationResult, type ExerciseSubmission } from './evaluation';
import type { AudioMetadata, LearningWorld, Lesson } from './model';
import { completeLesson } from './progression';
import type { ProgressState } from './progress-state';
import { updateVocabulary, type LearningClock, type ReviewPolicy } from './vocabulary';

// Attempts and lesson completion, ported unchanged from the former src/domain/educational-progress.ts.
// selectReviewFeedback there had no caller and was not ported.

export type PodiFeedbackEvent =
  | {
      type: 'correct_answer' | 'incorrect_answer' | 'improvement';
      exerciseId: string;
      score: number;
    }
  | { type: 'difficult_word_mastered' | 'review_recommended'; vocabularyId: string }
  | { type: 'lesson_completed'; lessonId: string }
  | { type: 'milestone_reached'; achievementId: string };

export type LearningCatalog = {
  worlds: readonly LearningWorld[];
  audio?: readonly AudioMetadata[];
  journeys?: readonly CompanionJourney[];
};

function lessonAccessible(state: ProgressState, lesson: Lesson, catalog: LearningCatalog) {
  const world = catalog.worlds.find(({ id }) => id === lesson.worldId);
  return (
    Boolean(world?.available && world.regions.some(({ id }) => id === lesson.regionId)) &&
    state.learning.unlockedRegionIds.includes(lesson.regionId) &&
    lesson.prerequisiteLessonIds.every((id) => state.learning.completedLessonIds.includes(id))
  );
}

export function recordExerciseAttempt(
  state: ProgressState,
  lesson: Lesson,
  command: {
    attemptId: string;
    sessionId: string;
    exerciseId: string;
    submission: ExerciseSubmission;
  },
  catalog: LearningCatalog,
  clock: LearningClock,
  reviewPolicy?: ReviewPolicy,
): { state: ProgressState; result?: EvaluationResult; feedback: PodiFeedbackEvent[] } {
  const exercise = lesson.exercises.find(({ id }) => id === command.exerciseId);
  if (
    exercise?.type !== command.submission.type ||
    !lessonAccessible(state, lesson, catalog) ||
    !command.attemptId.trim() ||
    !command.sessionId.trim() ||
    state.educational.attempts.some(({ id }) => id === command.attemptId)
  ) {
    return { state, feedback: [] };
  }
  const result = evaluateExercise(exercise, command.submission, catalog.audio);
  if (result.unavailable) return { state, result, feedback: [] };
  const now = clock();
  const at = now.toISOString();
  const attempt = {
    id: command.attemptId,
    sessionId: command.sessionId,
    exerciseId: exercise.id,
    lessonId: lesson.id,
    lessonVersion: lesson.version,
    score: result.score,
    at,
  };
  const feedback: PodiFeedbackEvent[] = [
    {
      type: result.correct ? 'correct_answer' : 'incorrect_answer',
      exerciseId: exercise.id,
      score: result.score,
    },
  ];
  const previous = state.educational.attempts.reduce<
    (typeof state.educational.attempts)[number] | undefined
  >((latest, item) => (item.exerciseId === exercise.id ? item : latest), undefined);
  if (previous && result.score > previous.score) {
    feedback.push({ type: 'improvement', exerciseId: exercise.id, score: result.score });
  }
  const vocabulary = { ...state.educational.vocabulary };
  for (const id of new Set(exercise.vocabularyIds)) {
    const prior = Object.hasOwn(vocabulary, id) ? vocabulary[id] : undefined;
    const updated = updateVocabulary(prior, result.correct, () => now, reviewPolicy);
    if (updated.everMastered && !prior?.everMastered && updated.mistakes > 0) {
      feedback.push({ type: 'difficult_word_mastered', vocabularyId: id });
    }
    vocabulary[id] = updated;
  }
  return {
    result,
    feedback,
    state: {
      ...state,
      updatedAt: at,
      educational: {
        ...state.educational,
        attempts: [...state.educational.attempts, attempt],
        vocabulary,
      },
    },
  };
}

export function completeEducationalLesson(
  state: ProgressState,
  lesson: Lesson,
  sessionId: string,
  catalog: LearningCatalog,
  clock: LearningClock,
): { state: ProgressState; completed: boolean; feedback: PodiFeedbackEvent[] } {
  const satisfied = new Set(
    state.educational.attempts
      .filter(
        (attempt) =>
          attempt.sessionId === sessionId &&
          attempt.lessonId === lesson.id &&
          attempt.lessonVersion === lesson.version &&
          attempt.score === 1,
      )
      .map(({ exerciseId }) => exerciseId),
  );
  if (
    !lessonAccessible(state, lesson, catalog) ||
    !lesson.exercises.length ||
    lesson.exercises.some(({ id }) => !satisfied.has(id))
  ) {
    return { state, completed: false, feedback: [] };
  }
  const now = clock();
  const completion = completeLesson(
    state,
    { eventId: `lesson_completed:${lesson.id}`, lesson, completedAt: now },
    catalog.worlds,
  );
  const firstCompletion = completion.events.some(({ type }) => type === 'lesson_completed');
  if (!firstCompletion) return { state, completed: true, feedback: [] };
  return {
    completed: true,
    feedback: [
      { type: 'lesson_completed', lessonId: lesson.id },
      ...completion.events.flatMap((event): PodiFeedbackEvent[] =>
        event.type === 'achievement_unlocked'
          ? [{ type: 'milestone_reached', achievementId: event.achievementId }]
          : [],
      ),
    ],
    state: {
      ...completion.state,
      companions: reconcileEvolution(
        completion.state.companions,
        (catalog.journeys ?? companionJourneys).filter(({ worldId }) => worldId === lesson.worldId),
        completion.state.learning.completedLessonIds,
        'pending',
      ),
      educational: {
        ...completion.state.educational,
        completions: [
          ...completion.state.educational.completions,
          { lessonId: lesson.id, at: now.toISOString() },
        ],
      },
    },
  };
}
