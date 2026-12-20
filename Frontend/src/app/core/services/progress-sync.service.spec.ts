import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError, type Observable } from 'rxjs';
import {
  LESSON_PROGRESS_KEY,
  PROGRESS_OWNER_KEY,
  ROLEPLAY_PROGRESS_KEY,
  type ProgressDocument,
  type ProgressScope,
} from '../domain/saved-progress';
import { createInitialProgress } from '../domain/progress-state';
import { ProgressApiService } from './progress-api.service';
import { PROGRESS_LOCKS, PROGRESS_STORAGE, ProgressStoreService } from './progress-store.service';
import { ProgressSyncService, SYNC_STORAGE } from './progress-sync.service';
import { MemoryStorage } from './testing/memory-storage';

type Account = Partial<Record<ProgressScope, ProgressDocument>>;

/** The sync service on an in-memory device and an in-memory account. */
function device(account: Account = {}, options: { offline?: boolean } = {}) {
  const storage = new MemoryStorage();
  const saves: [ProgressScope, ProgressDocument][] = [];
  /** When set, a save waits until the test completes it. */
  const gate: { pending: Subject<void> | null } = { pending: null };
  TestBed.configureTestingModule({
    providers: [
      { provide: SYNC_STORAGE, useValue: storage },
      { provide: PROGRESS_STORAGE, useValue: storage },
      { provide: PROGRESS_LOCKS, useValue: null },
      {
        provide: ProgressApiService,
        useValue: {
          load: (scope: ProgressScope): Observable<ProgressDocument | null> =>
            options.offline ? throwError(() => new Error('offline')) : of(account[scope] ?? null),
          save: (scope: ProgressScope, state: ProgressDocument): Observable<void> => {
            saves.push([scope, state]);
            account[scope] = state;
            return gate.pending ?? of(undefined);
          },
        },
      },
    ],
  });
  return { sync: TestBed.inject(ProgressSyncService), storage, saves, gate, account };
}

const stored = (storage: MemoryStorage, key: string): unknown =>
  JSON.parse(storage.getItem(key) ?? 'null');

describe('ProgressSyncService', () => {
  it('fills the browser keys from the account after sign-in', async () => {
    const lesson = { schemaVersion: 3, learning: { xp: 40 } };
    const roleplay = { v: 1, done: { 'mama-manu': { n: 2, at: '2026-12-19' } } };
    const { sync, storage, saves } = device({ lesson, roleplay });
    await sync.hydrate('user-1');
    expect(stored(storage, LESSON_PROGRESS_KEY)).toEqual(lesson);
    expect(stored(storage, ROLEPLAY_PROGRESS_KEY)).toEqual(roleplay);
    expect(storage.getItem(PROGRESS_OWNER_KEY)).toBe('user-1');
    expect(saves).toEqual([]);
  });

  it('replaces what the device held with what the account saved', async () => {
    const { sync, storage } = device({ lesson: { schemaVersion: 3, from: 'account' } });
    storage.setItem(LESSON_PROGRESS_KEY, '{"schemaVersion":3,"from":"device"}');
    await sync.hydrate('user-1');
    expect(stored(storage, LESSON_PROGRESS_KEY)).toEqual({ schemaVersion: 3, from: 'account' });
  });

  it('starts a new account from nothing: progress from before accounts is removed, not adopted', async () => {
    const { sync, storage, saves } = device();
    storage.setItem(LESSON_PROGRESS_KEY, '{"schemaVersion":3,"learning":{"xp":25}}');
    storage.setItem(ROLEPLAY_PROGRESS_KEY, '{"v":1,"done":{"mama-manu":{"n":1,"at":""}}}');
    await sync.hydrate('user-1');
    await sync.settled();
    expect(saves).toEqual([]);
    expect(storage.getItem(LESSON_PROGRESS_KEY)).toBeNull();
    expect(storage.getItem(ROLEPLAY_PROGRESS_KEY)).toBeNull();
    expect(storage.getItem(PROGRESS_OWNER_KEY)).toBe('user-1');
  });

  it('sends the account its own progress that never reached the server', async () => {
    const { sync, storage, saves } = device();
    // Made by this account on this device while the server could not be reached.
    storage.setItem(PROGRESS_OWNER_KEY, 'user-1');
    storage.setItem(LESSON_PROGRESS_KEY, '{"schemaVersion":3,"learning":{"xp":25}}');
    await sync.hydrate('user-1');
    await sync.settled();
    expect(saves).toEqual([['lesson', { schemaVersion: 3, learning: { xp: 25 } }]]);
    expect(storage.getItem(LESSON_PROGRESS_KEY)).not.toBeNull();
  });

  it('never shows or saves the progress another account left on the device', async () => {
    const { sync, storage, saves } = device();
    storage.setItem(PROGRESS_OWNER_KEY, 'user-1');
    storage.setItem(LESSON_PROGRESS_KEY, '{"schemaVersion":3,"learning":{"xp":900}}');
    storage.setItem(ROLEPLAY_PROGRESS_KEY, '{"v":1,"done":{}}');
    await sync.hydrate('user-2');
    await sync.settled();
    expect(storage.getItem(LESSON_PROGRESS_KEY)).toBeNull();
    expect(storage.getItem(ROLEPLAY_PROGRESS_KEY)).toBeNull();
    expect(saves).toEqual([]);
    expect(storage.getItem(PROGRESS_OWNER_KEY)).toBe('user-2');
  });

  it('asks the account once per sign-in', async () => {
    const { sync, storage } = device({ lesson: { schemaVersion: 3, xp: 1 } });
    await sync.hydrate('user-1');
    storage.setItem(LESSON_PROGRESS_KEY, '{"schemaVersion":3,"xp":2}');
    await sync.hydrate('user-1');
    // The second call did not overwrite the newer local write.
    expect(stored(storage, LESSON_PROGRESS_KEY)).toEqual({ schemaVersion: 3, xp: 2 });
  });

  it('sends each write to the account, one request at a time, the newest last', async () => {
    const { sync, saves, gate } = device();
    await sync.hydrate('user-1');
    gate.pending = new Subject<void>();
    const first = gate.pending;
    sync.push('lesson', { schemaVersion: 3, xp: 1 });
    sync.push('lesson', { schemaVersion: 3, xp: 2 });
    sync.push('lesson', { schemaVersion: 3, xp: 3 });
    expect(saves).toEqual([['lesson', { schemaVersion: 3, xp: 1 }]]);
    gate.pending = null;
    first.next();
    first.complete();
    await sync.settled();
    // The write in between was superseded.
    expect(saves.map(([, state]) => state['xp'])).toEqual([1, 3]);
  });

  it('sends nothing before the account was read, so it cannot overwrite what it has not seen', () => {
    const { sync, saves } = device();
    sync.push('lesson', { schemaVersion: 3 });
    expect(saves).toEqual([]);
  });

  it('keeps working on the device when the server cannot be reached, without sending blindly', async () => {
    const { sync, storage, saves } = device({}, { offline: true });
    storage.setItem(PROGRESS_OWNER_KEY, 'user-1');
    storage.setItem(LESSON_PROGRESS_KEY, '{"schemaVersion":3,"xp":5}');
    await sync.hydrate('user-1');
    sync.push('lesson', { schemaVersion: 3, xp: 6 });
    await sync.settled();
    expect(saves).toEqual([]);
    expect(stored(storage, LESSON_PROGRESS_KEY)).toEqual({ schemaVersion: 3, xp: 5 });
  });

  it('removes the progress from the device at sign-out and sends nothing afterwards', async () => {
    const { sync, storage, saves } = device({ lesson: { schemaVersion: 3 } });
    await sync.hydrate('user-1');
    sync.clear();
    expect(storage.getItem(LESSON_PROGRESS_KEY)).toBeNull();
    expect(storage.getItem(ROLEPLAY_PROGRESS_KEY)).toBeNull();
    expect(storage.getItem(PROGRESS_OWNER_KEY)).toBeNull();
    sync.push('lesson', { schemaVersion: 3, xp: 9 });
    expect(saves).toEqual([]);
  });

  it('ignores a browser key that does not hold a document', async () => {
    const { sync, storage, saves } = device();
    storage.setItem(PROGRESS_OWNER_KEY, 'user-1');
    storage.setItem(LESSON_PROGRESS_KEY, 'not json');
    storage.setItem(ROLEPLAY_PROGRESS_KEY, '[1,2]');
    await sync.hydrate('user-1');
    await sync.settled();
    expect(saves).toEqual([]);
  });
});

describe('ProgressStoreService with an account', () => {
  it('sends every write of the development lesson to the account', async () => {
    const { sync, saves } = device();
    await sync.hydrate('user-1');
    const store = TestBed.inject(ProgressStoreService);
    await store.load();
    await store.update((state) => ({ ...state, learning: { ...state.learning, xp: 15 } }));
    await sync.settled();
    expect(saves.at(-1)?.[0]).toBe('lesson');
    expect(saves.at(-1)?.[1]).toMatchObject({ schemaVersion: 3, learning: { xp: 15 } });
  });

  it('continues from the progress the account saved on another device', async () => {
    const saved = createInitialProgress(new Date('2026-12-19T08:00:00Z'));
    const { sync } = device({
      lesson: { ...saved, learning: { ...saved.learning, xp: 120 } },
    });
    await sync.hydrate('user-1');
    const state = await TestBed.inject(ProgressStoreService).load();
    expect(state.learning.xp).toBe(120);
  });
});
