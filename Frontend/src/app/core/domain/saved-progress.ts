// What the account keeps on the server (D-039): one document per area of the app.
//
// The development lesson and the roleplay keep working on their browser keys, in their formats, unchanged: after
// sign-in each key is filled from the account, and every write is sent to the account. The map has no browser key
// of its own: it loads and saves its document itself, and only what it has not sent yet waits on the device (the
// pending records below).

export const PROGRESS_SCOPES = ['map', 'lesson', 'roleplay'] as const;
export type ProgressScope = (typeof PROGRESS_SCOPES)[number];
export type ProgressDocument = Record<string, unknown>;
/**
 * What the account has in one scope: the document (null while nothing was saved) and the number of times it was
 * saved. A device sends that number with its next save, and the account refuses a save based on an older one: a
 * device left open with old progress never replaces what another device saved since (D-040).
 */
export type SavedProgress = Readonly<{ state: ProgressDocument | null; revision: number }>;

/** The development lesson's progress (schema v3). */
export const LESSON_PROGRESS_KEY = 'pod.progress.v1';
/** The roleplay's completions. */
export const ROLEPLAY_PROGRESS_KEY = 'pod.design-lab.book-dragon.roleplay.v1';
/**
 * The id of the account whose progress the two keys above hold, so one account's progress is never shown to, or
 * saved for, the next account on a shared device. An opaque id: no name, no email.
 */
export const PROGRESS_OWNER_KEY = 'pod.progress.owner.v1';

/** The scopes that live in a browser key, and their keys. */
export const LOCAL_PROGRESS_KEYS = {
  lesson: LESSON_PROGRESS_KEY,
  roleplay: ROLEPLAY_PROGRESS_KEY,
} as const satisfies Partial<Record<ProgressScope, string>>;
export type LocalProgressScope = keyof typeof LOCAL_PROGRESS_KEYS;

/**
 * What a device still has to send to the account (D-041): written the moment something changes, sent when the
 * server can be reached, and removed once the account has it. So progress made with no network survives the page
 * being closed, and nothing is kept on the device longer than it is needed.
 *
 * The map keeps its whole unsent document here (it has no browser key of its own). The development lesson and the
 * roleplay keep theirs in their own browser keys: for them the record only marks the key as unsent.
 */
export const PENDING_PROGRESS_KEYS = {
  map: 'pod.progress.pending.map.v1',
  lesson: 'pod.progress.pending.lesson.v1',
  roleplay: 'pod.progress.pending.roleplay.v1',
} as const satisfies Record<ProgressScope, string>;

export const PENDING_PROGRESS_VERSION = 1;

export type PendingProgress = Readonly<{
  /** The id of the account it belongs to: never sent for, or shown to, another account. */
  owner: string;
  /** The revision of the account's document it was made on top of; null when the device never saw it. */
  revision: number | null;
  /** The account's document at that revision (the map only): what the unsent one changed is told from it. */
  base: ProgressDocument | null;
  /** The unsent document (the map only). */
  state: ProgressDocument | null;
}>;

/**
 * The browser keys of the settings that follow the account since D-041 (sound, animations, map detail). They keep
 * their names and formats and are the device's working copy: filled from the account when the map opens, and
 * removed at sign-out, so the next account on the device starts with its own.
 *
 * The graphics quality (D-070: 'auto' | 'high' | 'low') is the device's own choice, since devices differ: it is not
 * saved with the account, and it is removed at sign-out with the others. So are the accessibility options (D-073: a
 * JSON object, see domain/map/accessibility.ts).
 */
export const MAP_QUALITY_KEY = 'pod.map.quality.v1';
export const MAP_ACCESS_KEY = 'pod.map.access.v1';
export const MAP_DETAIL_KEY = 'pod.design-lab.book-dragon.detail';
export const MAP_MOTION_KEY = 'pod.book-dragon.motion';
export const MAP_AUDIO_SETTINGS_KEY = 'pod.audio-settings.v1';
export const MAP_AUDIO_OPTIN_KEY = 'pod.design-lab.audio-optin.v1';
export const ACCOUNT_SETTINGS_KEYS = [
  MAP_QUALITY_KEY,
  MAP_ACCESS_KEY,
  MAP_DETAIL_KEY,
  MAP_MOTION_KEY,
  MAP_AUDIO_SETTINGS_KEY,
  MAP_AUDIO_OPTIN_KEY,
] as const;

/**
 * What lets the app open with no network (D-042), besides the files and lessons the service worker keeps:
 *
 * - the map's last known account document and its revision (the map has no browser key of its own to start from);
 * - the revision of the account's document that each of the two browser keys holds, so that what is written with
 *   no network is known to be made on top of it.
 *
 * Both are tagged with the account's id, follow the account's document, and leave the device at sign-out.
 */
export const MAP_SNAPSHOT_KEY = 'pod.progress.snapshot.map.v1';
export const SYNCED_REVISIONS_KEY = 'pod.progress.synced.v1';

/**
 * The day (the device's own, as YYYY-MM-DD) on which the map last greeted a learner on this device (D-054): the
 * greeting is shown on the day's first entry only. It says nothing of the account, is not saved with it, and
 * leaves the device when the account does (sign-out, an expired session, deletion), so the next one is greeted.
 */
export const MAP_GREETED_KEY = 'pod.map.greeted.v1';
