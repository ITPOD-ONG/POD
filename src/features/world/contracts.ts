import type { ExerciseSubmission, EvaluationResult } from "@/domain/evaluation";
import type { AvatarConfig, Lesson, Locale } from "@/domain/model";
import { resolvePodiOutfit, type PodiContext, type PodiOutfit } from "@/domain/podi";
import type { AudioChannel, AudioSettings } from "@/media/audio-engine";
import type { ProgressState } from "@/storage/progress-state";
import { simulateEnvironment, type EnvironmentInput, type EnvironmentSnapshot } from "@/world/environment";
import {
  locationRestriction, type BlockReason, type MovementTarget, type WorldLocation, type WorldMap, type WorldPosition,
} from "@/world/navigation";

type SceneInput = Omit<EnvironmentInput, "progression" | "regionId">;
type PodiActivity = Pick<PodiContext, "activityId" | "professionId">;

export function selectWorldScene(
  progress: ProgressState, map: WorldMap, position: WorldPosition, environment: SceneInput, activity: PodiActivity = {},
) {
  const { profile, learning } = progress;
  return {
    position,
    locale: profile.locale,
    locations: map.locations.filter((location) => location.regionId === position.regionId).map((location) => ({
      location, restriction: locationRestriction(map, location, learning),
    })),
    avatar: profile.avatar,
    podi: resolvePodiOutfit({ ...activity, ageGroup: profile.ageGroup, worldId: profile.selectedWorldId }),
    environment: simulateEnvironment({ ...environment, regionId: position.regionId, progression: learning }),
    achievementIds: learning.achievementIds,
  };
}

export type WorldMapProps = {
  locale: Locale;
  position: WorldPosition;
  locations: readonly { location: WorldLocation; restriction: BlockReason | null }[];
  onSelect(locationId: string): void;
};
export type LearnerAvatarProps = { appearance: AvatarConfig; target: MovementTarget; reducedMotion: boolean };
export type PodiCompanionProps = { outfit: PodiOutfit; reducedMotion: boolean };
export type NpcProps = { npc: EnvironmentSnapshot["activeNpcs"][number]; reducedMotion: boolean };
export type EnvironmentEffectsProps = Pick<EnvironmentSnapshot, "lighting" | "animations" | "season">
  & { reducedMotion: boolean };
export type InteractiveBuildingProps = {
  location: Extract<WorldLocation, { kind: "building" }>;
  restriction: BlockReason | null;
  onEnter(): void;
};
export type LessonInteractionProps = {
  lesson: Lesson;
  locale: Locale;
  onSubmit(exerciseId: string, submission: ExerciseSubmission): EvaluationResult;
};
export type AchievementsProps = { achievementIds: readonly string[]; locale: Locale };
export type AudioSettingsProps = {
  settings: AudioSettings;
  onActivate(): Promise<boolean>;
  onMute(muted: boolean): void;
  onVolume(channel: AudioChannel, volume: number): void;
};
