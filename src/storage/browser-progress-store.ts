import { ProgressStateSchema, createInitialProgress, type ProgressState } from "./progress-state";
import { recoverProgress } from "./migration";
import type { ProgressStore } from "./progress-store";
import { companionJourneys } from "@/content/companion-journeys";
import { reconcileEvolution, type CompanionJourney } from "@/domain/companion-evolution";

export const PROGRESS_STORAGE_KEY = "pod.progress.v1";

export class BrowserProgressStore implements ProgressStore {
  constructor(
    private readonly storage: Pick<Storage, "getItem" | "setItem" | "removeItem">,
    private readonly journeys: readonly CompanionJourney[] = companionJourneys,
  ) {}

  private async withLock<T>(operation: () => T): Promise<T> {
    const locks = globalThis.navigator?.locks;
    return locks ? locks.request(PROGRESS_STORAGE_KEY, operation) : operation();
  }

  private write(state: ProgressState): void {
    const validated = ProgressStateSchema.parse(state);
    this.storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(validated));
  }

  load(): Promise<ProgressState> {
    return this.withLock(() => {
      const result = recoverProgress(this.storage.getItem(PROGRESS_STORAGE_KEY), undefined, this.journeys);
      if (result.status !== "current") this.write(result.state);
      return result.state;
    });
  }

  save(state: ProgressState): Promise<void> {
    return this.withLock(() => this.write(state));
  }

  update(reducer: (state: ProgressState) => ProgressState): Promise<ProgressState> {
    return this.withLock(() => {
      const current = recoverProgress(this.storage.getItem(PROGRESS_STORAGE_KEY), undefined, this.journeys);
      const next = reducer(current.state);
      if (next === current.state && current.status === "current") return next;
      const validated = ProgressStateSchema.parse(next);
      this.storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(validated));
      return validated;
    });
  }

  reset(): Promise<ProgressState> {
    return this.withLock(() => {
      const state = createInitialProgress();
      state.companions = reconcileEvolution({}, this.journeys, [], "historical");
      this.write(state);
      return state;
    });
  }
}
