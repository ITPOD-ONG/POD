import { DOCUMENT } from '@angular/common';
import { inject, InjectionToken } from '@angular/core';

export type SyncStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** The browser's local storage, or null where it is unavailable (private mode): then nothing is kept locally. */
export const SYNC_STORAGE = new InjectionToken<SyncStorage | null>('SYNC_STORAGE', {
  providedIn: 'root',
  factory: () => {
    try {
      return inject(DOCUMENT).defaultView?.localStorage ?? null;
    } catch {
      return null;
    }
  },
});
