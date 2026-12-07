"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createCompanionSequence, idleJourney } from "@/world/companion-sequence";
import { useReducedMotion } from "./hooks";

const getServerSnapshot = () => idleJourney;
type RunOptions = Parameters<ReturnType<typeof createCompanionSequence>["run"]>[0];

export function useCompanionSequence() {
  const [runner] = useState(createCompanionSequence);
  const state = useSyncExternalStore(runner.subscribe, runner.getSnapshot, getServerSnapshot);
  const reducedMotion = useReducedMotion();
  useEffect(() => runner.cancel, [runner]);
  useEffect(() => { if (reducedMotion) runner.reduceMotion(); }, [runner, reducedMotion]);
  function run(options: Omit<RunOptions, "travelOptions"> & { travelOptions: Omit<RunOptions["travelOptions"], "reducedMotion"> }) {
    return runner.run({ ...options, travelOptions: { ...options.travelOptions, reducedMotion } });
  }
  return { state, run, skip: runner.skip, cancel: runner.cancel };
}
