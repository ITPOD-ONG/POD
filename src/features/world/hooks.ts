"use client";

import { useEffect, useReducer, useRef, useState, useSyncExternalStore } from "react";
import { defaultAudioSettings, type AudioEngine } from "@/media/audio-engine";
import type { ProgressStore } from "@/storage/progress-store";
import { claimCinematic, reduceCinematic, type CinematicCue, type CinematicOutcome, type CinematicState } from "@/world/cinematic";
import {
  navigateWorld, restoreWorldPosition, type NavigationAccess, type NavigationResult, type NavigationState,
  type WorldMap, type WorldPosition,
} from "@/world/navigation";
import type { AudioSettingsProps } from "./contracts";

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";
const getReducedMotion = () => window.matchMedia(reducedMotionQuery).matches;
const getServerReducedMotion = () => true;
function subscribeReducedMotion(listener: () => void) {
  const media = window.matchMedia(reducedMotionQuery);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribeReducedMotion, getReducedMotion, getServerReducedMotion);
}

export function useWorldNavigation(map: WorldMap, access: NavigationAccess, initial: NavigationState) {
  const current = useRef(initial);
  const [navigation, setNavigation] = useState(initial);

  function select(locationId: string): NavigationResult {
    const result = navigateWorld(map, current.current, access, locationId);
    if (result.ok) {
      current.current = result.state;
      setNavigation(result.state);
    }
    return result;
  }
  function restore(position: WorldPosition): boolean {
    const restored = restoreWorldPosition(map, access, position);
    if (!restored) return false;
    const next = { ...current.current, position: restored };
    current.current = next;
    setNavigation(next);
    return true;
  }
  return { navigation, select, restore };
}

const initialCinematic: CinematicState = { phase: "idle" };

export function useCinematic(store: ProgressStore) {
  const [state, dispatch] = useReducer(reduceCinematic, initialCinematic);
  const busy = useRef(false);
  useEffect(() => subscribeReducedMotion(() => {
    if (getReducedMotion()) dispatch({ type: "reduce_motion" });
  }), []);

  async function start(cue: CinematicCue, position: WorldPosition): Promise<boolean> {
    if (busy.current) return false;
    busy.current = true;
    const returnTo = { ...position, target: { ...position.target } };
    let claimed = false;
    try {
      claimed = await claimCinematic(store, cue, new Date());
      if (claimed) dispatch({ type: "start", cue, position: returnTo, reducedMotion: getReducedMotion() });
      return claimed;
    } finally {
      if (!claimed) busy.current = false;
    }
  }

  function end(eventId: string, outcome: CinematicOutcome) {
    dispatch({ type: "end", eventId, outcome });
  }

  function restored(eventId: string) {
    if (state.phase !== "returning" || state.cue.eventId !== eventId) return;
    busy.current = false;
    dispatch({ type: "restored", eventId });
  }
  return { state, start, end, restored };
}

const noopSubscribe = () => () => {};
const getDefaultAudioSettings = () => defaultAudioSettings;

export function useAudioSettings(engine: AudioEngine | null): AudioSettingsProps {
  const settings = useSyncExternalStore(
    engine?.subscribe ?? noopSubscribe,
    engine?.getSettings ?? getDefaultAudioSettings,
    getDefaultAudioSettings,
  );
  return {
    settings,
    onActivate: () => engine?.activate() ?? Promise.resolve(false),
    onMute: (muted) => engine?.setMuted(muted),
    onVolume: (channel, volume) => engine?.setVolume(channel, volume),
  };
}
