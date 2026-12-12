/**
 * POD Design Lab · Opus prototype · browser storage contract. Types only: no page loads this file, the standalone export
 * never copies it, and the Next.js app does not compile it (the root tsconfig.json excludes prototype/).
 *
 * The prototype stores exactly five values in localStorage; config/storage.js lists their keys. Everything else (lesson
 * progress, XP, streak, treasures, the bridge, Podi's growth, the learner's name and avatar) lives in memory only and
 * is rebuilt from the URL on every load (docs/prototype/history/PHASE7_AUDIT.md, section 4). Every reader validates what it finds and
 * falls back to the defaults, and private mode (no storage) is silently ignored.
 *
 * Never rename a key or change a format without a migration: the setting would silently reset for every learner.
 * tests/prototype/unit/contracts.unit.mjs checks this file against the code. See docs/prototype/BACKEND_INTEGRATION.md.
 */

/** The localStorage keys (config/storage.js). */
export interface StorageKeys {
  DETAIL_KEY: 'pod.design-lab.book-dragon.detail';
  MOTION_KEY: 'pod.book-dragon.motion';
  AUDIO_SETTINGS_KEY: 'pod.audio-settings.v1';
  AUDIO_OPTIN_KEY: 'pod.design-lab.audio-optin.v1';
  ROLEPLAY_KEY: 'pod.design-lab.book-dragon.roleplay.v1';
}

/** DETAIL_KEY, written by book.js: the Design Lab detail level. Anything other than 'lite' reads as 'rich'. */
export type DetailSetting = 'rich' | 'lite';

/**
 * MOTION_KEY, written by features/audio-settings.js and shared/core.js: Automatic (the device decides), Rich ('on':
 * animate even when the device asks for less motion) or Calm (still). The shared core reads only 'on'; book.js
 * restores 'calm'. Anything else reads as Automatic.
 */
export type MotionSetting = 'auto' | 'on' | 'calm';

/** The four sound channels (audio.js; the same names as src/media/audio-engine.ts). */
export type AudioChannel = 'music' | 'ambience' | 'effects' | 'voice';

/**
 * AUDIO_SETTINGS_KEY, owned by audio.js: the same key and the same schema as the production engine
 * (src/media/audio-engine.ts). Read: a wrong version or broken JSON gives the defaults; an invalid volume (not a number
 * from 0 to 1) gives that channel's default; muted is true only when it is exactly true.
 */
export interface StoredAudioSettingsV1 {
  version: 1;
  muted: boolean;
  volumes: Record<AudioChannel, number>;
}

/** AUDIO_OPTIN_KEY, owned by audio.js (prototype only): '1' once the learner turned sound on, so a reload resumes sound
 *  on the first gesture. Removed when the learner turns sound off. */
export type AudioOptIn = '1';

/** One finished conversation in StoredRoleplayProgressV1.done. */
export interface RoleplayCompletion {
  /** Times finished: a whole number from 1 to 99 999. */
  n: number;
  /** The UTC date of the last finish, 'YYYY-MM-DD' (written as new Date().toISOString().slice(0, 10)); '' if unreadable. */
  at: string;
}

/**
 * ROLEPLAY_KEY, owned by roleplay/rp-store.js (published as PODRP.store): finished conversations and two Design Lab
 * choices. Read: another version, a wrong shape or broken JSON gives the defaults { v: 1, done: {}, brand: null,
 * tr: false }; an entry with a foreign id or count is dropped. The roleplay never stores map progress, XP or rewards.
 */
export interface StoredRoleplayProgressV1 {
  v: 1;
  /** Scenario id (lowercase letters, digits and '-', at most 40 characters) → completion. */
  done: Record<string, RoleplayCompletion>;
  /** The Design Lab branding choice; null means the default ('concept'). The URL parameter rpbrand overrides it. */
  brand: null | 'concept' | 'neutral';
  /** Whether the Hungarian translation is shown under the Romanian lines (Hungarian interface only). */
  tr: boolean;
}

/** Every stored value by its key. */
export interface StoredValues {
  'pod.design-lab.book-dragon.detail': DetailSetting;
  'pod.book-dragon.motion': MotionSetting;
  'pod.audio-settings.v1': StoredAudioSettingsV1;
  'pod.design-lab.audio-optin.v1': AudioOptIn;
  'pod.design-lab.book-dragon.roleplay.v1': StoredRoleplayProgressV1;
}
