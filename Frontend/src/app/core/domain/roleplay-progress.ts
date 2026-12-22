import type { ProgressDocument } from './saved-progress';

/*
 * The roleplay's saved completions (features/map/roleplay/store.ts: { v: 1, done: { id: { n, at } }, brand, tr }),
 * as far as two copies of them have to be made one (D-041): a device that was offline and the account that another
 * device saved to meanwhile. A conversation completed anywhere stays completed: nothing earned is lost.
 */

type Completion = Readonly<{ n: number; at: string }>;

const completions = (document: ProgressDocument): Record<string, Completion> => {
  const done = document['done'];
  const out: Record<string, Completion> = {};
  if (!done || typeof done !== 'object' || Array.isArray(done)) return out;
  for (const [id, value] of Object.entries(done as Record<string, unknown>)) {
    const entry = value as { n?: unknown; at?: unknown } | null;
    if (entry && typeof entry.n === 'number' && Number.isInteger(entry.n) && entry.n > 0)
      out[id] = { n: entry.n, at: typeof entry.at === 'string' ? entry.at : '' };
  }
  return out;
};

/**
 * The account's completions and the device's unsent ones, as one document: for each conversation the higher count
 * and the later day; the brand and the translation switch as the device has them.
 */
export function mergeRoleplayProgress(
  account: ProgressDocument,
  device: ProgressDocument,
): ProgressDocument {
  const done = completions(account);
  for (const [id, mine] of Object.entries(completions(device))) {
    const theirs = done[id];
    done[id] = theirs
      ? { n: Math.max(theirs.n, mine.n), at: theirs.at > mine.at ? theirs.at : mine.at }
      : mine;
  }
  return { ...account, ...device, done };
}
