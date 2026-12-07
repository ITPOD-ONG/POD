import { z } from "zod";
import { createEducationalState } from "@/domain/learning-state";
import { createInitialProgress, ProgressStateSchema, ProgressStateV1Schema, type ProgressState } from "./progress-state";

const LegacyProgressV0Schema = z.object({
  schemaVersion: z.literal(0),
  xp: z.number().int().nonnegative().default(0),
  completedLessonIds: z.array(z.string()).default([]),
});

export type RecoveryResult = {
  state: ProgressState;
  status: "current" | "migrated" | "recovered";
};

export function recoverProgress(raw: string | null, now = new Date()): RecoveryResult {
  if (!raw) return { state: createInitialProgress(now), status: "recovered" };

  try {
    const unknownValue: unknown = JSON.parse(raw);
    const current = ProgressStateSchema.safeParse(unknownValue);
    if (current.success) return { state: current.data, status: "current" };

    const previous = ProgressStateV1Schema.safeParse(unknownValue);
    if (previous.success) {
      return { state: { ...previous.data, schemaVersion: 2, educational: createEducationalState() }, status: "migrated" };
    }

    // Preserve valid earned progress when only the new educational data is corrupt.
    const base = ProgressStateSchema.omit({ educational: true }).safeParse(unknownValue);
    if (base.success) {
      return { state: { ...base.data, educational: createEducationalState() }, status: "recovered" };
    }

    const legacy = LegacyProgressV0Schema.safeParse(unknownValue);
    if (legacy.success) {
      const state = createInitialProgress(now);
      state.learning.xp = legacy.data.xp;
      state.learning.completedLessonIds = [...new Set(legacy.data.completedLessonIds)];
      state.updatedAt = now.toISOString();
      return { state: ProgressStateSchema.parse(state), status: "migrated" };
    }
  } catch {
    // A corrupted local value is disposable synthetic demo data.
  }

  return { state: createInitialProgress(now), status: "recovered" };
}
