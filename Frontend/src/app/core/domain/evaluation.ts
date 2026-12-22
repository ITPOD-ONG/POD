import { resolvePlayableAudio } from './audio';
import type { ContentLocale } from './locale';
import type { AnswerPolicy, AudioMetadata, Exercise, LocalizedText } from './model';

// Ported unchanged from the former src/domain/evaluation.ts.

export type ExerciseSubmission =
  | {
      type:
        | 'single_choice'
        | 'multiple_choice'
        | 'vocabulary_recognition'
        | 'listening_comprehension'
        | 'contextual_dialogue';
      selectedChoiceIds: string[];
    }
  | {
      type: 'typed_answer' | 'translation_hu_ro' | 'translation_ro_hu' | 'missing_words';
      answer: string;
    }
  | { type: 'ordering'; tokenIds: string[] }
  | { type: 'matching'; pairs: { leftId: string; rightId: string }[] };

export type EvaluationResult = {
  correct: boolean;
  score: number;
  feedback?: LocalizedText;
  spellingHint?: 'check_diacritics';
  unavailable?: 'audio_unavailable';
};

const defaultPolicy: AnswerPolicy = { caseSensitive: false, punctuation: 'ignore_terminal' };
const cedillas: Readonly<Record<string, string>> = { Ş: 'Ș', ş: 'ș', Ţ: 'Ț', ţ: 'ț' };

export function normalizeAnswer(
  value: string,
  policy = defaultPolicy,
  locale: ContentLocale = 'ro',
): string {
  let text = value.normalize('NFC').trim().replace(/\s+/gu, ' ');
  if (locale === 'ro') text = text.replace(/[ŞşŢţ]/gu, (letter) => cedillas[letter] ?? letter);
  if (policy.punctuation === 'ignore_terminal') text = text.replace(/[.!]+$/u, '').trimEnd();
  return policy.caseSensitive ? text : text.toLocaleLowerCase(locale);
}

export function evaluateText(
  answer: string,
  alternatives: readonly string[],
  policy = defaultPolicy,
  locale: ContentLocale = 'ro',
): EvaluationResult {
  const normalized = normalizeAnswer(answer, policy, locale);
  const expected = alternatives.map((item) => normalizeAnswer(item, policy, locale));
  const correct = normalized.length > 0 && expected.includes(normalized);
  const withoutMarks = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '');
  const spellingHint =
    !correct &&
    normalized.length > 0 &&
    expected.some((item) => withoutMarks(item) === withoutMarks(normalized));
  return {
    correct,
    score: Number(correct),
    ...(spellingHint ? { spellingHint: 'check_diacritics' as const } : {}),
  };
}

function scored(score: number): EvaluationResult {
  return { score, correct: score === 1 };
}

export function evaluateExercise(
  exercise: Exercise,
  submission: ExerciseSubmission,
  audio: readonly AudioMetadata[] = [],
): EvaluationResult {
  if (exercise.type !== submission.type) return scored(0);
  if (
    exercise.type === 'listening_comprehension' &&
    !resolvePlayableAudio(exercise.audioAssetId, audio, {
      contentType: 'exercise',
      contentId: exercise.id,
    })
  ) {
    return { ...scored(0), unavailable: 'audio_unavailable' };
  }
  let result = scored(0);
  if ('options' in exercise && 'selectedChoiceIds' in submission) {
    const selected = new Set(submission.selectedChoiceIds);
    if (
      selected.size === submission.selectedChoiceIds.length &&
      [...selected].every((id) => exercise.options.some((option) => option.id === id))
    ) {
      const hits = exercise.correctChoiceIds.filter((id) => selected.has(id)).length;
      result = scored(
        Math.max(0, (hits - (selected.size - hits)) / exercise.correctChoiceIds.length),
      );
    }
  } else if ('acceptedAnswers' in exercise && 'answer' in submission) {
    result = evaluateText(
      submission.answer,
      exercise.acceptedAnswers,
      exercise.answerPolicy,
      exercise.type === 'translation_ro_hu' ? 'hu' : 'ro',
    );
  } else if (exercise.type === 'ordering' && submission.type === 'ordering') {
    const order = submission.tokenIds;
    if (
      order.length === exercise.tokens.length &&
      new Set(order).size === order.length &&
      order.every((id) => exercise.tokens.some((token) => token.id === id))
    ) {
      result = scored(
        exercise.correctOrder.filter((id, index) => id === order[index]).length /
          exercise.correctOrder.length,
      );
    }
  } else if (exercise.type === 'matching' && submission.type === 'matching') {
    const pairs = submission.pairs;
    if (
      new Set(pairs.map(({ leftId }) => leftId)).size === pairs.length &&
      new Set(pairs.map(({ rightId }) => rightId)).size === pairs.length &&
      pairs.every(
        ({ leftId, rightId }) =>
          exercise.left.some(({ id }) => id === leftId) &&
          exercise.right.some(({ id }) => id === rightId),
      )
    ) {
      result = scored(
        exercise.pairs.filter((expected) =>
          pairs.some(
            (pair) => pair.leftId === expected.leftId && pair.rightId === expected.rightId,
          ),
        ).length / exercise.pairs.length,
      );
    }
  }
  return {
    ...result,
    feedback: result.correct ? exercise.feedbackCorrect : exercise.feedbackIncorrect,
  };
}
