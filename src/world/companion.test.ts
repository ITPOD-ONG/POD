import { beforeEach, describe, expect, it, vi } from "vitest";
import { bindRoZeroCompanionJourney, roZeroCompanionJourney } from "@/content/companion-journeys";
import { learningWorlds } from "@/content/worlds";
import { earnedStages, evolutionStages, initialCompanion, reconcileEvolution, selectEvolution } from "@/domain/companion-evolution";
import { completeEducationalLesson, recordExerciseAttempt } from "@/domain/educational-progress";
import { LessonSchema } from "@/domain/model";
import { selectCompanionBehaviour, selectCompanionScene } from "@/features/world/companion";
import { BrowserProgressStore } from "@/storage/browser-progress-store";
import { createInitialProgress } from "@/storage/progress-state";
import { claimEvolution, evolutionCue, pendingEvolutionCues, settleEvolution } from "./companion-ceremony";
import { createCompanionSequence, idleJourney } from "./companion-sequence";
import { planCompanionTravel, reduceTravel, travelModes } from "./companion-travel";
import type { NavigationState, WorldMap } from "./navigation";

const now = new Date("2026-12-07T08:00:00Z");
const clock = () => now;
const journey = bindRoZeroCompanionJourney({
  l1: "lesson_1", l2: "lesson_2", l3: "lesson_3", l4: "lesson_4", l5: "lesson_5", l6: "lesson_6",
  p1: "lesson_test", l7: "lesson_7", l8: "lesson_8",
});
const lessonIds = journey.checkpoints.flatMap(({ completedLessonId }) => completedLessonId ? [completedLessonId] : []);
const target = { x: 0, y: 0 };
const map: WorldMap = {
  regionIds: ["river", "town"],
  locations: [
    { id: "p1", kind: "checkpoint", lessonId: "lesson_test", regionId: "river", target },
    { id: "bridge", kind: "bridge", minBridgeUnits: 3, destinationId: "town_entry", regionId: "river", target },
    { id: "town_entry", kind: "entrance", regionId: "town", target },
    { id: "l7", kind: "checkpoint", lessonId: "lesson_7", requiresLessonId: "lesson_test", regionId: "town", target },
    { id: "l8", kind: "checkpoint", lessonId: "lesson_8", requiresLessonId: "lesson_7", regionId: "town", target },
  ],
};
const navigation: NavigationState = { position: { locationId: "p1", regionId: "river", target }, discoveredIds: [] };
const access = { unlockedRegionIds: ["river", "town"], bridgeUnits: 3, completedLessonIds: ["lesson_test"] };
const travel = { eventId: "trip_1", destinationCheckpointId: "l7", via: ["bridge"], routeGeometryId: "bridge_route" };
const travelOptions = { checkpointOrder: ["p1", "l7", "l8"], reducedMotion: false, outdoorsAllowed: true };

beforeEach(() => localStorage.clear());

async function seedJourney(completed: number, pending = "pending" as "pending" | "historical") {
  const store = new BrowserProgressStore(localStorage, [journey]);
  const state = createInitialProgress(now);
  const completedLessonIds = lessonIds.slice(0, completed);
  await store.save({
    ...state,
    companions: reconcileEvolution({}, [journey], completedLessonIds, pending),
    learning: { ...state.learning, ...access, completedLessonIds, achievementIds: ["bridge_builder"], xp: 300 },
  });
  return store;
}

describe("companion milestones", () => {
  it("uses the verified nine map slots, including the river assessment and no camp lesson", () => {
    expect(roZeroCompanionJourney.checkpoints.map(({ key, regionKey }) => [key, regionKey])).toEqual([
      ["l1", "village"], ["l2", "village"], ["l3", "village"],
      ["l4", "fields"], ["l5", "fields"], ["l6", "fields"], ["p1", "river"], ["l7", "town"], ["l8", "town"],
    ]);
    expect(earnedStages(roZeroCompanionJourney, ["example_lesson_introduction_002"])).toEqual([]);
    expect(earnedStages(roZeroCompanionJourney, ["example_lesson_greetings_001"])).toEqual(["cracked_egg"]);
  });

  it.each(evolutionStages.map((stage, index) => [index, stage] as const))(
    "derives stage after completing %i distinct prior checkpoints", (count, stage) => {
      const progress = reconcileEvolution({}, [journey], lessonIds.slice(0, count), "pending").ro_zero;
      expect(progress?.stage).toBe(stage);
      expect(progress?.milestones).toHaveLength(count);
    },
  );

  it("ignores duplicate and out-of-order lesson IDs and emits at most one ceremony per stage", () => {
    expect(earnedStages(journey, ["lesson_test", "lesson_1", "lesson_1", "lesson_1"])).toEqual(["cracked_egg"]);
    const earned = reconcileEvolution({}, [journey], lessonIds, "pending");
    expect(earned.ro_zero?.milestones).toHaveLength(8);
    expect(reconcileEvolution(earned, [journey], lessonIds, "pending")).toBe(earned);
    expect(() => bindRoZeroCompanionJourney({ l1: "lesson_1", l2: "lesson_1" })).toThrow();
  });

  it("grows only after the adaptive flow verifies the learner's attempts and grants rewards once", () => {
    const bilingual = { ro: "Test", hu: "Teszt" };
    const lesson = LessonSchema.parse({
      id: "lesson_1", version: "1.0.0", worldId: "ro_zero", regionId: "ro_zero_village",
      title: bilingual, summary: bilingual, xpReward: 100, bridgeUnits: 1, prerequisiteLessonIds: [], illustrative: true,
      exercises: [{
        id: "exercise", lessonId: "lesson_1", instruction: bilingual, prompt: bilingual,
        feedbackCorrect: bilingual, feedbackIncorrect: bilingual, type: "typed_answer",
        acceptedAnswerGroupId: "group", acceptedAnswers: ["Bună"], normalizationRule: "unicode_casefold_trim_punctuation",
      }],
    });
    const catalog = { worlds: learningWorlds, journeys: [journey] };
    const original = createInitialProgress(now);
    const complete = (state: typeof original) => completeEducationalLesson(state, lesson, "test_session", catalog, clock);
    expect(complete(original).state).toBe(original);
    const attempt = recordExerciseAttempt(original, lesson, {
      attemptId: "test_attempt", sessionId: "test_session", exerciseId: "exercise",
      submission: { type: "typed_answer", answer: "Bună" },
    }, catalog, clock);
    expect(attempt.state.companions).toEqual(original.companions);
    const earned = complete(attempt.state);
    expect(earned.state.companions.ro_zero).toEqual({
      stage: "cracked_egg", milestones: [{ stage: "cracked_egg", ceremony: "pending" }],
    });
    expect(earned.state.learning.xp).toBe(100);
    expect(earned.state.learning.bridgeUnits).toBe(1);
    expect(complete(earned.state).state).toBe(earned.state);
  });
});

describe("companion travel", () => {
  it.each(evolutionStages.map((stage, index) => [stage, travelModes[index]] as const))(
    "plans %s with its matching travel mode", (stage, mode) => {
      const plan = planCompanionTravel(map, navigation, access, stage, travel, travelOptions);
      expect(plan).toMatchObject({
        ok: true, event: {
          stage, mode, direction: "forward", routeGeometryId: "bridge_route",
          origin: { locationId: "p1" }, destination: { locationId: "l7" }, animationId: `podi.travel.${mode}`,
        },
        intents: [{ type: "transition", via: "bridge" }, { type: "move" }, { type: "lesson", lessonId: "lesson_7" }],
      });
    },
  );

  it("never uses mounted flight to bypass region, bridge or checkpoint locks", () => {
    const plan = (overrides: Partial<typeof access>, via = ["bridge"]) =>
      planCompanionTravel(map, navigation, { ...access, ...overrides }, "flight_dragon", { ...travel, via }, travelOptions);
    expect(plan({}, [])).toEqual({ ok: false, reason: "different_region" });
    expect(plan({ unlockedRegionIds: ["river"] })).toEqual({ ok: false, reason: "region_locked" });
    expect(plan({ bridgeUnits: 2 })).toEqual({ ok: false, reason: "bridge_incomplete" });
    expect(plan({ completedLessonIds: [] })).toEqual({ ok: false, reason: "lesson_required" });
  });

  it("supports reverse trips, static weather fallback and idempotent terminal transitions", () => {
    const town = { ...navigation, position: { ...navigation.position, locationId: "l8", regionId: "town" } };
    const plan = planCompanionTravel(map, town, { ...access, completedLessonIds: ["lesson_test", "lesson_7"] },
      "flight_dragon", { ...travel, via: [] }, { ...travelOptions, outdoorsAllowed: false });
    if (!plan.ok) throw new Error(plan.reason);
    expect(plan.event).toMatchObject({ direction: "backward", presentation: "static" });
    const active = reduceTravel({ phase: "idle" }, { type: "start", event: plan.event });
    expect(reduceTravel(active, { type: "complete", eventId: "stale" })).toBe(active);
    const cancelled = reduceTravel(active, { type: "cancel", eventId: plan.event.id });
    expect(cancelled.phase).toBe("cancelled");
    expect(reduceTravel(cancelled, { type: "start", event: plan.event })).toBe(cancelled);
  });
});

describe("companion ceremonies and sequencing", () => {
  it("persists one claim across tabs and recovers after reload without an automatic replay", async () => {
    const store = await seedJourney(1);
    const cue = evolutionCue("ro_zero", "cracked_egg");
    expect(await Promise.all([claimEvolution(store, cue, "first"), claimEvolution(store, cue, "second")])).toEqual([true, false]);
    const reopened = new BrowserProgressStore(localStorage, [journey]);
    const restored = await reopened.load();
    expect(restored.companions.ro_zero?.stage).toBe("cracked_egg");
    expect(pendingEvolutionCues(restored, journey)).toEqual([]);
    expect(selectEvolution(restored.companions.ro_zero ?? initialCompanion(), journey).recoverable)
      .toEqual([{ stage: "cracked_egg", ceremony: "started", claimId: "first" }]);
    expect(await settleEvolution(reopened, cue, "second", "viewed")).toBe(false);
    expect(await settleEvolution(reopened, cue, "first", "interrupted")).toBe(true);
    expect((await reopened.load()).learning.xp).toBe(300);
  });

  it("plays evolution, then the bridge ceremony, then travel, with static summary for reduced motion", async () => {
    const store = await seedJourney(7, "historical");
    await store.update((state) => ({
      ...state, companions: reconcileEvolution(state.companions, [journey], lessonIds.slice(0, 8), "pending"),
      learning: { ...state.learning, completedLessonIds: lessonIds.slice(0, 8) },
    }));
    const order: string[] = [];
    const runner = createCompanionSequence();
    const playback = {
      cinematic: vi.fn(async (scene) => { order.push(`${scene.cue.kind}:${scene.phase}`); }),
      travel: vi.fn(async () => { order.push("travel"); }),
    };
    const result = await runner.run({
      store, journey, map, navigation, travel, travelOptions, playback, makeClaimId: () => "test_claim",
      worldCinematics: [{ id: "bridge", requiredAchievementId: "bridge_builder" }],
    });
    expect(result).toMatchObject({ status: "arrived", plan: { event: { mode: "mounted_flight" } } });
    expect(order).toEqual(["evolution:playing", "world:playing", "travel"]);
    expect((await store.load()).companions.ro_zero?.milestones.at(-1)?.ceremony).toBe("viewed");

    order.length = 0;
    await runner.run({
      store, journey, map, navigation, replay: "flight_dragon", playback,
      travelOptions: { ...travelOptions, reducedMotion: true },
    });
    expect(order).toEqual(["evolution:summary"]);
    expect((await store.load()).learning.xp).toBe(300);
  });

  it("skips a stalled ceremony, aborts its audio scope, and arrives if the travel renderer fails", async () => {
    const store = await seedJourney(7, "historical");
    const runner = createCompanionSequence();
    let activeSignal: AbortSignal | undefined;
    const rendering = runner.run({
      store, journey, map, navigation, travel, travelOptions,
      worldCinematics: [{ id: "bridge", requiredAchievementId: "bridge_builder" }],
      playback: {
        cinematic: (_scene, signal) => {
          activeSignal = signal;
          return new Promise(() => {});
        },
        travel: async () => { throw new Error("Missing renderer asset"); },
      },
    });
    await vi.waitFor(() => expect(activeSignal).toBeDefined());
    expect(await runner.run({ store, journey, map, navigation, travelOptions })).toEqual({ status: "busy" });
    runner.skip();
    expect(await rendering).toMatchObject({ status: "arrived", plan: { event: { presentation: "static" } } });
    expect(activeSignal?.aborted).toBe(true);
    expect(runner.getSnapshot().busy).toBe(false);
  });

  it("falls back to a summary when reduced motion changes mid-ceremony and returns after cancel", async () => {
    const store = await seedJourney(1);
    const runner = createCompanionSequence();
    const phases: string[] = [];
    const playback = runner.run({
      store, journey, map, navigation, travelOptions, makeClaimId: () => "motion_claim",
      playback: { cinematic: (scene) => { phases.push(scene.phase); return new Promise(() => {}); } },
    });
    await vi.waitFor(() => expect(phases).toEqual(["playing"]));
    runner.reduceMotion();
    await vi.waitFor(() => expect(phases).toEqual(["playing", "summary"]));
    runner.cancel();
    expect(await playback).toEqual({ status: "cancelled" });
    expect((await store.load()).companions.ro_zero?.milestones[0]?.ceremony).toBe("interrupted");
  });

  it("uses finite fallback when a callback never resolves and refuses arrival after progress resets", async () => {
    const store = await seedJourney(7, "historical");
    const runner = createCompanionSequence();
    expect(await runner.run({
      store, journey, map, navigation, travel, travelOptions,
      playback: { travel: () => new Promise(() => {}), timeoutMs: 1 },
    })).toMatchObject({ status: "arrived", plan: { event: { presentation: "static" } } });
    expect(await runner.run({
      store, journey, map, navigation, travel, travelOptions, playback: { travel: async () => { await store.reset(); } },
    })).toMatchObject({ status: "blocked" });
    expect(runner.getSnapshot().travel.phase).toBe("cancelled");
  });
});

describe("companion renderer contracts", () => {
  it("retains educational identity while in shell and adapts protection, activity and outfit independently", () => {
    const feedback = { type: "incorrect_answer", exerciseId: "test", score: 0 } as const;
    const night = { timeOfDay: "night", season: "winter", animations: { outdoorActivities: false, foliage: false, precipitation: true } } as const;
    const context = { ageGroup: "adult", worldId: "ro_zero", professionId: "medical" } as const;
    expect(selectCompanionBehaviour("intact_egg", context, night, feedback)).toMatchObject({
      characterId: "podi", outfit: null, activities: ["rest"], protection: "cradle_cover",
      helper: { characterId: "podi", feedback }, reaction: "shell_response",
    });
    const progress = createInitialProgress(now);
    progress.profile.avatar.outfit = "navy";
    progress.companions = reconcileEvolution({}, [journey], lessonIds, "historical");
    expect(selectCompanionScene(progress, journey, idleJourney, night, context, feedback)).toMatchObject({
      stage: "flight_dragon", avatar: { outfit: "navy" }, visual: { outfit: { outfitId: "medical" }, activities: ["rest"] },
    });
  });
});
