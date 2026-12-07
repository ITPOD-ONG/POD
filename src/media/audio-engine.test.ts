import { beforeEach, describe, expect, it, vi } from "vitest";
import { AudioEngine, type AudioAdapter, type AudioChannel } from "./audio-engine";
import { playCompanionCue } from "./companion-audio";

function setup() {
  const tracks: ReturnType<typeof mockTrack>[] = [];
  function mockTrack(finished: () => void) {
    return {
      play: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
      pause: vi.fn(),
      dispose: vi.fn(),
      finished,
    };
  }
  const adapter = {
    activate: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
    createTrack: vi.fn((_channel: AudioChannel, _source: string, _loop: boolean, finished: () => void) => {
      const track = mockTrack(finished);
      tracks.push(track);
      return track;
    }),
    setGain: vi.fn(),
    dispose: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  } satisfies AudioAdapter;
  const resolveSource = (id: string) => id === "missing" ? null : "/fixture-audio";
  const engine = new AudioEngine(adapter, resolveSource, localStorage);
  return { adapter, engine, tracks, resolveSource };
}

beforeEach(() => localStorage.clear());

describe("audio mixer", () => {
  it("cleans up only the effects owned by the cancelled companion playback", async () => {
    const { engine, tracks } = setup();
    const old = new AbortController();
    const current = new AbortController();
    await engine.activate();
    await engine.play("voice", "education");
    expect(await playCompanionCue(engine, {}, "hatch", old.signal)).toBe(false);
    await playCompanionCue(engine, { hatch: "approved_hatch" }, "hatch", old.signal);
    await playCompanionCue(engine, { footsteps: "approved_footsteps" }, "footsteps", current.signal);
    old.abort();
    expect(tracks[1]?.dispose).toHaveBeenCalledOnce();
    expect(tracks[2]?.dispose).not.toHaveBeenCalled();
    current.abort();
    expect(tracks[2]?.dispose).toHaveBeenCalledOnce();
    expect(tracks[0]?.dispose).not.toHaveBeenCalled();
  });
  it("requires activation, permits retry and never opens an unresolved asset", async () => {
    const { engine, adapter } = setup();
    expect(await engine.play("music", "theme")).toBe(false);
    adapter.activate.mockRejectedValueOnce(new Error("Activation blocked"));
    expect(await engine.activate()).toBe(false);
    expect(await engine.activate()).toBe(true);
    expect(await engine.play("voice", "missing")).toBe(false);
    expect(adapter.createTrack).not.toHaveBeenCalled();
  });

  it("persists independent channel volumes and mute with a smooth gain change", async () => {
    const { engine, adapter, resolveSource } = setup();
    const listener = vi.fn();
    const unsubscribe = engine.subscribe(listener);
    await engine.activate();
    engine.setVolume("music", 0.8);
    engine.setVolume("voice", 0.7);
    engine.setVolume("effects", Number.NaN);
    expect(adapter.setGain).toHaveBeenCalledWith("music", 0.8, expect.any(Number));
    expect(adapter.setGain.mock.calls.at(-1)?.[2]).toBeGreaterThan(0);
    engine.setMuted(true);
    expect(adapter.setGain.mock.calls.slice(-4).map((call) => call[1])).toEqual([0, 0, 0, 0]);
    unsubscribe();
    expect(listener).toHaveBeenCalledTimes(3);
    const restored = new AudioEngine(adapter, resolveSource, localStorage);
    expect(restored.getSettings()).toEqual({
      muted: true, volumes: { music: 0.8, ambience: 0.55, effects: 0.65, voice: 0.7 },
    });
  });

  it("ducks non-voice channels and restores their gain when the recording ends", async () => {
    const { engine, adapter, tracks } = setup();
    await engine.activate();
    await engine.play("music", "theme");
    await engine.play("voice", "greeting");
    expect(adapter.createTrack).toHaveBeenCalledWith("music", "/fixture-audio", true, expect.any(Function));
    expect(adapter.createTrack).toHaveBeenCalledWith("voice", "/fixture-audio", false, expect.any(Function));
    expect(adapter.setGain.mock.calls.slice(-4)).toEqual([
      ["music", 0.45 * 0.25, 0.08], ["ambience", 0.55 * 0.25, 0.08],
      ["effects", 0.65 * 0.25, 0.08], ["voice", 1, 0.08],
    ]);
    tracks[1]?.finished();
    expect(tracks[1]?.dispose).toHaveBeenCalledOnce();
    expect(adapter.setGain).toHaveBeenCalledWith("music", 0.45, 0.08);
  });

  it("pauses ongoing playback on hide, discards transient effects and cleans up", async () => {
    const { engine, adapter, tracks } = setup();
    await engine.activate();
    await engine.play("ambience", "day_summer");
    await engine.play("effects", "achievement");
    await engine.play("voice", "greeting");
    engine.setVisible(false);
    expect(tracks[0]?.pause).toHaveBeenCalledOnce();
    expect(tracks[1]?.dispose).toHaveBeenCalledOnce();
    expect(tracks[2]?.pause).toHaveBeenCalledOnce();
    expect(await engine.play("music", "theme")).toBe(false);
    engine.setVisible(true);
    expect(tracks[0]?.play).toHaveBeenCalledTimes(2);
    expect(tracks[1]?.play).toHaveBeenCalledOnce();
    expect(tracks[2]?.play).toHaveBeenCalledTimes(2);
    await engine.dispose();
    await engine.dispose();
    for (const track of tracks) expect(track.dispose).toHaveBeenCalledOnce();
    expect(adapter.dispose).toHaveBeenCalledOnce();
  });

  it("ignores stale callbacks for replaced tracks and restores gain after playback failure", async () => {
    const { engine, adapter, tracks } = setup();
    await engine.activate();
    await engine.play("voice", "first");
    const originalCreate = adapter.createTrack.getMockImplementation();
    adapter.createTrack.mockImplementationOnce((...args) => {
      if (!originalCreate) throw new Error("Missing test adapter");
      const replacement = originalCreate(...args);
      replacement.play.mockRejectedValueOnce(new Error("Playback blocked"));
      tracks[0]?.finished();
      return replacement;
    });
    expect(await engine.play("voice", "second")).toBe(false);
    expect(tracks.map((track) => track.dispose.mock.calls.length)).toEqual([1, 1]);
    expect(adapter.setGain.mock.calls.slice(-4).map((call) => call[1])).toEqual([0.45, 0.55, 0.65, 1]);
    await engine.play("voice", "third");
    tracks[1]?.finished();
    expect(tracks[2]?.dispose).not.toHaveBeenCalled();
  });
});
