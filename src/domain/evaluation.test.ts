import { describe, expect, it } from "vitest";
import { evaluateExercise, normalizeAnswer } from "./evaluation";
import type { Exercise } from "./model";

const typed: Exercise = {
  id: "typed", lessonId: "lesson", type: "typed_answer",
  instruction: { ro: "Scrie", hu: "Írd le" }, prompt: { ro: "Salut", hu: "Köszönés" },
  feedbackCorrect: { ro: "Corect", hu: "Helyes" }, feedbackIncorrect: { ro: "Nu", hu: "Nem" },
  acceptedAnswerGroupId: "answers", acceptedAnswers: ["Bună ziua", "Buna ziua"],
  normalizationRule: "unicode_casefold_trim_punctuation",
};

describe("exercise evaluation", () => {
  it("normalizes Unicode case, whitespace and punctuation deterministically", () => {
    expect(normalizeAnswer("  BUNĂ,   ziua! ")).toBe("bună ziua");
  });

  it("accepts only explicitly listed normalized answers", () => {
    expect(evaluateExercise(typed, { type: "typed_answer", answer: "Bună ziua!" }).correct).toBe(true);
    expect(evaluateExercise(typed, { type: "typed_answer", answer: "Salut" }).correct).toBe(false);
  });
});
