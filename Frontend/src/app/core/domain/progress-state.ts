import { z } from 'zod';
import { CompanionsSchema, reconcileEvolution } from './companion-evolution';
import { companionJourneys } from './companion-journeys';
import { createEducationalState, EducationalStateSchema } from './learning-state';
import { LearnerProfileSchema } from './model';

// The locally stored progress (localStorage `pod.progress.v1`, schema v3), ported unchanged from the former
// src/storage/progress-state.ts. Never change this shape without a migration in progress-migration.ts.

export const CURRENT_PROGRESS_VERSION = 3 as const;

const UniqueIdListSchema = z.array(z.string().min(1)).transform((values) => [...new Set(values)]);

export const ProgressStateV1Schema = z.object({
  schemaVersion: z.literal(1),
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
    weatherMode: z.literal('simulated'),
    seenCinematicIds: UniqueIdListSchema,
  }),
  updatedAt: z.iso.datetime(),
});

export const ProgressStateV2Schema = ProgressStateV1Schema.extend({
  schemaVersion: z.literal(2),
  educational: EducationalStateSchema,
});

export const ProgressStateSchema = ProgressStateV2Schema.extend({
  schemaVersion: z.literal(CURRENT_PROGRESS_VERSION),
  companions: CompanionsSchema,
});

export type ProgressState = z.infer<typeof ProgressStateSchema>;

export function createInitialProgress(now = new Date()): ProgressState {
  return {
    schemaVersion: CURRENT_PROGRESS_VERSION,
    profile: {
      profileId: 'local_demo',
      locale: 'hu',
      ageGroup: 'adult',
      selectedWorldId: 'ro_zero',
      avatar: {
        body: 'default',
        skinTone: 'medium',
        hair: 'short',
        outfit: 'teal',
        accessoryIds: [],
      },
    },
    learning: {
      xp: 0,
      completedLessonIds: [],
      unlockedRegionIds: ['ro_zero_village'],
      bridgeUnits: 0,
      achievementIds: [],
      cosmeticIds: [],
      collectibleIds: [],
      processedEventIds: [],
    },
    presentation: { weatherMode: 'simulated', seenCinematicIds: [] },
    educational: createEducationalState(),
    companions: reconcileEvolution({}, companionJourneys, [], 'historical'),
    updatedAt: now.toISOString(),
  };
}
