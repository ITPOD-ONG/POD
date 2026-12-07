import { describe, expect, it } from "vitest";
import { createInitialProgress } from "@/storage/progress-state";
import { simulateEnvironment, type EnvironmentInput } from "./environment";

const regionId = "ro_zero_village";
const noon: EnvironmentInput = {
  localMinute: 12 * 60,
  season: "summer",
  regionId,
  weather: { kind: "clear", temperatureCelsius: 21 },
  progression: { unlockedRegionIds: [regionId], completedLessonIds: [] },
  residents: [
    { id: "seller", role: "vendor", regionId },
    { id: "gardener", role: "gardener", regionId },
    { id: "guide", role: "guide", regionId, requiresCompletedLessonId: "greeting" },
    { id: "keeper", role: "keeper", regionId },
    { id: "other_seller", role: "vendor", regionId: "ro_zero_town" },
  ],
};

describe("living world", () => {
  it("applies exclusive shift boundaries and filters regions and progression gates", () => {
    expect(simulateEnvironment({ ...noon, localMinute: 479 }).activeNpcs.map((npc) => npc.id)).toEqual(["gardener"]);
    expect(simulateEnvironment({ ...noon, localMinute: 480 }).activeNpcs.map((npc) => npc.id)).toEqual(["seller", "gardener"]);
    expect(simulateEnvironment({ ...noon, localMinute: 1080 }).activeNpcs.map((npc) => npc.id)).toEqual(["keeper"]);
    const ready = { ...noon.progression, completedLessonIds: ["greeting"] };
    expect(simulateEnvironment({ ...noon, progression: ready }).activeNpcs.map((npc) => npc.id)).toContain("guide");
    const locked = { ...ready, unlockedRegionIds: [] };
    expect(simulateEnvironment({ ...noon, progression: locked }).activeNpcs).toEqual([]);
  });

  it("moves gardening indoors in winter and gives outdoor vendors warm layers", () => {
    const winter = simulateEnvironment({ ...noon, season: "winter" });
    expect(winter.activeNpcs).toMatchObject([
      { id: "seller", clothing: "warm_layers", activity: { id: "market_stall", setting: "outdoors" } },
      { id: "gardener", clothing: "workwear", activity: { id: "prepare_seeds", setting: "indoors" } },
    ]);
    expect(winter.ambientProfile).toBe("day_winter");
  });

  it.each([
    [{ kind: "rain", temperatureCelsius: 19 }, "rain"],
    [{ kind: "snow", temperatureCelsius: 0 }, "snow"],
    [{ kind: "clear", temperatureCelsius: 38 }, "shelter"],
    [{ kind: "clear", temperatureCelsius: 21, unsafeOutdoors: true }, "shelter"],
  ] as const)("shelters all scheduled outdoor routines in %j", (weather, profile) => {
    const snapshot = simulateEnvironment({ ...noon, weather });
    expect(snapshot.activeNpcs.map((npc) => npc.activity.setting)).toEqual(["indoors", "indoors"]);
    expect(snapshot.animations.outdoorActivities).toBe(false);
    expect(snapshot.ambientProfile).toBe(profile);
  });

  it("retains a night keeper indoors, dims the scene, and switches the ambience", () => {
    const night = simulateEnvironment({ ...noon, localMinute: 22 * 60 });
    expect(night.activeNpcs).toMatchObject([{ id: "keeper", activity: { setting: "indoors" } }]);
    expect(night.lighting).toMatchObject({ palette: "moonlight", lamps: true });
    expect(night.lighting.brightness).toBeLessThan(simulateEnvironment(noon).lighting.brightness);
    expect(night.ambientProfile).toBe("night");
  });

  it("is deterministic and leaves the full progress record untouched", () => {
    const progress = createInitialProgress(new Date("2026-12-07T08:00:00Z"));
    const original = structuredClone(progress);
    Object.freeze(progress.learning);
    Object.freeze(progress.learning.unlockedRegionIds);
    const input = { ...noon, progression: progress.learning };
    expect(simulateEnvironment(input)).toEqual(simulateEnvironment(input));
    expect(simulateEnvironment({ ...input, localMinute: 0, season: "winter" })).not.toEqual(simulateEnvironment(input));
    expect(progress).toEqual(original);
  });
});
