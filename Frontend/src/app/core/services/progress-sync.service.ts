import { DOCUMENT } from '@angular/common';
import { inject, Injectable, Injector } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  LOCAL_PROGRESS_KEYS,
  PROGRESS_OWNER_KEY,
  type LocalProgressScope,
  type ProgressDocument,
  type SavedProgress,
} from '../domain/saved-progress';
import { mergeRoleplayProgress } from '../domain/roleplay-progress';
import { isRecord } from './api.service';
import { PendingProgressService } from './pending-progress.service';
import { SYNC_STORAGE } from './sync-storage';
import {
  ACCOUNT_CHECK_MIN_MS,
  isStaleSave,
  isTransientFailure,
  ProgressApiService,
  saveRetryDelay,
} from './progress-api.service';

export { SYNC_STORAGE, type SyncStorage } from './sync-storage';

const SCOPES = Object.keys(LOCAL_PROGRESS_KEYS) as LocalProgressScope[];

/**
 * Keeps the two browser-stored kinds of progress (the development lesson and the roleplay) with the account.
 *
 * After sign-in, `hydrate` fills each browser key from the account. Whatever the device held that is not this
 * account's own (progress from before accounts, or left by another account) is removed first: a new account starts
 * from nothing. After that, each write is sent with `push`. Signing out clears the keys (`clear`).
 *
 * The account's document is the truth (D-040). Each save says which revision of it this device last saw; when
 * another device saved since, the account refuses the save. Coming back to the page (`refresh`) reads what another
 * device saved meanwhile.
 *
 * With no network the learner goes on (D-041): the browser keys hold the progress, and a small record says that a
 * key has not reached the account yet (PendingProgressService). It is sent again with growing pauses, at once when
 * the network returns, and on the next visit if the page was closed first; the record is removed when the account
 * has it. If the account moved on meanwhile, the roleplay's completions from both are kept, and for the
 * development lesson the account's document replaces the device's.
 */
@Injectable({ providedIn: 'root' })
export class ProgressSyncService {
  readonly #storage = inject(SYNC_STORAGE);
  readonly #pending = inject(PendingProgressService);
  // Resolved on first use, so a store that never syncs (a unit test, a signed-out page) needs no HTTP client.
  readonly #injector = inject(Injector);
  #hydrated: { userId: string; done: Promise<void> } | null = null;
  /** Counts the accounts this device has held: an answer that arrives after its account left is dropped. */
  #epoch = 0;
  /** Scopes whose saved document this session has seen: only those are written back. */
  readonly #ready = new Set<LocalProgressScope>();
  /** The revision of the account's document that each browser key holds. */
  readonly #revisions = new Map<LocalProgressScope, number>();
  readonly #sending = new Map<LocalProgressScope, Promise<void>>();
  readonly #waiting = new Map<LocalProgressScope, ProgressDocument>();
  /** Documents the server could not be reached for, the timers that send them again, and the failures so far. */
  readonly #unsent = new Map<LocalProgressScope, ProgressDocument>();
  readonly #retries = new Map<LocalProgressScope, ReturnType<typeof setTimeout>>();
  readonly #failures = new Map<LocalProgressScope, number>();
  readonly #listeners = new Set<(scope: LocalProgressScope) => void>();
  #refreshedAt = Number.NEGATIVE_INFINITY;
  #refreshing: Promise<void> | null = null;

  constructor() {
    // Back on this page, or back on the network: what waits is sent now, and another device may have saved since.
    // Never removed: the service lives as long as the app.
    const document = inject(DOCUMENT);
    const back = (): void => {
      this.#sendUnsent();
      void this.refresh();
    };
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) back();
    });
    document.defaultView?.addEventListener('online', back);
  }

  /** Fills the browser keys from `userId`'s account; once per signed-in account. Never rejects. */
  hydrate(userId: string): Promise<void> {
    if (this.#hydrated?.userId !== userId) {
      this.#reset();
      this.#hydrated = { userId, done: this.#hydrate(userId) };
    }
    return this.#hydrated.done;
  }

  /** Sends `state`, just written to the scope's browser key, to the account. */
  push(scope: LocalProgressScope, state: ProgressDocument): void {
    this.#owe(scope);
    if (!this.#ready.has(scope)) return;
    // Newer than a document that still waited to be sent again.
    this.#forget(scope);
    if (this.#sending.has(scope)) {
      // One request at a time per scope; only the newest document waits.
      this.#waiting.set(scope, state);
      return;
    }
    const sent = this.#send(scope, state, this.#epoch).finally(() => {
      this.#sending.delete(scope);
      const next = this.#waiting.get(scope);
      this.#waiting.delete(scope);
      if (next) this.push(scope, next);
    });
    this.#sending.set(scope, sent);
  }

  /**
   * The id of the account whose progress this device holds (it signed in here and has not signed out), or null.
   * With no network it is all the device knows of who is signed in (D-042).
   */
  owner(): string | null {
    return this.#read(PROGRESS_OWNER_KEY);
  }

  /** Resolves when nothing is being sent (used before signing out, and by tests). */
  async settled(): Promise<void> {
    while (this.#sending.size) await Promise.all(this.#sending.values());
  }

  /**
   * Reads what another device saved since this one last looked, and puts it in the browser keys. Asked when the
   * page is shown again; at most once per ACCOUNT_CHECK_MIN_MS. A scope the account could not be read for at
   * sign-in is read now. Never rejects.
   */
  refresh(): Promise<void> {
    const account = this.#hydrated;
    if (!account) return Promise.resolve();
    if (this.#refreshing) return this.#refreshing;
    const now = Date.now();
    if (now - this.#refreshedAt < ACCOUNT_CHECK_MIN_MS) return Promise.resolve();
    this.#refreshedAt = now;
    const epoch = this.#epoch;
    this.#refreshing = account.done
      .then(() => Promise.all(SCOPES.map((scope) => this.#refreshScope(scope, epoch))))
      .then(() => undefined)
      .finally(() => {
        this.#refreshing = null;
      });
    return this.#refreshing;
  }

  /**
   * Tells `listener` when the account's document replaced a browser key after sign-in (another device had saved):
   * whoever shows that key reads it again. Returns the function that stops it.
   */
  onReplaced(listener: (scope: LocalProgressScope) => void): () => void {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  }

  /** The account signed out, expired or was deleted: its progress leaves this device. */
  clear(): void {
    this.#hydrated = null;
    this.#reset();
    for (const scope of SCOPES) this.#remove(LOCAL_PROGRESS_KEYS[scope]);
    this.#remove(PROGRESS_OWNER_KEY);
    // What was not sent yet, and the settings that belonged to the account, leave the device with it.
    this.#pending.clear();
  }

  /** Nothing of the account before is known, waits or is sent again. */
  #reset(): void {
    this.#epoch++;
    this.#ready.clear();
    this.#revisions.clear();
    this.#waiting.clear();
    this.#failures.clear();
    this.#refreshedAt = Number.NEGATIVE_INFINITY;
    for (const scope of SCOPES) this.#forget(scope);
  }

  async #hydrate(userId: string): Promise<void> {
    const epoch = this.#epoch;
    if (this.#read(PROGRESS_OWNER_KEY) !== userId) {
      for (const scope of SCOPES) this.#remove(LOCAL_PROGRESS_KEYS[scope]);
      this.#pending.removeAll();
    }
    await Promise.all(SCOPES.map((scope) => this.#hydrateScope(scope, epoch)));
    if (epoch === this.#epoch) this.#write(PROGRESS_OWNER_KEY, userId);
  }

  async #hydrateScope(scope: LocalProgressScope, epoch: number): Promise<void> {
    const saved = await this.#load(scope);
    // Unreachable: the device keeps working on what it has, and sends nothing it could overwrite blindly.
    if (!saved || epoch !== this.#epoch) return;
    this.#ready.add(scope);
    this.#setRevision(scope, saved.revision);
    const key = LOCAL_PROGRESS_KEYS[scope],
      local = this.#parse(this.#read(key)),
      owner = this.#hydrated?.userId,
      owed = owner ? this.#pending.read(scope, owner) : null;
    if (owed && local) {
      // Writes of an earlier visit that never reached the account (no network then, or the page closed first).
      if (!saved.state || owed.revision === saved.revision) this.push(scope, local);
      else this.#meet(scope, saved, local);
      return;
    }
    if (owed) this.#pending.remove(scope);
    if (saved.state) {
      this.#write(key, JSON.stringify(saved.state));
      return;
    }
    // This account's own progress that never reached the server (the device was offline when it was made).
    if (local) this.push(scope, local);
  }

  async #refreshScope(scope: LocalProgressScope, epoch: number): Promise<void> {
    if (!this.#ready.has(scope)) {
      const key = LOCAL_PROGRESS_KEYS[scope];
      const before = this.#read(key);
      await this.#hydrateScope(scope, epoch);
      if (epoch === this.#epoch && this.#read(key) !== before) this.#replaced(scope);
      return;
    }
    // A save of this device's own is under way or waits: its answer tells whether the account moved on.
    if (this.#busy(scope)) return;
    const saved = await this.#load(scope);
    if (!saved || epoch !== this.#epoch || this.#busy(scope)) return;
    // Revisions only grow: an answer that is not ahead was overtaken by a save of this device's own.
    if (saved.revision > (this.#revisions.get(scope) ?? 0)) this.#take(scope, saved);
  }

  async #send(scope: LocalProgressScope, state: ProgressDocument, epoch: number): Promise<void> {
    try {
      const revision = await firstValueFrom(
        this.#api().save(scope, state, this.#revisions.get(scope) ?? 0),
      );
      if (epoch !== this.#epoch) return;
      this.#setRevision(scope, revision);
      this.#failures.delete(scope);
      // The account has it. A newer write that waits is owed afresh when it is pushed, on top of this revision.
      this.#pending.remove(scope);
    } catch (error) {
      if (epoch !== this.#epoch) return;
      if (isStaleSave(error)) {
        // Another device saved first: what this device wrote was made on top of an older document.
        const saved = await this.#load(scope);
        if (saved && epoch === this.#epoch)
          this.#meet(scope, saved, this.#waiting.get(scope) ?? state);
      } else if (isTransientFailure(error) && !this.#waiting.has(scope))
        this.#sendLater(scope, state);
      // Anything else (the session ended, the document was refused): the browser key still holds it.
    }
  }

  /**
   * The account moved on while the device held unsent writes (`local`). The roleplay's completions from both are
   * kept and sent; for the development lesson, whose progress cannot be put together safely, the account's
   * document replaces the device's.
   */
  #meet(scope: LocalProgressScope, saved: SavedProgress, local: ProgressDocument): void {
    const owner = this.#hydrated?.userId;
    if (scope !== 'roleplay' || !saved.state || !owner) {
      this.#take(scope, saved);
      return;
    }
    const merged = mergeRoleplayProgress(saved.state, local);
    this.#setRevision(scope, saved.revision);
    this.#waiting.delete(scope);
    this.#forget(scope);
    this.#write(LOCAL_PROGRESS_KEYS[scope], JSON.stringify(merged));
    this.#pending.write(scope, { owner, revision: saved.revision, base: null, state: null });
    this.#replaced(scope);
    this.push(scope, merged);
  }

  /** The account's document replaces the device's copy, with whatever of it still waited to be sent. */
  #take(scope: LocalProgressScope, saved: SavedProgress): void {
    this.#setRevision(scope, saved.revision);
    this.#waiting.delete(scope);
    this.#forget(scope);
    this.#failures.delete(scope);
    this.#pending.remove(scope);
    const key = LOCAL_PROGRESS_KEYS[scope];
    if (saved.state) this.#write(key, JSON.stringify(saved.state));
    else this.#remove(key);
    this.#replaced(scope);
  }

  #replaced(scope: LocalProgressScope): void {
    for (const listener of this.#listeners) listener(scope);
  }

  /** The server could not be reached: the document is sent again later, unless a newer one is pushed first. */
  #sendLater(scope: LocalProgressScope, state: ProgressDocument): void {
    const failures = (this.#failures.get(scope) ?? 0) + 1;
    this.#failures.set(scope, failures);
    this.#unsent.set(scope, state);
    this.#retries.set(
      scope,
      setTimeout(() => {
        const unsent = this.#unsent.get(scope);
        if (unsent) this.push(scope, unsent);
      }, saveRetryDelay(failures)),
    );
  }

  /**
   * The scope's browser key now holds something the account does not: a record says so until it is sent, so the
   * next visit sends it if this one cannot. The record keeps the revision the first unsent write was made on.
   */
  #owe(scope: LocalProgressScope): void {
    const owner = this.#hydrated?.userId;
    if (!owner || this.#pending.has(scope, owner)) return;
    this.#pending.write(scope, {
      owner,
      // The account was read in this visit, or (the app opened with no network) in the one that last filled the key.
      revision: this.#ready.has(scope)
        ? (this.#revisions.get(scope) ?? 0)
        : this.#pending.syncedRevision(scope, owner),
      base: null,
      state: null,
    });
  }

  /** The browser key holds the account's document at `revision`; the device remembers it for a start offline. */
  #setRevision(scope: LocalProgressScope, revision: number): void {
    this.#revisions.set(scope, revision);
    const owner = this.#hydrated?.userId;
    if (owner) this.#pending.keepSyncedRevision(scope, owner, revision);
  }

  /** The network is back, or the page is shown again: what waited for a later attempt is sent now. */
  #sendUnsent(): void {
    for (const [scope, state] of [...this.#unsent]) this.push(scope, state);
  }

  #forget(scope: LocalProgressScope): void {
    clearTimeout(this.#retries.get(scope));
    this.#retries.delete(scope);
    this.#unsent.delete(scope);
  }

  #busy(scope: LocalProgressScope): boolean {
    return this.#sending.has(scope) || this.#unsent.has(scope);
  }

  /** The account's document in `scope`, or null when the server could not be reached. */
  async #load(scope: LocalProgressScope): Promise<SavedProgress | null> {
    try {
      return await firstValueFrom(this.#api().load(scope));
    } catch {
      return null;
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
