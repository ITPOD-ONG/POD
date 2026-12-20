// What the account keeps on the server (D-038): one document per area of the app.
//
// The development lesson and the roleplay keep working on their browser keys, in their formats, unchanged: after
// sign-in each key is filled from the account, and every write is sent to the account. The map has no browser key;
// it loads and saves its document itself.

export const PROGRESS_SCOPES = ['map', 'lesson', 'roleplay'] as const;
export type ProgressScope = (typeof PROGRESS_SCOPES)[number];
export type ProgressDocument = Record<string, unknown>;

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
