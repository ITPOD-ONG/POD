export type MovementTarget = Readonly<{ x: number; y: number }>;
type LocationBase = {
  id: string;
  regionId: string;
  target: MovementTarget;
  requiresLessonId?: string;
};

export type WorldLocation = LocationBase & (
  | { kind: "checkpoint"; lessonId: string }
  | { kind: "building"; interactionId: string }
  | { kind: "discovery" }
  | { kind: "bridge"; minBridgeUnits: number; destinationId: string }
  | { kind: "transition"; destinationId: string }
  | { kind: "entrance" }
);

export type WorldMap = {
  regionIds: readonly string[];
  locations: readonly WorldLocation[];
};
export type NavigationAccess = {
  unlockedRegionIds: readonly string[];
  completedLessonIds: readonly string[];
  bridgeUnits: number;
};
export type WorldPosition = { regionId: string; locationId: string; target: MovementTarget };
export type NavigationState = { position: WorldPosition; discoveredIds: readonly string[] };
export type NavigationIntent =
  | { type: "move"; position: WorldPosition }
  | { type: "lesson"; lessonId: string }
  | { type: "building"; interactionId: string }
  | { type: "discovery"; eventId: string; locationId: string }
  | { type: "transition"; fromRegionId: string; position: WorldPosition; via: "bridge" | "transition" };
export type BlockReason = "unknown_location" | "different_region" | "region_locked"
  | "lesson_required" | "bridge_incomplete" | "invalid_destination";

function destinationFor(map: WorldMap, location: WorldLocation) {
  if (location.kind !== "bridge" && location.kind !== "transition") return undefined;
  return map.locations.find((entry) => entry.id === location.destinationId && entry.kind === "entrance");
}

export function locationRestriction(
  map: WorldMap, location: WorldLocation, access: NavigationAccess,
): BlockReason | null {
  if (!map.regionIds.includes(location.regionId)) return "unknown_location";
  if (!access.unlockedRegionIds.includes(location.regionId)) return "region_locked";
  if (location.requiresLessonId && !access.completedLessonIds.includes(location.requiresLessonId)) return "lesson_required";
  if (location.kind === "bridge" && access.bridgeUnits < location.minBridgeUnits) return "bridge_incomplete";
  if (location.kind === "bridge" || location.kind === "transition") {
    const destination = destinationFor(map, location);
    if (!destination || destination.regionId === location.regionId || !map.regionIds.includes(destination.regionId)) {
      return "invalid_destination";
    }
    return locationRestriction(map, destination, access);
  }
  return null;
}

function positionAt(location: WorldLocation): WorldPosition {
  return { regionId: location.regionId, locationId: location.id, target: location.target };
}

export function restoreWorldPosition(
  map: WorldMap, access: NavigationAccess, position: WorldPosition,
): WorldPosition | null {
  const location = map.locations.find((entry) => entry.id === position.locationId && entry.regionId === position.regionId);
  if (!location || location.kind === "bridge" || location.kind === "transition"
    || locationRestriction(map, location, access)) return null;
  return positionAt(location);
}

export function enterWorld(map: WorldMap, entranceId: string, access: NavigationAccess): NavigationState | null {
  const entrance = map.locations.find((location) => location.id === entranceId && location.kind === "entrance");
  if (!entrance || locationRestriction(map, entrance, access)) return null;
  return { position: positionAt(entrance), discoveredIds: [] };
}

export type NavigationResult =
  | { ok: false; reason: BlockReason }
  | { ok: true; state: NavigationState; intents: NavigationIntent[] };

export function navigateWorld(
  map: WorldMap, state: NavigationState, access: NavigationAccess, locationId: string,
): NavigationResult {
  const location = map.locations.find((item) => item.id === locationId);
  if (!location) return { ok: false, reason: "unknown_location" };
  if (location.regionId !== state.position.regionId) return { ok: false, reason: "different_region" };
  const reason = locationRestriction(map, location, access);
  if (reason) return { ok: false, reason };

  const destination = destinationFor(map, location);
  if (destination && (location.kind === "bridge" || location.kind === "transition")) {
    const position = positionAt(destination);
    return {
      ok: true,
      state: { ...state, position },
      intents: [{ type: "transition", via: location.kind, fromRegionId: state.position.regionId, position }],
    };
  }

  const position = positionAt(location);
  const intents: NavigationIntent[] = [{ type: "move", position }];
  let discoveredIds = state.discoveredIds;
  if (location.kind === "checkpoint") intents.push({ type: "lesson", lessonId: location.lessonId });
  if (location.kind === "building") intents.push({ type: "building", interactionId: location.interactionId });
  if (location.kind === "discovery" && !discoveredIds.includes(location.id)) {
    discoveredIds = [...discoveredIds, location.id];
    intents.push({ type: "discovery", eventId: `discovery:${location.regionId}:${location.id}`, locationId });
  }
  return { ok: true, state: { position, discoveredIds }, intents };
}
