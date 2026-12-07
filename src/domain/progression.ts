import type { LearningWorld, Lesson } from "./model";
import { ProgressStateSchema, type ProgressState } from "@/storage/progress-state";

export type DomainEvent =
  | { type: "lesson_completed"; lessonId: string; xp: number }
  | { type: "region_unlocked"; regionId: string }
  | { type: "achievement_unlocked"; achievementId: string }
  | { type: "cosmetic_unlocked"; cosmeticId: string }
  | { type: "collectible_unlocked"; collectibleId: string };

export type LessonCompletionCommand = {
  eventId: string;
  lesson: Lesson;
  completedAt: Date;
};

function unique(values: string[]): string[] {
  return [...new Set(values)];
}

export function completeLesson(
  state: ProgressState,
  command: LessonCompletionCommand,
  worlds: LearningWorld[],
): { state: ProgressState; events: DomainEvent[] } {
  if (state.learning.processedEventIds.includes(command.eventId)) return { state, events: [] };

  const alreadyCompleted = state.learning.completedLessonIds.includes(command.lesson.id);
  const completedLessonIds = alreadyCompleted
    ? state.learning.completedLessonIds
    : [...state.learning.completedLessonIds, command.lesson.id];
  const xp = alreadyCompleted ? state.learning.xp : state.learning.xp + command.lesson.xpReward;
  const bridgeUnits = alreadyCompleted
    ? state.learning.bridgeUnits
    : state.learning.bridgeUnits + command.lesson.bridgeUnits;
  const events: DomainEvent[] = alreadyCompleted
    ? []
    : [{ type: "lesson_completed", lessonId: command.lesson.id, xp: command.lesson.xpReward }];

  const unlockedRegionIds = [...state.learning.unlockedRegionIds];
  for (const world of worlds) {
    if (!world.available) continue;
    for (const region of world.regions) {
      if (region.unlockXp <= xp && !unlockedRegionIds.includes(region.id)) {
        unlockedRegionIds.push(region.id);
        events.push({ type: "region_unlocked", regionId: region.id });
      }
    }
  }

  const achievementIds = [...state.learning.achievementIds];
  const cosmeticIds = [...state.learning.cosmeticIds];
  const collectibleIds = [...state.learning.collectibleIds];

  if (!alreadyCompleted && completedLessonIds.length >= 1 && !achievementIds.includes("first_lesson")) {
    achievementIds.push("first_lesson");
    cosmeticIds.push("podi_bronze_medal");
    collectibleIds.push("first_words_badge");
    events.push(
      { type: "achievement_unlocked", achievementId: "first_lesson" },
      { type: "cosmetic_unlocked", cosmeticId: "podi_bronze_medal" },
      { type: "collectible_unlocked", collectibleId: "first_words_badge" },
    );
  }
  if (bridgeUnits >= 3 && !achievementIds.includes("bridge_builder")) {
    achievementIds.push("bridge_builder");
    events.push({ type: "achievement_unlocked", achievementId: "bridge_builder" });
  }

  return {
    state: ProgressStateSchema.parse({
      ...state,
      learning: {
        xp,
        completedLessonIds: unique(completedLessonIds),
        unlockedRegionIds: unique(unlockedRegionIds),
        bridgeUnits,
        achievementIds: unique(achievementIds),
        cosmeticIds: unique(cosmeticIds),
        collectibleIds: unique(collectibleIds),
        processedEventIds: unique([...state.learning.processedEventIds, command.eventId]),
      },
      updatedAt: command.completedAt.toISOString(),
    }),
    events,
  };
}

export type CinematicDefinition = { id: string; requiredAchievementId: string };

export function eligibleCinematics(
  state: ProgressState,
  definitions: CinematicDefinition[],
): CinematicDefinition[] {
  return definitions.filter(
    (definition) =>
      state.learning.achievementIds.includes(definition.requiredAchievementId) &&
      !state.presentation.seenCinematicIds.includes(definition.id),
  );
}

export function markCinematicSeen(state: ProgressState, cinematicId: string, now = new Date()): ProgressState {
  if (state.presentation.seenCinematicIds.includes(cinematicId)) return state;
  return ProgressStateSchema.parse({
    ...state,
    presentation: {
      ...state.presentation,
      seenCinematicIds: [...state.presentation.seenCinematicIds, cinematicId],
    },
    updatedAt: now.toISOString(),
  });
}
