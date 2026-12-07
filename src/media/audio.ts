import { AudioMetadataSchema, type AudioMetadata } from "@/domain/model";

export function resolvePlayableAudio(
  audioAssetId: string,
  manifest: AudioMetadata[],
): AudioMetadata | null {
  const item = manifest.find((candidate) => candidate.audioAssetId === audioAssetId);
  if (!item) return null;
  const validated = AudioMetadataSchema.parse(item);
  return validated.rightsStatus === "cleared" &&
    validated.pronunciationReviewStatus === "passed" &&
    validated.technicalReviewStatus === "passed"
    ? validated
    : null;
}
