import { eligibleCinematics, markCinematicSeen, type CinematicDefinition, type DomainEvent } from "@/domain/progression";
import type { ProgressState } from "@/storage/progress-state";
import type { ProgressStore } from "@/storage/progress-store";
import type { WorldPosition } from "./navigation";

export type CinematicCue = { eventId: string; definition: CinematicDefinition };
type CueWithId = { eventId: string };
export type CinematicOutcome = "finished" | "skipped" | "failed";
export type CinematicState<Cue extends CueWithId = CinematicCue> =
  | { phase: "idle" }
  | { phase: "playing" | "summary"; cue: Cue; returnTo: WorldPosition }
  | { phase: "returning"; cue: Cue; returnTo: WorldPosition; outcome: CinematicOutcome };
export type CinematicAction<Cue extends CueWithId = CinematicCue> =
  | { type: "start"; cue: Cue; position: WorldPosition; reducedMotion: boolean }
  | { type: "reduce_motion" }
  | { type: "end"; eventId: string; outcome: CinematicOutcome }
  | { type: "restored"; eventId: string };

export function selectCinematicCues(
  progress: ProgressState,
  definitions: readonly CinematicDefinition[],
  events?: readonly DomainEvent[],
): CinematicCue[] {
  const milestones = events && new Set(events.flatMap((event) =>
    event.type === "achievement_unlocked" ? [event.achievementId] : []));
  const cues = new Map<string, CinematicCue>();
  for (const definition of eligibleCinematics(progress, [...definitions])) {
    if (milestones && !milestones.has(definition.requiredAchievementId)) continue;
    const eventId = `cinematic:${definition.id}`;
    if (!cues.has(eventId)) cues.set(eventId, { eventId, definition });
  }
  return [...cues.values()];
}

// Persist the claim before displaying either the scene or its accessible summary.
export async function claimCinematic(store: ProgressStore, cue: CinematicCue, now: Date): Promise<boolean> {
  let claimed = false;
  await store.update((progress) => {
    const [eligible] = selectCinematicCues(progress, [cue.definition]);
    claimed = eligible?.eventId === cue.eventId;
    return claimed ? markCinematicSeen(progress, cue.definition.id, now) : progress;
  });
  return claimed;
}

export function reduceCinematic<Cue extends CueWithId>(
  state: CinematicState<Cue>, action: CinematicAction<Cue>,
): CinematicState<Cue> {
  if (state.phase === "idle") {
    if (action.type !== "start") return state;
    return {
      phase: action.reducedMotion ? "summary" : "playing",
      cue: action.cue,
      returnTo: { ...action.position, target: { ...action.position.target } },
    };
  }
  if (action.type === "reduce_motion" && state.phase === "playing") return { ...state, phase: "summary" };
  if (action.type === "end" && (state.phase === "playing" || state.phase === "summary")
    && action.eventId === state.cue.eventId) {
    return { ...state, phase: "returning", outcome: action.outcome };
  }
  if (action.type === "restored" && state.phase === "returning" && action.eventId === state.cue.eventId) {
    return { phase: "idle" };
  }
  return state;
}
