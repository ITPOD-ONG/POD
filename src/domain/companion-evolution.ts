import { z } from "zod";
import type { WorldId } from "./model";

export const evolutionStages = [
  "intact_egg", "cracked_egg", "head_emerging", "legs_emerging", "baby_dragon",
  "juvenile_dragon", "small_wings", "rideable_dragon", "flight_dragon",
] as const;
export type EvolutionStage = (typeof evolutionStages)[number];
export type TransformationStage = Exclude<EvolutionStage, "intact_egg">;
const transformationStages = evolutionStages.slice(1) as TransformationStage[];

const MilestoneSchema = z.object({
  stage: z.enum(transformationStages),
  ceremony: z.enum(["pending", "started", "viewed", "skipped", "failed", "interrupted", "historical"]),
  claimId: z.string().min(1).optional(),
}).refine(({ ceremony, claimId }) => (ceremony === "started") === Boolean(claimId));
export const CompanionProgressSchema = z.object({
  stage: z.enum(evolutionStages),
  milestones: z.array(MilestoneSchema),
}).refine(({ stage, milestones }) =>
  stage === (milestones.at(-1)?.stage ?? "intact_egg") &&
  milestones.every((milestone, index) => milestone.stage === transformationStages[index]));

export type CompanionProgress = z.infer<typeof CompanionProgressSchema>;
export type EvolutionMilestone = CompanionProgress["milestones"][number];
export const CompanionsSchema = z.record(z.string().regex(/^[a-z][a-z0-9_]*$/), CompanionProgressSchema);
export type Companions = z.infer<typeof CompanionsSchema>;

export type JourneyCheckpoint = {
  key: string;
  regionKey: string;
  stage: EvolutionStage;
  completedLessonId: string | null;
};
export type CompanionJourney = {
  id: string;
  worldId: WorldId;
  checkpoints: readonly JourneyCheckpoint[];
};

export function defineCompanionJourney(journey: CompanionJourney): CompanionJourney {
  const { checkpoints } = journey;
  const lessonIds = checkpoints.flatMap(({ completedLessonId }) => completedLessonId ? [completedLessonId] : []);
  if (!/^[a-z][a-z0-9_]*$/.test(journey.id) || !checkpoints.length ||
    checkpoints.some(({ key, regionKey, stage, completedLessonId }, index) =>
      !key.trim() || !regionKey.trim() || stage !== evolutionStages[index] || completedLessonId === "") ||
    new Set(checkpoints.map(({ key }) => key)).size !== checkpoints.length ||
    new Set(lessonIds).size !== lessonIds.length) {
    throw new Error("Companion journeys require ordered stages, unique checkpoints and unique lesson bindings");
  }
  return journey;
}

export function initialCompanion(): CompanionProgress {
  return { stage: "intact_egg", milestones: [] };
}

// Arrival at checkpoint N uses the verified completion of checkpoint N−1.
export function earnedStages(journey: CompanionJourney, completedLessonIds: readonly string[]): TransformationStage[] {
  const completed = new Set(completedLessonIds);
  const earned: TransformationStage[] = [];
  for (const [index, checkpoint] of journey.checkpoints.entries()) {
    const next = journey.checkpoints[index + 1];
    if (!next || next.stage === "intact_egg" || !checkpoint.completedLessonId ||
      !completed.has(checkpoint.completedLessonId)) break;
    earned.push(next.stage);
  }
  return earned;
}

export function reconcileEvolution(
  existing: Companions, journeys: readonly CompanionJourney[], completedLessonIds: readonly string[],
  newCeremonies: "pending" | "historical",
): Companions {
  let result = existing;
  for (const journey of journeys) {
    const prior = Object.hasOwn(existing, journey.id) ? existing[journey.id] : undefined;
    const earned = earnedStages(journey, completedLessonIds);
    const milestoneCount = prior?.milestones.length ?? 0;
    if (prior && earned.length <= milestoneCount) continue;
    const milestones: EvolutionMilestone[] = [
      ...(prior?.milestones ?? []),
      ...earned.slice(milestoneCount).map((stage) => ({ stage, ceremony: newCeremonies })),
    ];
    result = { ...result, [journey.id]: { stage: milestones.at(-1)?.stage ?? "intact_egg", milestones } };
  }
  return result;
}

export function selectEvolution(companion: CompanionProgress, journey: CompanionJourney) {
  const current = companion.milestones.length;
  return {
    stage: companion.stage,
    reached: current,
    total: journey.checkpoints.length - 1,
    next: journey.checkpoints[current + 1] ?? null,
    pending: companion.milestones.filter(({ ceremony }) => ceremony === "pending"),
    recoverable: companion.milestones.filter(({ ceremony }) => ceremony === "started"),
  };
}
