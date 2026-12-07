import { describe, expect, it } from "vitest";
import { resolvePlayableAudio } from "./audio";
import type { AudioMetadata } from "@/domain/model";

const base: AudioMetadata = {
  audioAssetId: "audio_one", contentType: "vocabulary", contentId: "word_one", locale: "ro",
  deliveryFilename: "audio_one.m4a", rightsStatus: "pending",
  pronunciationReviewStatus: "pending", technicalReviewStatus: "pending",
};

describe("audio metadata", () => {
  it("exposes only rights-cleared, reviewed human recordings", () => {
    expect(resolvePlayableAudio("audio_one", [base])).toBeNull();
    const cleared = { ...base, rightsStatus: "cleared", pronunciationReviewStatus: "passed", technicalReviewStatus: "passed" } satisfies AudioMetadata;
    expect(resolvePlayableAudio("audio_one", [cleared])).toEqual(cleared);
  });
});
