import { describe, expect, it } from "vitest";
import { resolvePodiOutfit } from "./podi";

describe("Podi outfit resolution", () => {
  it("uses deterministic activity, profession, learning-context and fallback precedence", () => {
    expect(resolvePodiOutfit({ ageGroup: "adult", worldId: "job", professionId: "medical", activityId: "camp" }).outfitId).toBe("camp");
    expect(resolvePodiOutfit({ ageGroup: "adult", worldId: "job", professionId: "medical" }).outfitId).toBe("medical");
    expect(resolvePodiOutfit({ ageGroup: "child", worldId: "ro_zero" }).outfitId).toBe("student");
    expect(resolvePodiOutfit({ ageGroup: "adult", worldId: "ro_zero" }).outfitId).toBe("default");
  });
});
