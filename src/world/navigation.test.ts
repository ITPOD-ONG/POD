import { describe, expect, it } from "vitest";
import { enterWorld, navigateWorld, restoreWorldPosition, type NavigationAccess, type WorldMap } from "./navigation";

const target = { x: 0.25, y: 0.5 };
const map: WorldMap = {
  regionIds: ["village", "town"],
  locations: [
    { id: "village_entry", regionId: "village", kind: "entrance", target },
    { id: "town_entry", regionId: "town", kind: "entrance", target },
    { id: "market", regionId: "village", kind: "building", interactionId: "market_scene", target },
    { id: "greeting", regionId: "village", kind: "checkpoint", lessonId: "greeting_lesson", target },
    { id: "hidden", regionId: "village", kind: "discovery", requiresLessonId: "greeting_lesson", target },
    { id: "bridge", regionId: "village", kind: "bridge", minBridgeUnits: 1, destinationId: "town_entry", target },
    { id: "return", regionId: "town", kind: "transition", destinationId: "village_entry", target },
    { id: "broken", regionId: "village", kind: "transition", destinationId: "market", target },
  ],
};
const locked: NavigationAccess = { unlockedRegionIds: ["village"], bridgeUnits: 0, completedLessonIds: [] };
const ready: NavigationAccess = {
  unlockedRegionIds: ["village", "town"], bridgeUnits: 1, completedLessonIds: ["greeting_lesson"],
};

function initial() {
  const state = enterWorld(map, "village_entry", locked);
  if (!state) throw new Error("Missing test entrance");
  return state;
}

describe("world navigation", () => {
  it("emits reusable movement, checkpoint and building intents", () => {
    expect(navigateWorld(map, initial(), locked, "greeting")).toMatchObject({
      ok: true, intents: [{ type: "move", position: { target } }, { type: "lesson", lessonId: "greeting_lesson" }],
    });
    expect(navigateWorld(map, initial(), locked, "market")).toMatchObject({
      ok: true, intents: [{ type: "move" }, { type: "building", interactionId: "market_scene" }],
    });
  });

  it("blocks locked regions, bridge shortcuts and malformed destinations", () => {
    expect(enterWorld(map, "town_entry", locked)).toBeNull();
    expect(navigateWorld(map, initial(), ready, "town_entry")).toEqual({ ok: false, reason: "different_region" });
    expect(navigateWorld(map, initial(), locked, "bridge")).toEqual({ ok: false, reason: "bridge_incomplete" });
    expect(navigateWorld(map, initial(), { ...locked, bridgeUnits: 1 }, "bridge"))
      .toEqual({ ok: false, reason: "region_locked" });
    expect(navigateWorld(map, initial(), ready, "broken")).toEqual({ ok: false, reason: "invalid_destination" });
    const crossed = navigateWorld(map, initial(), ready, "bridge");
    expect(crossed).toMatchObject({
      ok: true, intents: [{ type: "transition", via: "bridge", position: { regionId: "town", locationId: "town_entry" } }],
    });
    if (!crossed.ok) throw new Error("Bridge did not open");
    expect(navigateWorld(map, crossed.state, ready, "return")).toMatchObject({
      ok: true, state: { position: { regionId: "village", locationId: "village_entry" } },
    });
  });

  it("requires lesson access and emits a stable discovery event once per session", () => {
    expect(navigateWorld(map, initial(), locked, "hidden")).toEqual({ ok: false, reason: "lesson_required" });
    const discovery = navigateWorld(map, initial(), ready, "hidden");
    if (!discovery.ok) throw new Error("Discovery was unavailable");
    expect(discovery.intents).toContainEqual({ type: "discovery", eventId: "discovery:village:hidden", locationId: "hidden" });
    const repeat = navigateWorld(map, discovery.state, ready, "hidden");
    expect(repeat).toMatchObject({ ok: true, intents: [{ type: "move" }] });
  });

  it("restores a permitted anchor at its canonical target without triggering another interaction", () => {
    const anchor = { regionId: "village", locationId: "hidden", target: { x: 9, y: 9 } };
    expect(restoreWorldPosition(map, locked, anchor)).toBeNull();
    expect(restoreWorldPosition(map, ready, anchor)).toEqual({ ...anchor, target });
  });
});
