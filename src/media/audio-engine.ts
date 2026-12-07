export const audioChannels = ["music", "ambience", "effects", "voice"] as const;
export type AudioChannel = (typeof audioChannels)[number];
export type AudioSettings = Readonly<{
  muted: boolean;
  volumes: Readonly<Record<AudioChannel, number>>;
}>;

export const defaultAudioSettings: AudioSettings = {
  muted: false, volumes: { music: 0.45, ambience: 0.55, effects: 0.65, voice: 1 },
};

const settingsKey = "pod.audio-settings.v1";
const duckGain = 0.25;
const transitionSeconds = 0.08;
type SettingsStorage = Pick<Storage, "getItem" | "setItem">;

function isVolume(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1;
}

function loadSettings(storage?: SettingsStorage): AudioSettings {
  try {
    const raw = storage?.getItem(settingsKey);
    if (!raw) return defaultAudioSettings;
    const data = JSON.parse(raw) as { version?: unknown; muted?: unknown; volumes?: Partial<Record<AudioChannel, unknown>> } | null;
    if (data?.version !== 1) return defaultAudioSettings;
    const volumes = { ...defaultAudioSettings.volumes };
    for (const channel of audioChannels) {
      const value = data.volumes?.[channel];
      if (isVolume(value)) volumes[channel] = value;
    }
    return { muted: data.muted === true, volumes };
  } catch {
    return defaultAudioSettings;
  }
}

export interface AudioTrack {
  play(): Promise<void>;
  pause(): void;
  dispose(): void;
}

export interface AudioAdapter {
  activate(): Promise<void>;
  createTrack(channel: AudioChannel, source: string, loop: boolean, onFinished: () => void): AudioTrack;
  setGain(channel: AudioChannel, gain: number, transitionSeconds: number): void;
  dispose(): Promise<void>;
}

type ChannelPlayback = { track: AudioTrack; attempt: number; onDispose?: () => void };
export type AudioSourceResolver = (assetId: string, channel: AudioChannel) => string | null;

export class AudioEngine {
  private readonly playing = new Map<AudioChannel, ChannelPlayback>();
  private readonly listeners = new Set<() => void>();
  private settings: AudioSettings;
  private activated = false;
  private activation: Promise<boolean> | undefined;
  private visible = true;
  private disposed = false;

  constructor(
    private readonly adapter: AudioAdapter,
    private readonly resolveSource: AudioSourceResolver,
    private readonly storage?: SettingsStorage,
  ) {
    this.settings = loadSettings(storage);
  }

  getSettings = (): AudioSettings => this.settings;
  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  // Call synchronously from a click/tap handler before awaiting unrelated work.
  activate(): Promise<boolean> {
    if (this.disposed || !this.visible) return Promise.resolve(false);
    if (this.activation) return this.activation;
    this.activation = this.adapter.activate().then(() => {
      if (this.disposed) return false;
      this.activated = true;
      this.mix();
      return true;
    }).catch(() => false).finally(() => { this.activation = undefined; });
    return this.activation;
  }

  setMuted(muted: boolean): void {
    if (muted !== this.settings.muted) this.saveSettings({ ...this.settings, muted });
  }

  setVolume(channel: AudioChannel, volume: number): void {
    if (!isVolume(volume) || volume === this.settings.volumes[channel]) return;
    this.saveSettings({ ...this.settings, volumes: { ...this.settings.volumes, [channel]: volume } });
  }

  private saveSettings(settings: AudioSettings): void {
    if (this.disposed) return;
    this.settings = settings;
    try { this.storage?.setItem(settingsKey, JSON.stringify({ version: 1, ...settings })); } catch {
      // Private browsing or quota restrictions can make persistence unavailable.
    }
    this.mix();
    for (const listener of this.listeners) listener();
  }

  private mix(): void {
    if (!this.activated || this.disposed) return;
    const duck = this.playing.has("voice") && this.settings.volumes.voice > 0;
    for (const channel of audioChannels) {
      const multiplier = duck && channel !== "voice" ? duckGain : 1;
      const volume = this.settings.muted ? 0 : this.settings.volumes[channel] * multiplier;
      this.adapter.setGain(channel, volume, transitionSeconds);
    }
  }

  async play(channel: AudioChannel, assetId: string, signal?: AbortSignal): Promise<boolean> {
    if (!this.activated || this.disposed || !this.visible || signal?.aborted) return false;
    let playback: ChannelPlayback;
    try {
      const source = this.resolveSource(assetId, channel);
      if (!source) return false;
      const loop = channel === "music" || channel === "ambience";
      const track = this.adapter.createTrack(channel, source, loop, () => {
        if (this.playing.get(channel) === playback) this.stop(channel);
      });
      playback = { track, attempt: 0 };
    } catch {
      return false;
    }
    this.stop(channel);
    this.playing.set(channel, playback);
    if (signal) {
      const cancel = () => {
        if (this.playing.get(channel) === playback) this.stop(channel);
      };
      signal.addEventListener("abort", cancel, { once: true });
      playback.onDispose = () => signal.removeEventListener("abort", cancel);
      if (signal.aborted) {
        cancel();
        return false;
      }
    }
    this.mix();
    return this.startTrack(channel, playback);
  }

  private async startTrack(channel: AudioChannel, playback: ChannelPlayback): Promise<boolean> {
    const attempt = ++playback.attempt;
    const isCurrent = () => this.playing.get(channel) === playback && playback.attempt === attempt;
    try {
      await playback.track.play();
      return isCurrent();
    } catch {
      if (isCurrent()) this.stop(channel);
      return false;
    }
  }

  stop(channel: AudioChannel): void {
    const playback = this.playing.get(channel);
    if (!playback) return;
    this.playing.delete(channel);
    playback.onDispose?.();
    playback.track.dispose();
    this.mix();
  }

  setVisible(visible: boolean): void {
    if (visible === this.visible || this.disposed) return;
    this.visible = visible;
    if (visible) {
      for (const [channel, playback] of this.playing) void this.startTrack(channel, playback);
      return;
    }
    this.stop("effects");
    for (const playback of this.playing.values()) {
      playback.attempt++;
      playback.track.pause();
    }
  }

  async dispose(): Promise<void> {
    if (this.disposed) return;
    this.disposed = true;
    for (const channel of audioChannels) this.stop(channel);
    this.listeners.clear();
    await this.adapter.dispose();
  }
}
