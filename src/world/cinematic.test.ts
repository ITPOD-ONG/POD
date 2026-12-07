import { beforeEach, describe, expect, it } from "vitest";
import { BrowserProgressStore } from "@/storage/browser-progress-store";
import { createInitialProgress } from "@/storage/progress-state";
import { claimCinematic, reduceCinematic, selectCinematicCues, type CinematicState } from "./cinematic";

const now = new Date("2026-12-07T08:00:00Z");
const definition = { id: "bridge_scene", requiredAchievementId: "bridge_builder" };
const position = { regionId: "village", locationId: "bridge", target: { x: 0.25, y: 0.5 } };
const idle: CinematicState = { phase: "idle" };
const milestone = { type: "achievement_unlocked", achievementId: "bridge_builder" } as const;

function progressWithMilestone() {
  const progress = createInitialProgress(now);
  return {
    ...progress,
    learning: { ...progress.learning, achievementIds: ["bridge_builder"], xp: 125, cosmeticIds: ["bridge_pin"] },
  };
}

function testCue() {
  const [cue] = selectCinematicCues(progressWithMilestone(), [definition]);
  if (!cue) throw new Error("Missing cinematic fixture");
  return cue;
}

beforeEach(() => localStorage.clear());

describe("cinematics", () => {
  it("requires an earned milestone and matches incoming achievement events", () => {
    expect(selectCinematicCues(createInitialProgress(now), [definition], [milestone])).toEqual([]);
    expect(selectCinematicCues(progressWithMilestone(), [definition], [])).toEqual([]);
    expect(selectCinematicCues(progressWithMilestone(), [definition, definition], [milestone, milestone]))
      .toEqual([testCue()]);
  });

  it("persists exactly one claim across competing store instances and preserves all learning grants", async () => {
    const store = new BrowserProgressStore(localStorage);
    const second = new BrowserProgressStore(localStorage);
    const initial = progressWithMilestone();
    await store.save(initial);
    expect(await Promise.all([claimCinematic(store, testCue(), now), claimCinematic(second, testCue(), now)]))
      .toEqual([true, false]);
    const restored = await second.load();
    expect(restored.learning).toEqual(initial.learning);
    expect(restored.presentation.seenCinematicIds).toEqual(["bridge_scene"]);
    expect(selectCinematicCues(restored, [definition])).toEqual([]);
  });

  it.each(["finished", "skipped", "failed"] as const)("returns to the captured world position when %s", (outcome) => {
    const cue = testCue();
    const playing = reduceCinematic(idle, { type: "start", cue, position, reducedMotion: false });
    expect(playing).toMatchObject({ phase: "playing", returnTo: position });
    expect(reduceCinematic(playing, { type: "end", eventId: "stale", outcome })).toBe(playing);
    const returning = reduceCinematic(playing, { type: "end", eventId: cue.eventId, outcome });
    expect(returning).toMatchObject({ phase: "returning", returnTo: position, outcome });
    expect(reduceCinematic(returning, { type: "end", eventId: cue.eventId, outcome })).toBe(returning);
    expect(reduceCinematic(returning, { type: "restored", eventId: cue.eventId })).toEqual(idle);
  });

  it("goes directly to the summary for reduced motion and can switch mid-scene", () => {
    const cue = testCue();
    const start = { type: "start", cue, position, reducedMotion: false } as const;
    const summary = reduceCinematic(idle, { ...start, reducedMotion: true });
    expect(summary).toMatchObject({ phase: "summary" });
    expect(reduceCinematic(reduceCinematic(idle, start), { type: "reduce_motion" })).toEqual(summary);
    expect(reduceCinematic(summary, { type: "end", eventId: cue.eventId, outcome: "skipped" }))
      .toMatchObject({ phase: "returning", returnTo: position });
  });
});
