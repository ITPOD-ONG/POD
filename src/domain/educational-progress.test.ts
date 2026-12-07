import { describe, expect, it } from "vitest";
import { learningWorlds } from "@/content/worlds";
import { createInitialProgress } from "@/storage/progress-state";
import { estimateProficiency, selectNextExercise } from "./adaptive-learning";
import { completeEducationalLesson, recordExerciseAttempt, selectReviewFeedback } from "./educational-progress";
import { selectLearningStatistics } from "./learning-statistics";
import { LessonSchema } from "./model";
import { recommendReviews, updateVocabulary, type ReviewPolicy } from "./vocabulary";

const start = new Date("2026-12-07T21:40:00Z");
const clockAt = (minutes: number) => () => new Date(start.getTime() + minutes * 60_000);
const policy: ReviewPolicy = { intervalsMinutes: [10, 20, 40], relearnMinutes: 2, masteryBox: 3 };
const topic = { ro: "Exemplu sintetic", hu: "Szemléltető példa" };
const base = {
  lessonId: "test_lesson", instruction: topic, prompt: topic, feedbackCorrect: topic, feedbackIncorrect: topic,
  type: "typed_answer", acceptedAnswers: ["Bună"], acceptedAnswerGroupId: "test_answers",
  normalizationRule: "unicode_casefold_trim_punctuation",
};
const lesson = LessonSchema.parse({
  id: base.lessonId, worldId: "ro_zero", regionId: "ro_zero_village", title: topic, summary: topic,
  version: "1.0.0", xpReward: 100, bridgeUnits: 1, prerequisiteLessonIds: [], illustrative: true,
  exercises: [
    { ...base, id: "easy", difficulty: "foundation" },
    { ...base, id: "challenging", difficulty: "challenge", vocabularyIds: ["word_one"] },
  ],
});
const catalog = { worlds: learningWorlds };
const initial = () => createInitialProgress(start);
const attempt = (state: ReturnType<typeof initial>, id: string, exerciseId: string, answer: string, time = 0, sessionId = "session") =>
  recordExerciseAttempt(state, lesson, { attemptId: id, sessionId, exerciseId, submission: { type: "typed_answer", answer } },
    catalog, clockAt(time), policy);

describe("educational progression", () => {
  it("requires evaluated evidence from the same lesson version and session before granting rewards", () => {
    const starting = initial();
    expect(completeEducationalLesson(starting, lesson, "session", catalog, clockAt(0)).state).toBe(starting);
    const wrong = attempt(starting, "one", "easy", "Nu");
    expect(wrong.feedback).toContainEqual({ type: "incorrect_answer", exerciseId: "easy", score: 0 });
    expect(attempt(wrong.state, "one", "easy", "Bună").state).toBe(wrong.state);
    const corrected = attempt(wrong.state, "two", "easy", "Bună");
    expect(corrected.feedback.map(({ type }) => type)).toEqual(["correct_answer", "improvement"]);
    const solved = attempt(corrected.state, "three", "challenging", "Bună").state;
    expect(completeEducationalLesson(solved, lesson, "other_session", catalog, clockAt(0)).completed).toBe(false);
    expect(completeEducationalLesson(solved, { ...lesson, version: "2.0.0" }, "session", catalog, clockAt(0)).completed).toBe(false);
    const result = completeEducationalLesson(solved, lesson, "session", catalog, clockAt(0));
    expect(result).toMatchObject({
      completed: true, state: { learning: { xp: 100, bridgeUnits: 1, unlockedRegionIds: ["ro_zero_village", "ro_zero_town"] } },
      feedback: [{ type: "lesson_completed" }, { type: "milestone_reached" }],
    });
    expect(completeEducationalLesson(result.state, lesson, "session", catalog, clockAt(1))).toEqual({
      state: result.state, completed: true, feedback: [],
    });
    expect(attempt(starting, "four", "unknown", "Bună").state).toBe(starting);
    expect(recordExerciseAttempt(starting, { ...lesson, prerequisiteLessonIds: ["missing"] }, {
      attemptId: "five", sessionId: "session", exerciseId: "easy", submission: { type: "typed_answer", answer: "Bună" },
    }, catalog, clockAt(0)).state).toBe(starting);
  });

  it("adapts difficulty and favors repeated mistakes and due vocabulary without mutating progress", () => {
    let progress = initial();
    expect(estimateProficiency(progress)).toBe("foundation");
    expect(selectNextExercise(lesson.exercises, progress, clockAt(0))?.id).toBe("easy");
    expect(selectNextExercise(lesson.exercises, progress, clockAt(0), { proficiency: "challenge" })?.id).toBe("challenging");
    for (let index = 0; index < 3; index++) progress = attempt(progress, `mistake_${index}`, "challenging", "Nu", index).state;
    expect(selectNextExercise(lesson.exercises, progress, clockAt(4))?.id).toBe("challenging");
    expect(selectNextExercise(lesson.exercises, progress, clockAt(4), { excludedIds: ["challenging"] })?.id).toBe("easy");
    expect(selectReviewFeedback(progress, clockAt(4))).toEqual([{ type: "review_recommended", vocabularyId: "word_one" }]);
    expect(progress.learning.xp).toBe(0);
  });

  it("releases difficult-word mastery after spaced recall and reports a Bucharest calendar streak", () => {
    let progress = initial();
    progress = attempt(progress, "wrong", "challenging", "Nu", 0).state;
    progress = attempt(progress, "first", "challenging", "Bună", 2).state;
    progress = attempt(progress, "second", "challenging", "Bună", 12).state;
    const mastered = attempt(progress, "third", "challenging", "Bună", 32);
    expect(mastered.feedback).toContainEqual({ type: "difficult_word_mastered", vocabularyId: "word_one" });
    const stats = selectLearningStatistics(mastered.state, [lesson], learningWorlds, clockAt(40));
    expect(stats).toMatchObject({
      completedLessons: 0, vocabularyEncountered: 1, vocabularyMastered: 1, answerAccuracy: 0.75, currentStreak: 2,
    });
    expect(stats.history).toHaveLength(4);
    expect(selectLearningStatistics(mastered.state, [lesson], learningWorlds, clockAt(3000)).currentStreak).toBe(0);
  });
});

describe("spaced repetition", () => {
  it("uses configured due intervals, stops early repeat farming and preserves earned mastery through mistakes", () => {
    const first = updateVocabulary(undefined, true, clockAt(0), policy);
    expect(first).toMatchObject({ box: 1, dueAt: clockAt(10)().toISOString() });
    const early = updateVocabulary(first, true, clockAt(1), policy);
    expect(early).toMatchObject({ box: 1, dueAt: first.dueAt });
    const second = updateVocabulary(early, true, clockAt(10), policy);
    const third = updateVocabulary(second, true, clockAt(30), policy);
    const wrong = updateVocabulary(third, false, clockAt(50), policy);
    expect(wrong).toMatchObject({ box: 2, everMastered: true, mistakes: 1, dueAt: clockAt(52)().toISOString() });
    expect(recommendReviews({ mastered: third, difficult: wrong }, clockAt(51))).toEqual([]);
    expect(recommendReviews({ mastered: third, difficult: wrong }, clockAt(70)).map(({ vocabularyId }) => vocabularyId))
      .toEqual(["difficult", "mastered"]);
  });
});
