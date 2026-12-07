import { audioChannels, AudioEngine, type AudioAdapter, type AudioChannel, type AudioSourceResolver } from "./audio-engine";

class WebAudioAdapter implements AudioAdapter {
  private context: AudioContext | undefined;
  private readonly gains = new Map<AudioChannel, GainNode>();

  async activate(): Promise<void> {
    if (!this.context) {
      this.context = new AudioContext();
      for (const channel of audioChannels) {
        const gain = this.context.createGain();
        gain.gain.value = 0;
        gain.connect(this.context.destination);
        this.gains.set(channel, gain);
      }
    }
    if (this.context.state !== "running") await this.context.resume();
  }

  createTrack(channel: AudioChannel, source: string, loop: boolean, onFinished: () => void) {
    const gain = this.gains.get(channel);
    if (!this.context || !gain) throw new Error("Audio is inactive");
    const url = new URL(source, window.location.href);
    if (url.origin !== window.location.origin || !["http:", "https:"].includes(url.protocol)) {
      throw new Error("Audio must use an approved local delivery URL");
    }
    const media = new Audio();
    media.preload = "none";
    media.loop = loop;
    const node = this.context.createMediaElementSource(media);
    node.connect(gain);
    media.addEventListener("ended", onFinished);
    media.addEventListener("error", onFinished);
    media.src = url.href;
    return {
      play: () => media.play(),
      pause: () => media.pause(),
      dispose: () => {
        media.removeEventListener("ended", onFinished);
        media.removeEventListener("error", onFinished);
        media.pause();
        media.removeAttribute("src");
        media.load();
        node.disconnect();
      },
    };
  }

  setGain(channel: AudioChannel, gain: number, transitionSeconds: number): void {
    const parameter = this.gains.get(channel)?.gain;
    if (!parameter || !this.context) return;
    const time = this.context.currentTime;
    if (typeof parameter.cancelAndHoldAtTime === "function") parameter.cancelAndHoldAtTime(time);
    else parameter.cancelScheduledValues(time);
    parameter.setTargetAtTime(gain, time, transitionSeconds);
  }

  async dispose(): Promise<void> {
    for (const gain of this.gains.values()) gain.disconnect();
    this.gains.clear();
    if (this.context && this.context.state !== "closed") await this.context.close();
  }
}

export function createBrowserAudio(resolveSource: AudioSourceResolver): { engine: AudioEngine; dispose: () => Promise<void> } {
  let storage: Storage | undefined;
  try { storage = window.localStorage; } catch { /* Audio remains available without persistence. */ }
  const engine = new AudioEngine(new WebAudioAdapter(), resolveSource, storage);
  const syncVisibility = () => engine.setVisible(document.visibilityState === "visible");
  document.addEventListener("visibilitychange", syncVisibility);
  syncVisibility();
  return {
    engine,
    dispose: () => {
      document.removeEventListener("visibilitychange", syncVisibility);
      return engine.dispose();
    },
  };
}
