import type { ProgressStorage } from '../progress-store.service';

/** Spec-only in-memory localStorage. */
export class MemoryStorage implements ProgressStorage {
  readonly #values = new Map<string, string>();
  getItem(key: string) {
    return this.#values.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.#values.set(key, value);
  }
  removeItem(key: string) {
    this.#values.delete(key);
  }
}
