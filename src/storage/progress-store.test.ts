import { describe, expect, it } from "vitest";
import { BrowserProgressStore, PROGRESS_STORAGE_KEY } from "./browser-progress-store";

class MemoryStorage implements Pick<Storage, "getItem" | "setItem" | "removeItem"> {
  private values = new Map<string, string>();
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, value); }
  removeItem(key: string) { this.values.delete(key); }
}

describe("BrowserProgressStore", () => {
  it("recovers corrupted state and persists a valid replacement", async () => {
    const storage = new MemoryStorage();
    storage.setItem(PROGRESS_STORAGE_KEY, "{broken");
    const state = await new BrowserProgressStore(storage).load();
    expect(state.schemaVersion).toBe(1);
    expect(JSON.parse(storage.getItem(PROGRESS_STORAGE_KEY) ?? "").schemaVersion).toBe(1);
  });

  it("migrates the supported legacy schema and resets", async () => {
    const storage = new MemoryStorage();
    storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify({ schemaVersion: 0, xp: 25, completedLessonIds: ["old"] }));
    const store = new BrowserProgressStore(storage);
    expect((await store.load()).learning.xp).toBe(25);
    expect((await store.reset()).learning.xp).toBe(0);
  });
});
