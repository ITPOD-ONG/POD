import { z } from "zod";
import { LearnerProfileSchema } from "@/domain/model";

export const CURRENT_PROGRESS_VERSION = 1 as const;

const UniqueIdListSchema = z.array(z.string().min(1)).transform((values) => [...new Set(values)]);

export const ProgressStateSchema = z.object({
  schemaVersion: z.literal(CURRENT_PROGRESS_VERSION),
  profile: LearnerProfileSchema,
  learning: z.object({
    xp: z.number().int().nonnegative(),
    completedLessonIds: UniqueIdListSchema,
    unlockedRegionIds: UniqueIdListSchema,
    bridgeUnits: z.number().int().nonnegative(),
    achievementIds: UniqueIdListSchema,
    cosmeticIds: UniqueIdListSchema,
    collectibleIds: UniqueIdListSchema,
    processedEventIds: UniqueIdListSchema,
  }),
  presentation: z.object({
    weatherMode: z.literal("simulated"),
    seenCinematicIds: UniqueIdListSchema,
  }),
  updatedAt: z.string().datetime(),
});

export type ProgressState = z.infer<typeof ProgressStateSchema>;

export function createInitialProgress(now = new Date()): ProgressState {
  return {
    schemaVersion: CURRENT_PROGRESS_VERSION,
    profile: {
      profileId: "local_demo",
      locale: "hu",
      ageGroup: "adult",
      selectedWorldId: "ro_zero",
      avatar: { body: "default", skinTone: "medium", hair: "short", outfit: "teal", accessoryIds: [] },
    },
    learning: {
      xp: 0,
      completedLessonIds: [],
      unlockedRegionIds: ["ro_zero_village"],
      bridgeUnits: 0,
      achievementIds: [],
      cosmeticIds: [],
      collectibleIds: [],
      processedEventIds: [],
    },
    presentation: { weatherMode: "simulated", seenCinematicIds: [] },
    updatedAt: now.toISOString(),
  };
}
