import type { EvolutionStage } from "@/domain/companion-evolution";
import {
  navigateWorld, restoreWorldPosition, type BlockReason, type NavigationAccess, type NavigationIntent,
  type NavigationState, type WorldMap, type WorldPosition,
} from "./navigation";

export const travelModes = [
  "carry_egg", "cradle_egg", "carry_hatching_dragon", "assisted_walk", "companion_walk",
  "companion_run", "wing_practice", "mounted_travel", "mounted_flight",
] as const;
export type TravelMode = (typeof travelModes)[number];
const modeByStage: Record<EvolutionStage, TravelMode> = {
  intact_egg: "carry_egg", cracked_egg: "cradle_egg", head_emerging: "carry_hatching_dragon",
  legs_emerging: "assisted_walk", baby_dragon: "companion_walk", juvenile_dragon: "companion_run",
  small_wings: "wing_practice", rideable_dragon: "mounted_travel", flight_dragon: "mounted_flight",
};

export type TravelRequest = {
  eventId: string;
  destinationCheckpointId: string;
  // Existing bridge or transition location IDs, in order. Separate from visual geometry.
  via?: readonly string[];
  routeGeometryId?: string;
};
export type TravelPresentation = "animated" | "static";
export type TravelEvent = {
  id: string;
  origin: WorldPosition;
  destination: WorldPosition;
  stage: EvolutionStage;
  mode: TravelMode;
  direction: "forward" | "backward";
  animationId: string;
  routeGeometryId?: string;
  presentation: TravelPresentation;
};
export type TravelState =
  | { phase: "idle" }
  | { phase: "travelling" | "completed" | "cancelled"; event: TravelEvent };
export type TravelAction =
  | { type: "start"; event: TravelEvent }
  | { type: "complete" | "cancel"; eventId: string };

export function reduceTravel(state: TravelState, action: TravelAction): TravelState {
  if (action.type === "start") {
    return state.phase === "travelling" || (state.phase !== "idle" && state.event.id === action.event.id)
      ? state : { phase: "travelling", event: action.event };
  }
  if (state.phase !== "travelling" || state.event.id !== action.eventId) return state;
  return { ...state, phase: action.type === "complete" ? "completed" : "cancelled" };
}

export type TravelOptions = {
  checkpointOrder: readonly string[];
  reducedMotion: boolean;
  outdoorsAllowed: boolean;
  animations?: Partial<Record<TravelMode, string>>;
};
type TravelReason = BlockReason | "invalid_checkpoint_route";
export type TravelPlan = { ok: false; reason: TravelReason } |
  { ok: true; event: TravelEvent; arrival: NavigationState; intents: NavigationIntent[] };

export function planCompanionTravel(
  map: WorldMap, navigation: NavigationState, access: NavigationAccess, stage: EvolutionStage,
  request: TravelRequest, options: TravelOptions,
): TravelPlan {
  const { checkpointOrder } = options;
  const originId = navigation.position.locationId;
  const targetId = request.destinationCheckpointId;
  const originIndex = checkpointOrder.indexOf(originId);
  const destinationIndex = checkpointOrder.indexOf(targetId);
  if (originIndex < 0 || destinationIndex < 0 || originIndex === destinationIndex ||
    ![originId, targetId].every((id) => map.locations.some((location) => location.id === id && location.kind === "checkpoint"))) {
    return { ok: false, reason: "invalid_checkpoint_route" };
  }
  const origin = restoreWorldPosition(map, access, navigation.position);
  if (!origin) return { ok: false, reason: "invalid_checkpoint_route" };
  let state = { ...navigation, position: origin };
  const intents: NavigationIntent[] = [];
  for (const crossing of request.via ?? []) {
    if (!map.locations.some(({ id, kind }) => id === crossing && (kind === "bridge" || kind === "transition"))) {
      return { ok: false, reason: "invalid_checkpoint_route" };
    }
    const result = navigateWorld(map, state, access, crossing);
    if (!result.ok) return result;
    state = result.state;
    intents.push(...result.intents);
  }
  const result = navigateWorld(map, state, access, targetId);
  if (!result.ok) return result;
  const mode = modeByStage[stage];
  return {
    ok: true,
    arrival: result.state,
    intents: [...intents, ...result.intents],
    event: {
      id: request.eventId, origin, destination: result.state.position, stage, mode,
      direction: destinationIndex > originIndex ? "forward" : "backward",
      animationId: options.animations?.[mode] ?? `podi.travel.${mode}`,
      ...(request.routeGeometryId ? { routeGeometryId: request.routeGeometryId } : {}),
      presentation: options.reducedMotion || !options.outdoorsAllowed ? "static" : "animated",
    },
  };
}
