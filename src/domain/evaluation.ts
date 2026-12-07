import type { Exercise } from "./model";

export type ExerciseSubmission =
  | { type: "single_choice"; selectedChoiceIds: string[] }
  | { type: "typed_answer"; answer: string };

export type EvaluationResult = { correct: boolean; normalizedAnswer?: string };

export function normalizeAnswer(value: string): string {
  return value
    .normalize("NFC")
    .toLocaleLowerCase("ro-RO")
    .trim()
    .replace(/[\p{P}\p{S}]+/gu, "")
    .replace(/\s+/g, " ");
}

export function evaluateExercise(
  exercise: Exercise,
  submission: ExerciseSubmission,
): EvaluationResult {
  if (exercise.type !== submission.type) return { correct: false };

  if (exercise.type === "single_choice" && submission.type === "single_choice") {
    const expected = [...exercise.correctChoiceIds].sort();
    const received = [...new Set(submission.selectedChoiceIds)].sort();
    return { correct: expected.length === received.length && expected.every((id, i) => id === received[i]) };
  }

  if (exercise.type === "typed_answer" && submission.type === "typed_answer") {
    const normalizedAnswer = normalizeAnswer(submission.answer);
    return {
      correct: exercise.acceptedAnswers.some((answer) => normalizeAnswer(answer) === normalizedAnswer),
      normalizedAnswer,
    };
  }

  return { correct: false };
}
