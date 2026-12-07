import { describe, expect, it } from "vitest";
import { createInitialProgress } from "@/storage/progress-state";
import { enterWorld, type WorldMap } from "@/world/navigation";
import { selectWorldScene } from "./contracts";

describe("world scene integration", () => {
  it("uses existing profile, region unlocks and Podi context while weather only changes presentation", () => {
    const regionId = "ro_zero_village";
    const progress = createInitialProgress();
    const target = { x: 0.5, y: 0.5 };
    const map: WorldMap = {
      regionIds: [regionId, "ro_zero_town"],
      locations: [
        { id: "entrance", regionId, kind: "entrance", target },
        { id: "town_entrance", regionId: "ro_zero_town", kind: "entrance", target },
        { id: "bridge", regionId, kind: "bridge", minBridgeUnits: 1, destinationId: "town_entrance", target },
      ],
    };
    const navigation = enterWorld(map, "entrance", progress.learning);
    if (!navigation) throw new Error("Missing test entrance");
    const input = {
      localMinute: 600, season: "summer", weather: { kind: "clear", temperatureCelsius: 21 },
      residents: [{ id: "vendor", role: "vendor", regionId }],
    } as const;
    const clear = selectWorldScene(progress, map, navigation.position, input, { professionId: "medical" });
    const rain = selectWorldScene(progress, map, navigation.position, {
      ...input, weather: { kind: "rain", temperatureCelsius: 12 },
    }, { professionId: "medical" });
    expect(clear).toMatchObject({
      avatar: progress.profile.avatar,
      podi: { outfitId: "medical" },
      locations: [{ restriction: null }, { restriction: "bridge_incomplete" }],
      environment: { activeNpcs: [{ activity: { setting: "outdoors" } }] },
    });
    expect(rain.environment.activeNpcs).toMatchObject([{ activity: { setting: "indoors" } }]);
    expect(rain.locations).toEqual(clear.locations);
    expect(rain.achievementIds).toEqual(clear.achievementIds);
    expect(progress.learning.xp).toBe(0);
  });
});
