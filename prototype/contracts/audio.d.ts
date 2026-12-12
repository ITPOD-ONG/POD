/**
 * POD Design Lab · Opus prototype · audio engine contract: window.PODAUDIO (engines/audio.js). Types only; see storage.d.ts
 * for what "types only" means here.
 *
 * Every sound is synthesised in the browser (Web Audio): no files, no downloads, no network, no speech synthesis. The
 * engine mirrors the production engine (src/media/audio-engine.ts): the same channels, settings key and schema, ducking
 * and activation rule. docs/prototype/AUDIO_ENGINE.md explains the lifecycle; tests/prototype/unit/contracts.unit.mjs checks the member
 * list of PodAudio against the real object.
 */
import type { AudioChannel } from './storage';

export type { AudioChannel } from './storage';

/** Mute and the four channel volumes (0–1). getSettings() returns a copy. */
export interface AudioSettings {
  muted: boolean;
  volumes: Record<AudioChannel, number>;
}

export type Phase = 'dawn' | 'day' | 'dusk' | 'night';
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
/** shared/weather.js CONDITIONS. */
export type Condition = 'sunny' | 'cloudy' | 'rain' | 'snow' | 'wind' | 'fog' | 'storm';
/** config/world-map.js REGIONS ('camp' is also the Opportunities tab). */
export type Region = 'village' | 'fields' | 'river' | 'town' | 'camp';
/** The production ambient profile ids (ambientProfile in src/world/environment.ts). */
export type AmbientProfile = 'day_spring' | 'day_summer' | 'day_autumn' | 'day_winter' | 'night' | 'rain' | 'snow' | 'shelter';
export type AmbienceBed = 'wind' | 'cold' | 'rain' | 'water' | 'murmur' | 'fire';
export type AmbienceEvent = 'birds' | 'rooster' | 'crickets' | 'owl' | 'bells' | 'thunder' | 'leaves' | 'drips' | 'taps' | 'crackle';

/** The map situation soundscape() resolves. Missing fields: a sunny summer day in the village. */
export interface SoundscapeContext {
  phase?: Phase;
  season?: Season;
  condition?: Condition;
  region?: Region;
}

/** soundscape(): which beds play (0–1), how often each event occurs (per second), the fog muffle and the music mood. */
export interface Soundscape {
  profile: AmbientProfile;
  phase: Phase;
  season: Season;
  condition: Condition;
  region: Region;
  layers: Record<AmbienceBed, number>;
  events: Record<AmbienceEvent, number>;
  muffle: boolean;
  mood: 'day' | 'night';
}

/** Options of play(). Sound-specific options (for example { wood: true } for 'sfx.step') pass through. */
export interface PlayOptions {
  /** A roleplay scene cue: plays only inside its scene. */
  scene?: boolean;
  /** Part of the bridge cinematic's group (cut at once by cineStop). */
  cine?: boolean;
  /** Delay in seconds (also skips the repeat guard). */
  at?: number;
  [option: string]: unknown;
}

/** The production cinematic outcome values (CinematicOutcome in src/world/cinematic.ts). */
export type CinematicOutcome = 'finished' | 'skipped' | 'failed';

/** stats(): graph state for automated checks (no audio is analysed). */
export interface AudioStats {
  context: string;
  activated: boolean;
  visible: boolean;
  muted: boolean;
  running: boolean;
  ducked: boolean;
  profile: string | null;
  beds: string[];
  liveSources: number;
  cine: boolean;
  lastCine: CinematicOutcome | null;
  gains: Record<AudioChannel, number> | null;
  env: string;
  worldProfile: AmbientProfile | null;
  switching: boolean;
  sceneSources: number;
  musicSources: number;
  voices: number;
  faders: { world: number; scene: number; music: number; worldFx: number } | null;
}

/** window.PODAUDIO. */
export interface PodAudio {
  readonly CHANNELS: readonly AudioChannel[];
  /** Sound is on (activate() succeeded and deactivate() was not called). */
  readonly active: boolean;
  /** The learner turned sound on before (AUDIO_OPTIN_KEY). */
  readonly optedIn: boolean;
  /** Must run synchronously inside a click, tap or key handler (browser autoplay rule). Resolves to true when sound is
   *  on; false on a hidden page or without Web Audio. Remembers the opt-in. */
  activate(): Promise<boolean>;
  /** Turns sound off (volumes are kept) and forgets the opt-in. */
  deactivate(): void;
  getSettings(): AudioSettings;
  /** Saves and notifies only when the value changes. */
  setMuted(muted: boolean): void;
  /** Ignores unknown channels and values outside 0–1; saves and notifies only when the value changes. */
  setVolume(channel: AudioChannel, volume: number): void;
  /** Called after every settings or on/off change; returns the unsubscribe function. */
  subscribe(listener: () => void): () => boolean;
  /** The page's visibility (the engine also listens to visibilitychange, pagehide and pageshow): hidden is silent. */
  setVisible(visible: boolean): void;
  /** Sets the outdoor soundscape (beds cross-fade). Inside an interior it is only remembered. */
  setScape(next: Soundscape | null | undefined): void;
  /** The outdoor soundscape, also while an interior plays (what the settings sheet describes). */
  readonly scape: Soundscape | null;
  /** 'world', or the id of the active interior scene. */
  readonly env: string;
  /** Interior scene (roleplay): the map's ambience, music and one-shots fade out and stop, then the interior fades in.
   *  False for an unknown interior or without an id. { restart: true }: a replay of the active scene. */
  enterScene(id: string, interior: string, options?: { restart?: boolean }): boolean;
  /** Leaves the interior (only the active one, or any without an id) and restores the latest outdoor soundscape. */
  exitScene(id?: string): boolean;
  /** Plays a procedural one-shot. False when sound is off or muted, the channel is at 0, the id is unknown, or the sound
   *  is out of place (scene cues only inside their scene, map sounds only outside). */
  play(channel: AudioChannel, assetId: string, options?: PlayOptions): boolean;
  /** Opens the cinematic sound group (false before activation). */
  cineStart(): boolean;
  /** Cuts the cinematic group; records the outcome in lastCine unless quiet. */
  cineStop(outcome: CinematicOutcome, quiet?: boolean): void;
  lastCine: CinematicOutcome | null;
  /** Human recordings only (same-origin URLs). Ducks the other channels while it plays. Never synthesises speech. */
  playVoice(src: string, options?: { scene?: boolean }): Promise<boolean>;
  /** Design Lab: a non-speech placeholder tone on the voice channel that shows the ducking. */
  voiceTest(seconds?: number): boolean;
  readonly voiceActive: boolean;
  stats(): AudioStats;
  /** Short-term RMS level (dBFS; -120 is silence) of each path; null before activation. */
  levels(): Record<'world' | 'scene' | 'music' | 'worldFx' | 'sceneFx' | 'voice', number> | null;
  /** Stops everything and closes the audio context. */
  dispose(): void;
  /** The pure resolver: the same situation always gives the same soundscape. */
  soundscape(context: SoundscapeContext): Soundscape;
  readonly DEFAULT_SETTINGS: Readonly<AudioSettings>;
  readonly SETTINGS_KEY: 'pod.audio-settings.v1';
}
