import { evolutionStages, type CompanionJourney, type EvolutionMilestone, type TransformationStage } from "@/domain/companion-evolution";
import { evolutionAudio } from "@/media/companion-audio";
import type { ProgressState } from "@/storage/progress-state";
import type { ProgressStore } from "@/storage/progress-store";

export function evolutionCue(journeyId: string, stage: TransformationStage) {
  return {
    kind: "evolution" as const,
    journeyId, stage,
    eventId: `cinematic:companion:${journeyId}:${stage}`,
    fromStage: evolutionStages[evolutionStages.indexOf(stage) - 1] ?? "intact_egg",
    animationId: `podi.evolve.${stage}`,
    audioCues: evolutionAudio[stage],
  };
}
export type EvolutionCue = ReturnType<typeof evolutionCue>;

export function pendingEvolutionCues(progress: ProgressState, journey: CompanionJourney): EvolutionCue[] {
  return (progress.companions[journey.id]?.milestones ?? [])
    .filter(({ ceremony }) => ceremony === "pending")
    .map(({ stage }) => evolutionCue(journey.id, stage));
}

async function updateCeremony(
  store: ProgressStore, cue: EvolutionCue, from: EvolutionMilestone["ceremony"], to: EvolutionMilestone["ceremony"],
  claimId: string,
): Promise<boolean> {
  let updated = false;
  await store.update((progress) => {
    const companion = progress.companions[cue.journeyId];
    const milestone = companion?.milestones.find(({ stage }) => stage === cue.stage);
    if (!companion || milestone?.ceremony !== from || !claimId ||
      (from === "started" && milestone.claimId !== claimId) ||
      cue.eventId !== evolutionCue(cue.journeyId, cue.stage).eventId) return progress;
    updated = true;
    return {
      ...progress,
      companions: {
        ...progress.companions,
        [cue.journeyId]: {
          ...companion,
          milestones: companion.milestones.map((entry) => entry === milestone
            ? { stage: entry.stage, ceremony: to, ...(to === "started" ? { claimId } : {}) } : entry),
        },
      },
    };
  });
  return updated;
}

export function claimEvolution(store: ProgressStore, cue: EvolutionCue, claimId: string) {
  return updateCeremony(store, cue, "pending", "started", claimId);
}

export function settleEvolution(
  store: ProgressStore, cue: EvolutionCue, claimId: string, status: "viewed" | "skipped" | "failed" | "interrupted",
) {
  return updateCeremony(store, cue, "started", status, claimId);
}
