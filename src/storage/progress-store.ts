import type { ProgressState } from "./progress-state";

export interface ProgressStore {
  load(): Promise<ProgressState>;
  save(state: ProgressState): Promise<void>;
  update(reducer: (state: ProgressState) => ProgressState): Promise<ProgressState>;
  reset(): Promise<ProgressState>;
}
