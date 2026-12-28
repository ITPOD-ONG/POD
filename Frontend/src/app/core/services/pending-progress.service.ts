import { inject, Injectable } from '@angular/core';
import {
  ACCOUNT_SETTINGS_KEYS,
  MAP_GREETED_KEY,
  MAP_SNAPSHOT_KEY,
  PENDING_PROGRESS_KEYS,
  PENDING_PROGRESS_VERSION,
  PROGRESS_SCOPES,
  SYNCED_REVISIONS_KEY,
  type LocalProgressScope,
  type PendingProgress,
  type ProgressDocument,
  type ProgressScope,
  type SavedProgress,
} from '../domain/saved-progress';
import { isRecord } from './api.service';
import { SYNC_STORAGE } from './sync-storage';

/**
 * What this device still has to send to the account (D-041), one record per area in browser storage. A record is
 * written when something changes and removed once the account has it, so progress made with no network is kept
 * until it can be sent, and no longer. Where storage is unavailable (private mode) nothing is kept: the progress
 * then lives only as long as the page.
 *
 * It also keeps what the app needs to open with no network (D-042): the map's last known account document, and
 * the revisions the two browser keys were last filled or saved at.
 */
@Injectable({ providedIn: 'root' })
export class PendingProgressService {
  readonly #storage = inject(SYNC_STORAGE);

  /** What `owner`'s account is still owed in `scope`, or null: nothing, unreadable, or another account's. */
  read(scope: ProgressScope, owner: string): PendingProgress | null {
    const raw = this.#record(PENDING_PROGRESS_KEYS[scope], owner);
    if (!raw) return null;
    const { revision, base, state } = raw;
    return {
      owner,
      revision: typeof revision === 'number' && Number.isInteger(revision) ? revision : null,
      base: isRecord(base) ? base : null,
      state: isRecord(state) ? state : null,
    };
  }

  /** Whether anything is still owed to `owner`'s account in `scope`. */
  has(scope: ProgressScope, owner: string): boolean {
    return this.read(scope, owner) !== null;
  }

  write(scope: ProgressScope, pending: PendingProgress): void {
    this.#write(PENDING_PROGRESS_KEYS[scope], pending);
  }

  /** The account has it: the device's copy is no longer needed. */
  remove(scope: ProgressScope): void {
    this.#remove(PENDING_PROGRESS_KEYS[scope]);
  }

  /**
   * The map document `owner`'s account had when this device last read or saved it, with its revision (state null
   * at revision 0: the account had saved nothing); null when the device holds none for this account.
   */
  mapSnapshot(owner: string): SavedProgress | null {
    const raw = this.#record(MAP_SNAPSHOT_KEY, owner);
    const revision = raw?.['revision'];
    if (!raw || typeof revision !== 'number' || !Number.isInteger(revision) || revision < 0)
      return null;
    const state = raw['state'];
    return { state: isRecord(state) ? state : null, revision };
  }

  /** The account's map document is known (read, saved or taken over): the device keeps it to start from. */
  keepMapSnapshot(owner: string, revision: number, state: ProgressDocument | null): void {
    this.#write(MAP_SNAPSHOT_KEY, { owner, revision, state });
  }

  /** The revision of `owner`'s document that the scope's browser key was last filled or saved at, if known. */
  syncedRevision(scope: LocalProgressScope, owner: string): number | null {
    const revision = this.#record(SYNCED_REVISIONS_KEY, owner)?.[scope];
    return typeof revision === 'number' && Number.isInteger(revision) && revision >= 0
      ? revision
      : null;
  }

  keepSyncedRevision(scope: LocalProgressScope, owner: string, revision: number): void {
    this.#write(SYNCED_REVISIONS_KEY, {
      ...this.#record(SYNCED_REVISIONS_KEY, owner),
      owner,
      [scope]: revision,
    });
  }

  /**
   * Another account arrived on the device, and none of this is its own: what was owed, and what the account before
   * could have started from, is removed.
   */
  removeAll(): void {
    for (const scope of PROGRESS_SCOPES) this.remove(scope);
    this.#remove(MAP_SNAPSHOT_KEY);
    this.#remove(SYNCED_REVISIONS_KEY);
  }

  /**
   * The account left this device (signed out, expired, deleted): what was still owed, and the settings that
   * belonged to it, leave the device with it; so does the day the map last greeted it (D-054), and the next
   * account is greeted.
   */
  clear(): void {
    this.removeAll();
    for (const key of ACCOUNT_SETTINGS_KEYS) this.#remove(key);
    this.#remove(MAP_GREETED_KEY);
  }

  /** The record under `key` if it is `owner`'s and in this version's format. */
  #record(key: string, owner: string): Record<string, unknown> | null {
    let raw: unknown;
    try {
      raw = JSON.parse(this.#storage?.getItem(key) ?? 'null');
    } catch {
      return null;
    }
    return isRecord(raw) && raw['v'] === PENDING_PROGRESS_VERSION && raw['owner'] === owner
      ? raw
      : null;
  }

  #write(key: string, record: Record<string, unknown>): void {
    try {
      this.#storage?.setItem(key, JSON.stringify({ ...record, v: PENDING_PROGRESS_VERSION }));
    } catch {
      /* quota or private mode: the page still holds it and keeps trying to send it */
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
