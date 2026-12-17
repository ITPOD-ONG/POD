import { z } from 'zod';
import { reconcileEvolution, type CompanionJourney } from './companion-evolution';
import { companionJourneys } from './companion-journeys';
import { createEducationalState } from './learning-state';
import {
  createInitialProgress,
  CURRENT_PROGRESS_VERSION,
  ProgressStateSchema,
  ProgressStateV1Schema,
  ProgressStateV2Schema,
  type ProgressState,
} from './progress-state';

// Reads whatever is stored and returns a valid current state, ported unchanged from the former
// src/storage/migration.ts: v0, v1 and v2 migrate; damaged records keep every part that still validates.

const LegacyProgressV0Schema = z.object({
  schemaVersion: z.literal(0),
  xp: z.number().int().nonnegative().default(0),
  completedLessonIds: z.array(z.string()).default([]),
});

export type RecoveryResult = {
  state: ProgressState;
  status: 'current' | 'migrated' | 'recovered';
};

export function recoverProgress(
  raw: string | null,
  now = new Date(),
  journeys: readonly CompanionJourney[] = companionJourneys,
): RecoveryResult {
  const initial = () => ({
    ...createInitialProgress(now),
    companions: reconcileEvolution({}, journeys, [], 'historical'),
  });
  const migrate = (state: Omit<ProgressState, 'companions' | 'schemaVersion'>): ProgressState => ({
    ...state,
    schemaVersion: CURRENT_PROGRESS_VERSION,
    companions: reconcileEvolution({}, journeys, state.learning.completedLessonIds, 'historical'),
  });
  if (!raw) return { state: initial(), status: 'recovered' };

  try {
    const unknownValue: unknown = JSON.parse(raw);
    const current = ProgressStateSchema.safeParse(unknownValue);
    if (current.success) {
      const state = current.data;
      const companions = reconcileEvolution(
        state.companions,
        journeys,
        state.learning.completedLessonIds,
        'historical',
      );
      return companions === state.companions
        ? { state, status: 'current' }
        : { state: { ...state, companions }, status: 'migrated' };
    }

    const versionTwo = ProgressStateV2Schema.safeParse(unknownValue);
    if (versionTwo.success) return { state: migrate(versionTwo.data), status: 'migrated' };

    const previous = ProgressStateV1Schema.safeParse(unknownValue);
    if (previous.success) {
      return {
        state: migrate({ ...previous.data, educational: createEducationalState() }),
        status: 'migrated',
      };
    }

    const recoveryBase = ProgressStateSchema.omit({ educational: true, companions: true });
    const core = recoveryBase.safeParse(unknownValue);
    const versionTwoCore = ProgressStateV2Schema.omit({ educational: true }).safeParse(
      unknownValue,
    );
    if (versionTwoCore.success) {
      return {
        state: migrate({ ...versionTwoCore.data, educational: createEducationalState() }),
        status: 'recovered',
      };
    }
    const base = ProgressStateSchema.omit({ educational: true }).safeParse(unknownValue);
    if (base.success) {
      return {
        state: { ...base.data, educational: createEducationalState() },
        status: 'recovered',
      };
    }
    const noCompanion = ProgressStateSchema.omit({ companions: true }).safeParse(unknownValue);
    if (noCompanion.success) return { state: migrate(noCompanion.data), status: 'recovered' };
    if (core.success) {
      return {
        state: migrate({ ...core.data, educational: createEducationalState() }),
        status: 'recovered',
      };
    }

    const legacy = LegacyProgressV0Schema.safeParse(unknownValue);
    if (legacy.success) {
      const state = initial();
      state.learning.xp = legacy.data.xp;
      state.learning.completedLessonIds = [...new Set(legacy.data.completedLessonIds)];
      return { state: migrate(state), status: 'migrated' };
    }
  } catch {
    // A corrupted local value is disposable synthetic demo data.
  }

  return { state: initial(), status: 'recovered' };
}
