import { describe, expect, it } from "vitest";
import { BrowserProgressStore, PROGRESS_STORAGE_KEY } from "./browser-progress-store";
import { createInitialProgress } from "./progress-state";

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
    expect(state.schemaVersion).toBe(2);
    expect(JSON.parse(storage.getItem(PROGRESS_STORAGE_KEY) ?? "").schemaVersion).toBe(2);
  });

  it("migrates version one with all earned progress, profile and presentation intact", async () => {
    const storage = new MemoryStorage();
    const current = createInitialProgress();
    const legacy = {
      schemaVersion: 1, profile: { ...current.profile, avatar: { ...current.profile.avatar, outfit: "yellow" } },
      learning: {
        ...current.learning, xp: 100, bridgeUnits: 1, completedLessonIds: ["first"],
        unlockedRegionIds: ["ro_zero_village", "ro_zero_town"], achievementIds: ["first_lesson"],
      },
      presentation: { ...current.presentation, seenCinematicIds: ["first_scene"] },
      updatedAt: current.updatedAt,
    };
    storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(legacy));
    const store = new BrowserProgressStore(storage);
    const migrated = await store.load();
    expect(migrated).toEqual({ ...legacy, schemaVersion: 2, educational: { attempts: [], vocabulary: {}, completions: [] } });
    expect(await store.load()).toEqual(migrated);
  });

  it("recovers a corrupt education record without losing prior XP and clears learning on reset", async () => {
    const storage = new MemoryStorage();
    const state = createInitialProgress();
    storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify({ ...state, learning: { ...state.learning, xp: 72 }, educational: "invalid" }));
    const store = new BrowserProgressStore(storage);
    expect((await store.load()).learning.xp).toBe(72);
    await store.update((progress) => ({
      ...progress,
      educational: { ...progress.educational, completions: [{ lessonId: "test", at: state.updatedAt }] },
    }));
    expect((await store.reset()).educational).toEqual(state.educational);
    expect((await store.load()).learning.xp).toBe(0);
  });

  it("migrates the supported legacy schema and resets", async () => {
    const storage = new MemoryStorage();
    storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify({ schemaVersion: 0, xp: 25, completedLessonIds: ["old"] }));
    const store = new BrowserProgressStore(storage);
    expect((await store.load()).learning.xp).toBe(25);
    expect((await store.reset()).learning.xp).toBe(0);
  });
});
