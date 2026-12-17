import { AudioMetadataSchema, type AudioMetadata } from './model';

// Ported unchanged from the former src/media/audio.ts.

/** The recording, only when its rights are cleared and both reviews passed (and it belongs to `target`). */
export function resolvePlayableAudio(
  audioAssetId: string,
  manifest: readonly AudioMetadata[],
  target?: Pick<AudioMetadata, 'contentId' | 'contentType'>,
): AudioMetadata | null {
  const item = manifest.find((candidate) => candidate.audioAssetId === audioAssetId);
  if (!item) return null;
  const validated = AudioMetadataSchema.parse(item);
  return (!target ||
    (target.contentId === validated.contentId && target.contentType === validated.contentType)) &&
    validated.rightsStatus === 'cleared' &&
    validated.pronunciationReviewStatus === 'passed' &&
    validated.technicalReviewStatus === 'passed'
    ? validated
    : null;
}
