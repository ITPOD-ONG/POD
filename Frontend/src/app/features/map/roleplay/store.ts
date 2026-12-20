/*
 * Roleplay progress (the prototype's roleplay/rp-store.js, ported as it was): its own versioned key, never the map's.
 * How often each conversation was completed and on which day, the brand shown, and whether the translation is on.
 * Nothing personal is stored.
 */

import { ROLEPLAY_PROGRESS_KEY } from '../../../core/domain/saved-progress';

/** 'pod.design-lab.book-dragon.roleplay.v1', as before; the account keeps a copy of it (D-038). */
export const STORE_KEY = ROLEPLAY_PROGRESS_KEY;

export type RoleplayProgress = {
  v: 1;
  done: Record<string, { n: number; at: string }>;
  brand: 'concept' | 'neutral' | null;
  tr: boolean;
};

const empty = (): RoleplayProgress => ({ v: 1, done: {}, brand: null, tr: false });

let written: ((progress: RoleplayProgress) => void) | null = null;

/** Tells `listener` about every write, so the account's copy follows this key (D-038); null stops it. */
export function onWrite(listener: ((progress: RoleplayProgress) => void) | null): void {
  written = listener;
}

export function load(): RoleplayProgress {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(STORE_KEY) ?? 'null');
    const out = empty();
    if (!raw || typeof raw !== 'object' || (raw as { v?: unknown }).v !== 1) return out;
    const r = raw as { done?: unknown; brand?: unknown; tr?: unknown };
    if (r.done && typeof r.done === 'object')
      for (const [k, v] of Object.entries(r.done as Record<string, unknown>)) {
        const e = v as { n?: unknown; at?: unknown } | null;
        if (
          /^[a-z0-9-]{1,40}$/.test(k) &&
          e &&
          Number.isInteger(e.n) &&
          (e.n as number) > 0 &&
          (e.n as number) < 1e5
        )
          out.done[k] = {
            n: e.n as number,
            at: typeof e.at === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.at) ? e.at : '',
          };
      }
    if (r.brand === 'concept' || r.brand === 'neutral') out.brand = r.brand;
    out.tr = r.tr === true;
    return out;
  } catch {
    return empty();
  }
}

export function save(d: RoleplayProgress): void {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(d));
  } catch {
    /* private mode */
  }
  written?.(d);
}

export function reset(): void {
  try {
    localStorage.removeItem(STORE_KEY);
  } catch {
    /* ignore */
  }
  written?.(empty());
}
