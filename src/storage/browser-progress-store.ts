import { ProgressStateSchema, createInitialProgress, type ProgressState } from "./progress-state";
import { recoverProgress } from "./migration";
import type { ProgressStore } from "./progress-store";

export const PROGRESS_STORAGE_KEY = "pod.progress.v1";

export class BrowserProgressStore implements ProgressStore {
  constructor(private readonly storage: Pick<Storage, "getItem" | "setItem" | "removeItem">) {}

  async load(): Promise<ProgressState> {
    const result = recoverProgress(this.storage.getItem(PROGRESS_STORAGE_KEY));
    if (result.status !== "current") await this.save(result.state);
    return result.state;
  }

  async save(state: ProgressState): Promise<void> {
    const validated = ProgressStateSchema.parse(state);
    this.storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(validated));
  }

  async update(reducer: (state: ProgressState) => ProgressState): Promise<ProgressState> {
    const current = await this.load();
    const next = ProgressStateSchema.parse(reducer(current));
    await this.save(next);
    return next;
  }

  async reset(): Promise<ProgressState> {
    this.storage.removeItem(PROGRESS_STORAGE_KEY);
    const state = createInitialProgress();
    await this.save(state);
    return state;
  }
}
