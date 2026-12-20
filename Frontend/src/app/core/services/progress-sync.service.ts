import { DOCUMENT } from '@angular/common';
import { inject, Injectable, InjectionToken, Injector } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  LOCAL_PROGRESS_KEYS,
  PROGRESS_OWNER_KEY,
  type LocalProgressScope,
  type ProgressDocument,
} from '../domain/saved-progress';
import { isRecord } from './api.service';
import { ProgressApiService } from './progress-api.service';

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

const SCOPES = Object.keys(LOCAL_PROGRESS_KEYS) as LocalProgressScope[];

/**
 * Keeps the two browser-stored kinds of progress (the development lesson and the roleplay) with the account.
 *
 * After sign-in, `hydrate` fills each browser key from the account. Whatever the device held that is not this
 * account's own (progress from before accounts, or left by another account) is removed first: a new account starts
 * from nothing. After that, each write is sent with `push`. Signing out clears the keys (`clear`).
 *
 * The last save wins: two devices open at the same time overwrite each other's document.
 */
@Injectable({ providedIn: 'root' })
export class ProgressSyncService {
  readonly #storage = inject(SYNC_STORAGE);
  // Resolved on first use, so a store that never syncs (a unit test, a signed-out page) needs no HTTP client.
  readonly #injector = inject(Injector);
  #hydrated: { userId: string; done: Promise<void> } | null = null;
  /** Scopes whose saved document this session has seen: only those are written back. */
  readonly #ready = new Set<LocalProgressScope>();
  readonly #sending = new Map<LocalProgressScope, Promise<void>>();
  readonly #waiting = new Map<LocalProgressScope, ProgressDocument>();

  /** Fills the browser keys from `userId`'s account; once per signed-in account. Never rejects. */
  hydrate(userId: string): Promise<void> {
    if (this.#hydrated?.userId !== userId) {
      this.#ready.clear();
      this.#hydrated = { userId, done: this.#hydrate(userId) };
    }
    return this.#hydrated.done;
  }

  /** Sends `state`, just written to the scope's browser key, to the account. */
  push(scope: LocalProgressScope, state: ProgressDocument): void {
    if (!this.#ready.has(scope)) return;
    if (this.#sending.has(scope)) {
      // One request at a time per scope; only the newest document waits.
      this.#waiting.set(scope, state);
      return;
    }
    const sent = this.#send(scope, state).finally(() => {
      this.#sending.delete(scope);
      const next = this.#waiting.get(scope);
      this.#waiting.delete(scope);
      if (next) this.push(scope, next);
    });
    this.#sending.set(scope, sent);
  }

  /** Resolves when nothing is being sent (used before signing out, and by tests). */
  async settled(): Promise<void> {
    while (this.#sending.size) await Promise.all(this.#sending.values());
  }

  /** The account signed out, expired or was deleted: its progress leaves this device. */
  clear(): void {
    this.#hydrated = null;
    this.#ready.clear();
    this.#waiting.clear();
    for (const scope of SCOPES) this.#remove(LOCAL_PROGRESS_KEYS[scope]);
    this.#remove(PROGRESS_OWNER_KEY);
  }

  async #hydrate(userId: string): Promise<void> {
    if (this.#read(PROGRESS_OWNER_KEY) !== userId)
      for (const scope of SCOPES) this.#remove(LOCAL_PROGRESS_KEYS[scope]);
    await Promise.all(SCOPES.map((scope) => this.#hydrateScope(scope)));
    this.#write(PROGRESS_OWNER_KEY, userId);
  }

  async #hydrateScope(scope: LocalProgressScope): Promise<void> {
    const key = LOCAL_PROGRESS_KEYS[scope];
    let saved: ProgressDocument | null;
    try {
      saved = await firstValueFrom(this.#api().load(scope));
    } catch {
      // Unreachable: the device keeps working on what it has, and sends nothing it could overwrite blindly.
      return;
    }
    this.#ready.add(scope);
    if (saved) {
      this.#write(key, JSON.stringify(saved));
      return;
    }
    // This account's own progress that never reached the server (the device was offline when it was made).
    const local = this.#parse(this.#read(key));
    if (local) this.push(scope, local);
  }

  async #send(scope: LocalProgressScope, state: ProgressDocument): Promise<void> {
    try {
      await firstValueFrom(this.#api().save(scope, state));
    } catch {
      // The browser key still holds it; the next write sends the newer document.
    }
  }

  #api(): ProgressApiService {
    return this.#injector.get(ProgressApiService);
  }

  #parse(raw: string | null): ProgressDocument | null {
    if (raw === null) return null;
    try {
      const value: unknown = JSON.parse(raw);
      return isRecord(value) ? value : null;
    } catch {
      return null;
    }
  }

  #read(key: string): string | null {
    try {
      return this.#storage?.getItem(key) ?? null;
    } catch {
      return null;
    }
  }

  #write(key: string, value: string): void {
    try {
      this.#storage?.setItem(key, value);
    } catch {
      /* quota or private mode: the account still has it */
    }
  }

  #remove(key: string): void {
    try {
      this.#storage?.removeItem(key);
    } catch {
      /* private mode */
    }
  }
}
