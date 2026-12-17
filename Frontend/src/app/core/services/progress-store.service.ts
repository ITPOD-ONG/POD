import { DOCUMENT } from '@angular/common';
import { inject, Injectable, InjectionToken, signal } from '@angular/core';
import { reconcileEvolution, type CompanionJourney } from '../domain/companion-evolution';
import { companionJourneys } from '../domain/companion-journeys';
import { recoverProgress } from '../domain/progress-migration';
import {
  createInitialProgress,
  ProgressStateSchema,
  type ProgressState,
} from '../domain/progress-state';

// Local learner progress (D-037: no accounts yet), ported from the former src/storage/browser-progress-store.ts.
// Same key, same v3 format, same recovery, and every read-modify-write runs under one Web Lock so two tabs never
// award the same lesson twice.

export const PROGRESS_STORAGE_KEY = 'pod.progress.v1';

export type ProgressStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
export type ProgressLocks = Pick<LockManager, 'request'>;

export const PROGRESS_STORAGE = new InjectionToken<ProgressStorage>('PROGRESS_STORAGE', {
  providedIn: 'root',
  factory: () => {
    const storage = inject(DOCUMENT).defaultView?.localStorage;
    if (!storage) throw new Error('Local storage is not available');
    return storage;
  },
});

/** The browser's Web Locks, or null where the API is missing (the former store then ran unlocked). */
export const PROGRESS_LOCKS = new InjectionToken<ProgressLocks | null>('PROGRESS_LOCKS', {
  providedIn: 'root',
  factory: () => inject(DOCUMENT).defaultView?.navigator.locks ?? null,
});

export const COMPANION_JOURNEYS = new InjectionToken<readonly CompanionJourney[]>(
  'COMPANION_JOURNEYS',
  {
    providedIn: 'root',
    factory: () => companionJourneys,
  },
);

@Injectable({ providedIn: 'root' })
export class ProgressStoreService {
  readonly #storage = inject(PROGRESS_STORAGE);
  readonly #locks = inject(PROGRESS_LOCKS);
  readonly #journeys = inject(COMPANION_JOURNEYS);
  readonly #state = signal<ProgressState | null>(null);

  /** The last loaded or written progress; null until the first load. */
  readonly state = this.#state.asReadonly();

  /** Reads the stored progress, migrating or recovering it (and writing the result back) when needed. */
  load(): Promise<ProgressState> {
    return this.#withLock(() => {
      const result = recoverProgress(
        this.#storage.getItem(PROGRESS_STORAGE_KEY),
        undefined,
        this.#journeys,
      );
      if (result.status !== 'current') this.#write(result.state);
      return result.state;
    });
  }

  /** Applies `reducer` to the freshest stored progress; writes only when something changed. */
  update(reducer: (state: ProgressState) => ProgressState): Promise<ProgressState> {
    return this.#withLock(() => {
      const current = recoverProgress(
        this.#storage.getItem(PROGRESS_STORAGE_KEY),
        undefined,
        this.#journeys,
      );
      const next = reducer(current.state);
      if (next === current.state && current.status === 'current') return next;
      return this.#write(next);
    });
  }

  /** Starts over with a fresh profile. */
  reset(): Promise<ProgressState> {
    return this.#withLock(() => {
      const state = createInitialProgress();
      state.companions = reconcileEvolution({}, this.#journeys, [], 'historical');
      this.#write(state);
      return state;
    });
  }

  async #withLock(operation: () => ProgressState): Promise<ProgressState> {
    const state = this.#locks
      ? await this.#locks.request(PROGRESS_STORAGE_KEY, operation)
      : operation();
    this.#state.set(state);
    return state;
  }

  #write(state: ProgressState): ProgressState {
    const validated = ProgressStateSchema.parse(state);
    this.#storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(validated));
    return validated;
  }
}
