import type { CompanionJourney, TransformationStage } from "@/domain/companion-evolution";
import type { CinematicDefinition } from "@/domain/progression";
import type { ProgressStore } from "@/storage/progress-store";
import { claimCinematic, reduceCinematic, selectCinematicCues, type CinematicCue, type CinematicState } from "./cinematic";
import { claimEvolution, evolutionCue, pendingEvolutionCues, settleEvolution, type EvolutionCue } from "./companion-ceremony";
import {
  planCompanionTravel, reduceTravel, type TravelEvent, type TravelOptions, type TravelPlan, type TravelRequest, type TravelState,
} from "./companion-travel";
import type { NavigationState, WorldMap } from "./navigation";

export type JourneyCue = EvolutionCue | { kind: "world"; eventId: string; cue: CinematicCue };
type ActiveCinematic = Extract<CinematicState<JourneyCue>, { phase: "playing" | "summary" }>;
export type JourneyPlayback = {
  cinematic?: (scene: ActiveCinematic, signal: AbortSignal) => Promise<void>;
  travel?: (event: TravelEvent, signal: AbortSignal) => Promise<void>;
  timeoutMs?: number;
};
export type JourneySnapshot = { busy: boolean; cinematic: CinematicState<JourneyCue>; travel: TravelState };
type PlaybackOutcome = "finished" | "skipped" | "failed" | "interrupted";
type PlaybackSignal = PlaybackOutcome | "reduce_motion";
type RunOptions = {
  store: ProgressStore;
  journey: CompanionJourney;
  map: WorldMap;
  navigation: NavigationState;
  travel?: TravelRequest;
  travelOptions: TravelOptions;
  worldCinematics?: readonly CinematicDefinition[];
  playback?: JourneyPlayback;
  replay?: TransformationStage;
  makeClaimId?: () => string;
};
export type JourneyResult =
  | { status: "busy" | "cancelled" | "stayed" }
  | { status: "blocked"; reason: Extract<TravelPlan, { ok: false }>["reason"] }
  | { status: "arrived"; plan: Extract<TravelPlan, { ok: true }> };

export const idleJourney: JourneySnapshot = { busy: false, cinematic: { phase: "idle" }, travel: { phase: "idle" } };

export function createCompanionSequence() {
  let snapshot = idleJourney;
  let interruptPlayback: ((outcome: PlaybackSignal) => void) | undefined;
  let cancelled = false;
  let reducedMotion = false;
  const listeners = new Set<() => void>();
  const publish = (next: JourneySnapshot) => {
    snapshot = next;
    for (const listener of listeners) listener();
  };

  function play(
    render: ((signal: AbortSignal) => Promise<void>) | undefined, timeout: number,
  ): Promise<PlaybackSignal> {
    if (!render) return Promise.resolve("skipped");
    const scope = new AbortController();
    return new Promise((resolve) => {
      const finish = (outcome: PlaybackSignal) => {
        if (scope.signal.aborted) return;
        clearTimeout(timer);
        interruptPlayback = undefined;
        scope.abort();
        resolve(outcome);
      };
      const timer = setTimeout(() => finish("failed"), timeout);
      interruptPlayback = finish;
      void Promise.resolve().then(() => scope.signal.aborted ? undefined : render(scope.signal))
        .then(() => finish("finished"), () => finish("failed"));
    });
  }

  async function run(options: RunOptions): Promise<JourneyResult> {
    if (snapshot.busy) return { status: "busy" };
    const { store, journey, map, navigation, travel, playback, travelOptions, replay } = options;
    const timeout = Number.isFinite(playback?.timeoutMs) && Number(playback?.timeoutMs) > 0
      ? Number(playback?.timeoutMs) : 15_000;
    cancelled = false;
    reducedMotion = travelOptions.reducedMotion;
    publish({ ...idleJourney, busy: true });

    async function present(cue: JourneyCue): Promise<PlaybackOutcome> {
      const scene = reduceCinematic<JourneyCue>(snapshot.cinematic, {
        type: "start", cue, position: navigation.position, reducedMotion,
      });
      if (scene.phase !== "playing" && scene.phase !== "summary") return "failed";
      publish({ ...snapshot, cinematic: scene });
      const render = playback?.cinematic;
      let outcome = cancelled ? "interrupted" as const : await play(render && ((signal) => render(scene, signal)), timeout);
      if (outcome === "reduce_motion") {
        const summary = reduceCinematic(snapshot.cinematic, { type: "reduce_motion" });
        publish({ ...snapshot, cinematic: summary });
        outcome = cancelled ? "interrupted" : summary.phase === "summary"
          ? await play(render && ((signal) => render(summary, signal)), timeout) : "skipped";
      }
      if (outcome === "reduce_motion") outcome = "skipped";
      const returning = reduceCinematic(snapshot.cinematic, {
        type: "end", eventId: cue.eventId, outcome: outcome === "interrupted" ? "skipped" : outcome,
      });
      publish({ ...snapshot, cinematic: returning });
      publish({ ...snapshot, cinematic: reduceCinematic(returning, { type: "restored", eventId: cue.eventId }) });
      return outcome;
    }

    try {
      const initial = await store.load();
      if (cancelled) return { status: "cancelled" };
      if (replay) {
        const milestone = initial.companions[journey.id]?.milestones.find(({ stage }) => stage === replay);
        if (milestone && milestone.ceremony !== "pending" && milestone.ceremony !== "started") {
          await present(evolutionCue(journey.id, replay));
        }
        return { status: cancelled ? "cancelled" : "stayed" };
      }

      for (const cue of pendingEvolutionCues(initial, journey)) {
        if (cancelled) break;
        const claimId = (options.makeClaimId ?? (() => crypto.randomUUID()))();
        if (!await claimEvolution(store, cue, claimId)) continue;
        const outcome = cancelled ? "interrupted" : await present(cue);
        await settleEvolution(store, cue, claimId, outcome === "finished" ? "viewed" : outcome);
      }
      for (const cue of selectCinematicCues(initial, options.worldCinematics ?? [])) {
        if (cancelled) break;
        if (await claimCinematic(store, cue, new Date()) && !cancelled) {
          await present({ kind: "world", eventId: cue.eventId, cue });
        }
      }
      if (cancelled || !travel) return { status: cancelled ? "cancelled" : "stayed" };

      const planWith = async () => {
        const latest = await store.load();
        const stage = latest.companions[journey.id]?.stage ?? "intact_egg";
        return planCompanionTravel(map, navigation, latest.learning, stage, travel, { ...travelOptions, reducedMotion });
      };
      const plan = await planWith();
      if (cancelled) return { status: "cancelled" };
      if (!plan.ok) return { status: "blocked", reason: plan.reason };
      publish({ ...snapshot, travel: reduceTravel(snapshot.travel, { type: "start", event: plan.event }) });
      const render = playback?.travel;
      const outcome = plan.event.presentation === "animated" && !cancelled
        ? await play(render && ((signal) => render(plan.event, signal)), timeout) : "skipped";

      // Recheck progression after playback. A profile reset or a lock change can invalidate arrival.
      const final = cancelled ? plan : await planWith();
      const blocked = !final.ok;
      const finalState = reduceTravel(snapshot.travel, {
        type: cancelled || blocked ? "cancel" : "complete", eventId: plan.event.id,
      });
      publish({
        ...snapshot,
        travel: finalState.phase !== "idle" && outcome !== "finished"
          ? { ...finalState, event: { ...finalState.event, presentation: "static" } } : finalState,
      });
      if (cancelled) return { status: "cancelled" };
      if (!final.ok) return { status: "blocked", reason: final.reason };
      return {
        status: "arrived",
        plan: { ...final, event: outcome === "finished" ? plan.event : { ...plan.event, presentation: "static" } },
      };
    } finally {
      publish({ ...snapshot, busy: false, cinematic: { phase: "idle" } });
    }
  }

  return {
    getSnapshot: () => snapshot,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    run,
    skip: () => interruptPlayback?.("skipped"),
    reduceMotion: () => {
      if (reducedMotion) return;
      reducedMotion = true;
      interruptPlayback?.("reduce_motion");
    },
    cancel: () => {
      cancelled = true;
      interruptPlayback?.("interrupted");
    },
  };
}
