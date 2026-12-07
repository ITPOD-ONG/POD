import type { ProgressState } from "@/storage/progress-state";
import type { Lesson, LearningWorld } from "./model";
import { recommendReviews, type LearningClock } from "./vocabulary";

const calendar = new Intl.DateTimeFormat("en", {
  timeZone: "Europe/Bucharest", year: "numeric", month: "2-digit", day: "2-digit",
});

function studyDay(date: Date): number {
  const fields = Object.fromEntries(calendar.formatToParts(date).map(({ type, value }) => [type, value]));
  return Math.floor(Date.UTC(Number(fields.year), Number(fields.month) - 1, Number(fields.day)) / 86_400_000);
}

export function selectLearningStatistics(
  state: ProgressState, lessons: readonly Lesson[], worlds: readonly LearningWorld[], clock: LearningClock,
) {
  const { attempts, vocabulary, completions } = state.educational;
  const learned = new Set(state.learning.completedLessonIds);
  const unlocked = new Set(state.learning.unlockedRegionIds);
  const now = clock();
  const activityDays = new Set([...attempts, ...completions]
    .map(({ at }) => new Date(at)).filter((date) => date <= now).map(studyDay));
  const today = studyDay(now);
  let day = activityDays.has(today) ? today : today - 1;
  let currentStreak = 0;
  while (activityDays.has(day--)) currentStreak++;
  return {
    completedLessons: learned.size,
    vocabularyEncountered: Object.keys(vocabulary).length,
    vocabularyMastered: Object.values(vocabulary).filter(({ everMastered }) => everMastered).length,
    answerAccuracy: attempts.length ? attempts.filter(({ score }) => score === 1).length / attempts.length : null,
    frequentlyMistaken: Object.entries(vocabulary).filter(([, entry]) => entry.mistakes >= 2)
      .sort(([aId, a], [bId, b]) => b.mistakes - a.mistakes || (aId < bId ? -1 : aId > bId ? 1 : 0))
      .map(([id]) => id),
    reviewRecommendations: recommendReviews(vocabulary, () => now),
    history: [
      ...attempts.map((attempt) => ({ kind: "answer" as const, ...attempt })),
      ...completions.map((completion) => ({ kind: "lesson_completed" as const, ...completion })),
    ].sort((a, b) => b.at.localeCompare(a.at)),
    currentStreak,
    regions: worlds.flatMap((world) => world.regions.map((region) => {
      const offered = lessons.filter(({ regionId, worldId }) => regionId === region.id && worldId === world.id);
      return {
        worldId: world.id, regionId: region.id, unlocked: world.available && unlocked.has(region.id),
        completed: offered.filter(({ id }) => learned.has(id)).length, total: offered.length,
      };
    })),
  };
}

export type LearningStatistics = ReturnType<typeof selectLearningStatistics>;
