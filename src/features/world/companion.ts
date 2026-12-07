import {
  initialCompanion, selectEvolution, type CompanionJourney, type EvolutionStage,
} from "@/domain/companion-evolution";
import type { PodiFeedbackEvent } from "@/domain/educational-progress";
import { resolvePodiOutfit, type PodiContext } from "@/domain/podi";
import type { ProgressState } from "@/storage/progress-state";
import type { EnvironmentSnapshot } from "@/world/environment";
import type { JourneySnapshot } from "@/world/companion-sequence";
import type { TravelMode } from "@/world/companion-travel";
import type { MovementTarget } from "@/world/navigation";

export type AttachmentAnchor = "left_hand" | "right_hand" | "left_arm" | "right_arm" |
  "ground" | "saddle" | "back" | "camera_focus";
export type ActorAnchors = Readonly<Partial<Record<AttachmentAnchor, MovementTarget>>>;
export type CompanionAnchors = { avatar: ActorAnchors; podi: ActorAnchors };
export type AvatarPodiInteraction = "carry" | "cradle" | "assist" | "walk_beside" | "follow" |
  "mount" | "ride" | "takeoff" | "flight" | "landing" | "dismount";
type ChoreographyStep = { interaction: AvatarPodiInteraction; avatarAnchor: AttachmentAnchor; podiAnchor: AttachmentAnchor };
const ground = (interaction: AvatarPodiInteraction): ChoreographyStep =>
  ({ interaction, avatarAnchor: "ground", podiAnchor: "ground" });
const riding = (interaction: AvatarPodiInteraction): ChoreographyStep =>
  ({ interaction, avatarAnchor: "ground", podiAnchor: "saddle" });

export const companionChoreography: Record<TravelMode, readonly ChoreographyStep[]> = {
  carry_egg: [{ interaction: "carry", avatarAnchor: "right_hand", podiAnchor: "ground" }],
  cradle_egg: [{ interaction: "cradle", avatarAnchor: "left_arm", podiAnchor: "ground" }],
  carry_hatching_dragon: [{ interaction: "cradle", avatarAnchor: "right_arm", podiAnchor: "ground" }],
  assisted_walk: [{ interaction: "assist", avatarAnchor: "right_hand", podiAnchor: "ground" }],
  companion_walk: [ground("walk_beside")], companion_run: [ground("follow")], wing_practice: [ground("follow")],
  mounted_travel: [riding("mount"), riding("ride"), riding("dismount")],
  mounted_flight: [riding("mount"), riding("takeoff"), riding("flight"), riding("landing"), riding("dismount")],
};

const behaviours = {
  intact_egg: ["gentle_rock"], cracked_egg: ["gentle_rock", "shell_twitch"],
  head_emerging: ["blink", "look_around"], legs_emerging: ["blink", "look_around", "stay_close"],
  baby_dragon: ["walk", "play", "greet_animals"], juvenile_dragon: ["run", "explore", "wing_practice"],
  small_wings: ["run", "explore", "wing_practice"], rideable_dragon: ["wing_stretch", "mounted_travel"],
  flight_dragon: ["wing_stretch", "mounted_travel", "flight"],
} as const satisfies Record<EvolutionStage, readonly string[]>;
type CompanionBehaviour = (typeof behaviours)[EvolutionStage][number] | "rest" | "shelter";
type SceneEnvironment = Pick<EnvironmentSnapshot, "animations" | "timeOfDay" | "season">;

export function selectCompanionBehaviour(
  stage: EvolutionStage, context: PodiContext, environment: SceneEnvironment, feedback?: PodiFeedbackEvent,
) {
  const shellStage = ["intact_egg", "cracked_egg", "head_emerging", "legs_emerging"].includes(stage);
  const sheltered = !environment.animations.outdoorActivities;
  const activities: readonly CompanionBehaviour[] = sheltered
    ? [environment.timeOfDay === "night" ? "rest" : "shelter"] : behaviours[stage];
  const reaction = !feedback ? "idle" : shellStage ? "shell_response"
    : feedback.type === "incorrect_answer" || feedback.type === "review_recommended" ? "encourage" : "celebrate";
  return {
    characterId: "podi" as const, stage, activities, reaction,
    protection: shellStage && (sheltered || environment.season === "winter") ? "cradle_cover" as const : null,
    outfit: shellStage ? null : resolvePodiOutfit(context),
    helper: { characterId: "podi" as const, feedback },
  };
}

export function selectCompanionScene(
  progress: ProgressState, journey: CompanionJourney, playback: JourneySnapshot,
  environment: SceneEnvironment, context: Omit<PodiContext, "worldId" | "ageGroup"> = {}, feedback?: PodiFeedbackEvent,
) {
  const evolution = selectEvolution(progress.companions[journey.id] ?? initialCompanion(), journey);
  const activeCinematic = playback.cinematic.phase !== "idle" && playback.cinematic.cue.kind === "evolution"
    ? playback.cinematic : null;
  const travel = playback.travel.phase === "travelling" ? playback.travel.event : null;
  return {
    ...evolution, activeCinematic, travelMode: travel?.mode ?? null, travelPresentation: travel?.presentation ?? null,
    recoverable: evolution.recoverable.filter(({ stage }) =>
      activeCinematic?.cue.kind !== "evolution" || activeCinematic.cue.stage !== stage),
    visualState: activeCinematic?.phase === "playing" ? "evolving" as const
      : activeCinematic?.phase === "summary" ? "summary" as const
        : travel ? "travelling" as const : "idle" as const,
    choreography: travel?.presentation === "animated" ? companionChoreography[travel.mode] : [],
    visual: selectCompanionBehaviour(evolution.stage,
      { ...context, ageGroup: progress.profile.ageGroup, worldId: journey.worldId }, environment, feedback),
    avatar: progress.profile.avatar,
  };
}

export type CompanionRendererProps = ReturnType<typeof selectCompanionScene> & {
  anchors: CompanionAnchors;
  reducedMotion: boolean;
};
