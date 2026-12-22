import { MAP_AUDIO_OPTIN_KEY, MAP_AUDIO_SETTINGS_KEY } from '../saved-progress';
import type { Condition, Phase, Season } from './weather';
import type { RegionId } from './world-map';

/*
 * The map's sound rules (the prototype's engines/audio.js, its pure parts): the four channels and their saved
 * settings, and the soundscape resolver that turns the map's situation (time of day, season, weather, region) into
 * the ambience beds, the sparse events, the fog muffle and the music mood. The engine that plays them is in
 * features/map/audio. Every sound is synthesised; nothing here is personal.
 */

export const AUDIO_CHANNELS = ['music', 'ambience', 'effects', 'voice'] as const;
export type AudioChannel = (typeof AUDIO_CHANNELS)[number];

/** Mute and the four channel volumes (0–1). */
export type AudioSettings = Readonly<{
  muted: boolean;
  volumes: Readonly<Record<AudioChannel, number>>;
}>;

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  muted: false,
  volumes: { music: 0.45, ambience: 0.55, effects: 0.65, voice: 1 },
};

/** The saved settings: { version: 1, muted, volumes } (the production engine's key and schema). */
export const AUDIO_SETTINGS_KEY = MAP_AUDIO_SETTINGS_KEY;
/** '1' once the learner turned sound on (the prototype's own key). */
export const AUDIO_OPTIN_KEY = MAP_AUDIO_OPTIN_KEY;

export const isAudioChannel = (c: string): c is AudioChannel =>
  (AUDIO_CHANNELS as readonly string[]).includes(c);

/** A volume: a finite number from 0 to 1. */
export const isVolume = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1;

/** The saved settings, read leniently: anything unreadable is the default, and each valid volume is kept. */
export function parseAudioSettings(raw: string | null): AudioSettings {
  if (!raw) return cloneSettings(DEFAULT_AUDIO_SETTINGS);
  try {
    const d: unknown = JSON.parse(raw);
    if (!d || typeof d !== 'object' || (d as { version?: unknown }).version !== 1)
      return cloneSettings(DEFAULT_AUDIO_SETTINGS);
    const saved = d as { muted?: unknown; volumes?: unknown };
    const vols = (
      saved.volumes && typeof saved.volumes === 'object' ? saved.volumes : {}
    ) as Record<string, unknown>;
    const volumes = { ...DEFAULT_AUDIO_SETTINGS.volumes };
    for (const c of AUDIO_CHANNELS) {
      const v = vols[c];
      if (isVolume(v)) volumes[c] = v;
    }
    return { muted: saved.muted === true, volumes };
  } catch {
    return cloneSettings(DEFAULT_AUDIO_SETTINGS);
  }
}

/** The settings as saved. */
export const serializeAudioSettings = (s: AudioSettings): string =>
  JSON.stringify({ version: 1, muted: s.muted, volumes: s.volumes });

export const cloneSettings = (s: AudioSettings): AudioSettings => ({
  muted: s.muted,
  volumes: { ...s.volumes },
});

/** The production ambient profile ids. */
export type AmbientProfile =
  'day_spring' | 'day_summer' | 'day_autumn' | 'day_winter' | 'night' | 'rain' | 'snow' | 'shelter';
export type AmbienceBed = 'wind' | 'cold' | 'rain' | 'water' | 'murmur' | 'fire';
export type AmbienceEvent =
  | 'birds'
  | 'rooster'
  | 'crickets'
  | 'owl'
  | 'bells'
  | 'thunder'
  | 'leaves'
  | 'drips'
  | 'taps'
  | 'crackle';

/** The map situation the resolver reads. Missing fields: a sunny summer day in the village. */
export type SoundscapeContext = Readonly<{
  phase?: Phase;
  season?: Season;
  condition?: Condition;
  region?: RegionId;
}>;

/** Which beds play (0–1), how often each event occurs (per second), the fog muffle and the music mood. */
export type Soundscape = Readonly<{
  profile: AmbientProfile;
  phase: Phase;
  season: Season;
  condition: Condition;
  region: RegionId;
  layers: Readonly<Record<AmbienceBed, number>>;
  events: Readonly<Record<AmbienceEvent, number>>;
  muffle: boolean;
  mood: 'day' | 'night';
}>;

/** The soundscape of a situation: the same situation always gives the same answer. */
export function soundscape(c: SoundscapeContext): Soundscape {
  const phase = c.phase ?? 'day',
    season = c.season ?? 'summer',
    wx = c.condition ?? 'sunny',
    region = c.region ?? 'village';
  const L: Record<AmbienceBed, number> = {
    wind: 0,
    cold: 0,
    rain: 0,
    water: 0,
    murmur: 0,
    fire: 0,
  };
  const E: Record<AmbienceEvent, number> = {
    birds: 0,
    rooster: 0,
    crickets: 0,
    owl: 0,
    bells: 0,
    thunder: 0,
    leaves: 0,
    drips: 0,
    taps: 0,
    crackle: 0,
  };
  if (phase === 'dawn') {
    Object.assign(E, { birds: 0.55, rooster: 0.035 });
    Object.assign(L, { water: 0.5, murmur: 0.25 });
  }
  if (phase === 'day') {
    Object.assign(E, { birds: 0.35, taps: 0.05, bells: 0.006 });
    Object.assign(L, { water: 0.6, murmur: 0.55 });
  }
  if (phase === 'dusk') {
    Object.assign(E, { birds: 0.06, crickets: 0.5, bells: 0.02 });
    Object.assign(L, { wind: 0.3, water: 0.4, murmur: 0.2 });
  }
  if (phase === 'night') {
    Object.assign(E, { owl: 0.025, crickets: 0.7 });
    Object.assign(L, { wind: 0.25, water: 0.3 });
  }
  // Season.
  if (season === 'spring') E.birds *= 1.3;
  if (season === 'autumn') {
    E.leaves = 0.12;
    E.crickets *= 0.25;
  }
  if (season === 'winter') {
    E.birds *= 0.25;
    E.crickets = 0;
    E.rooster *= 0.5;
    L.murmur *= 0.5;
    L.cold = Math.max(L.wind, 0.45);
    L.wind = 0;
  }
  if (season === 'summer' && phase === 'night') E.crickets = 1.1;
  if (season === 'spring' && phase === 'night') E.crickets *= 0.4;
  // Region.
  if (region === 'river') {
    L.water = Math.min(1, L.water * 1.8 + 0.2);
    L.murmur *= 0.4;
  }
  if (region === 'fields') {
    E.birds *= 1.25;
    L.murmur *= 0.45;
    E.taps = 0;
  }
  if (region === 'town') {
    L.murmur = Math.min(1, L.murmur * 1.4);
    E.bells *= 2.5;
  }
  if (region === 'camp') {
    L.fire = 0.7;
    E.crackle = 0.9;
    L.murmur = 0;
  } else if (phase === 'night' || phase === 'dusk') L.fire = region === 'town' ? 0.12 : 0; // the camp above the town
  // Weather overrides (applied last).
  let muffle = false,
    profile: AmbientProfile = phase === 'night' ? 'night' : `day_${season}`;
  if (wx === 'rain') {
    L.rain = 0.7;
    E.drips = 0.8;
    E.birds *= 0.1;
    E.crickets = 0;
    E.rooster = 0;
    E.owl = 0;
    E.taps = 0;
    L.murmur *= 0.35;
    profile = 'rain';
  }
  if (wx === 'storm') {
    L.rain = 0.9;
    L.wind = 0.7;
    L.cold = 0;
    E.thunder = 0.035;
    E.drips = 0.6;
    Object.assign(E, {
      birds: 0,
      rooster: 0,
      crickets: 0,
      owl: 0,
      bells: 0,
      leaves: 0,
      taps: 0,
    });
    L.murmur = 0;
    L.fire = 0;
    profile = 'shelter';
  }
  if (wx === 'snow') {
    L.cold = Math.max(L.cold, 0.35);
    L.wind = 0;
    for (const k of Object.keys(E) as AmbienceEvent[]) E[k] *= 0.3;
    E.crickets = 0;
    L.murmur *= 0.4;
    L.water *= 0.5;
    muffle = true;
    profile = 'snow';
  }
  if (wx === 'wind') {
    L.wind = Math.max(L.wind, season === 'winter' ? 0 : 0.7);
    L.cold = season === 'winter' ? 0.75 : L.cold;
    E.leaves = (E.leaves || 0.05) * 2.5;
    E.birds *= 0.5;
  }
  if (wx === 'fog') {
    muffle = true;
    E.birds *= 0.4;
    L.murmur *= 0.5;
    E.taps *= 0.3;
  }
  return {
    profile,
    phase,
    season,
    condition: wx,
    region,
    layers: L,
    events: E,
    muffle,
    mood: phase === 'night' || phase === 'dusk' ? 'night' : 'day',
  };
}

/** The sounds a soundscape plays, as the settings sheet names them: beds above 0.05, then any event at all. */
export const audibleSounds = (sc: Soundscape): readonly string[] => [
  ...(Object.keys(sc.layers) as AmbienceBed[]).filter((k) => sc.layers[k] > 0.05),
  ...(Object.keys(sc.events) as AmbienceEvent[]).filter((k) => sc.events[k] > 0),
];
