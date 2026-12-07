import type { TransformationStage } from "@/domain/companion-evolution";
import type { AudioEngine } from "./audio-engine";

export type CompanionAudioCue = "egg_crack" | "hatch" | "growth" | "wing_unfold" |
  "footsteps" | "companion_motion" | "mount" | "wing_flap" | "takeoff" | "land" | "celebration";

export const evolutionAudio: Record<TransformationStage, readonly CompanionAudioCue[]> = {
  cracked_egg: ["egg_crack"], head_emerging: ["companion_motion"], legs_emerging: ["companion_motion"],
  baby_dragon: ["hatch"], juvenile_dragon: ["growth"], small_wings: ["wing_unfold"],
  rideable_dragon: ["wing_unfold", "celebration"], flight_dragon: ["takeoff", "celebration"],
};

// Populate this catalogue only with approved asset IDs. The shared engine resolves their local sources.
export type CompanionAudioAssets = Readonly<Partial<Record<CompanionAudioCue, string>>>;

export function playCompanionCue(
  engine: AudioEngine, assets: CompanionAudioAssets, cue: CompanionAudioCue, signal: AbortSignal,
): Promise<boolean> {
  const asset = assets[cue];
  return asset ? engine.play("effects", asset, signal) : Promise.resolve(false);
}
