import { TestBed } from '@angular/core/testing';
import {
  ACCOUNT_SETTINGS_KEYS,
  MAP_GREETED_KEY,
  MAP_SNAPSHOT_KEY,
  PENDING_PROGRESS_KEYS,
  PROGRESS_SCOPES,
  SYNCED_REVISIONS_KEY,
} from '../domain/saved-progress';
import { PendingProgressService } from './pending-progress.service';
import { SYNC_STORAGE } from './sync-storage';
import { MemoryStorage } from './testing/memory-storage';

function make(storage: MemoryStorage | null = new MemoryStorage()) {
  TestBed.configureTestingModule({ providers: [{ provide: SYNC_STORAGE, useValue: storage }] });
  return { pending: TestBed.inject(PendingProgressService), storage };
}

describe('PendingProgressService', () => {
  const owed = { owner: 'user-1', revision: 3, base: { v: 1, xp: 10 }, state: { v: 1, xp: 40 } };

  it('keeps what an account is owed until it is removed', () => {
    const { pending, storage } = make();
    expect(pending.read('map', 'user-1')).toBeNull();
    pending.write('map', owed);
    expect(pending.read('map', 'user-1')).toEqual(owed);
    expect(pending.has('map', 'user-1')).toBe(true);
    expect(pending.has('lesson', 'user-1')).toBe(false);
    pending.remove('map');
    expect(storage?.getItem(PENDING_PROGRESS_KEYS.map)).toBeNull();
  });

  it('gives one account nothing of another’s, and nothing it cannot read', () => {
    const { pending, storage } = make();
    pending.write('map', owed);
    expect(pending.read('map', 'user-2')).toBeNull();
    for (const raw of ['not json', '[1]', '{"v":2,"owner":"user-1"}', '{"owner":"user-1"}']) {
      storage?.setItem(PENDING_PROGRESS_KEYS.lesson, raw);
      expect(pending.read('lesson', 'user-1')).toBeNull();
    }
    // A record that only marks a browser key as unsent: no documents, and a revision that may be unknown.
    storage?.setItem(PENDING_PROGRESS_KEYS.lesson, '{"v":1,"owner":"user-1","revision":"3"}');
    expect(pending.read('lesson', 'user-1')).toEqual({
      owner: 'user-1',
      revision: null,
      base: null,
      state: null,
    });
  });

  it('removes what was owed, and with the account its settings too', () => {
    const { pending, storage } = make();
    for (const scope of PROGRESS_SCOPES) pending.write(scope, owed);
    for (const key of ACCOUNT_SETTINGS_KEYS) storage?.setItem(key, 'x');
    storage?.setItem(MAP_GREETED_KEY, '2026-12-28');
    pending.removeAll();
    for (const scope of PROGRESS_SCOPES)
      expect(storage?.getItem(PENDING_PROGRESS_KEYS[scope])).toBeNull();
    for (const key of ACCOUNT_SETTINGS_KEYS) expect(storage?.getItem(key)).toBe('x');
    // the day the map greeted on (D-054) stays while the account does: a device's first visit must not lose it
    expect(storage?.getItem(MAP_GREETED_KEY)).toBe('2026-12-28');

    pending.write('map', owed);
    pending.clear();
    expect(storage?.getItem(PENDING_PROGRESS_KEYS.map)).toBeNull();
    for (const key of ACCOUNT_SETTINGS_KEYS) expect(storage?.getItem(key)).toBeNull();
    // it leaves with the account, so the next one is greeted
    expect(storage?.getItem(MAP_GREETED_KEY)).toBeNull();
  });

  it('keeps the map document the account had, to start from with no network', () => {
    const { pending } = make();
    expect(pending.mapSnapshot('user-1')).toBeNull();
    pending.keepMapSnapshot('user-1', 4, { v: 1, xp: 90 });
    expect(pending.mapSnapshot('user-1')).toEqual({ state: { v: 1, xp: 90 }, revision: 4 });
    expect(pending.mapSnapshot('user-2')).toBeNull();
    // An account that has saved nothing yet: known, at revision 0.
    pending.keepMapSnapshot('user-1', 0, null);
    expect(pending.mapSnapshot('user-1')).toEqual({ state: null, revision: 0 });
  });

  it('remembers the revision each browser key was last filled or saved at', () => {
    const { pending } = make();
    expect(pending.syncedRevision('lesson', 'user-1')).toBeNull();
    pending.keepSyncedRevision('lesson', 'user-1', 3);
    pending.keepSyncedRevision('roleplay', 'user-1', 7);
    pending.keepSyncedRevision('lesson', 'user-1', 4);
    expect(pending.syncedRevision('lesson', 'user-1')).toBe(4);
    expect(pending.syncedRevision('roleplay', 'user-1')).toBe(7);
    expect(pending.syncedRevision('lesson', 'user-2')).toBeNull();
    // Another account's revisions are not carried over.
    pending.keepSyncedRevision('lesson', 'user-2', 1);
    expect(pending.syncedRevision('roleplay', 'user-2')).toBeNull();
  });

  it('removes what an account could have started from when it leaves or another arrives', () => {
    const { pending, storage } = make();
    pending.keepMapSnapshot('user-1', 4, { v: 1 });
    pending.keepSyncedRevision('lesson', 'user-1', 3);
    pending.removeAll();
    expect(storage?.getItem(MAP_SNAPSHOT_KEY)).toBeNull();
    expect(storage?.getItem(SYNCED_REVISIONS_KEY)).toBeNull();
  });

  it('keeps nothing where the browser gives no storage', () => {
    const { pending } = make(null);
    pending.write('map', owed);
    expect(pending.read('map', 'user-1')).toBeNull();
    pending.clear();
  });
});
