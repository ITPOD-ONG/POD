import { TestBed } from '@angular/core/testing';
import { map, of, Subject, throwError, type Observable } from 'rxjs';
import {
  ACCOUNT_SETTINGS_KEYS,
  LESSON_PROGRESS_KEY,
  PENDING_PROGRESS_KEYS,
  PROGRESS_OWNER_KEY,
  ROLEPLAY_PROGRESS_KEY,
  type ProgressDocument,
  type ProgressScope,
  type SavedProgress,
} from '../domain/saved-progress';
import { createInitialProgress } from '../domain/progress-state';
import { ApiError } from './api.service';
import { ACCOUNT_CHECK_MIN_MS, ProgressApiService, SAVE_RETRY_MS } from './progress-api.service';
import { PROGRESS_LOCKS, PROGRESS_STORAGE, ProgressStoreService } from './progress-store.service';
import { ProgressSyncService, SYNC_STORAGE } from './progress-sync.service';
import { MemoryStorage } from './testing/memory-storage';

type Account = Partial<Record<ProgressScope, ProgressDocument>>;

/**
 * The sync service on an in-memory device and an in-memory account, which counts the saves of each document and
 * refuses one based on an older revision, as the API does.
 */
function device(
  account: Account = {},
  options: { offline?: boolean; storage?: MemoryStorage } = {},
) {
  // A later visit on the same device is given the storage of the one before.
  const storage = options.storage ?? new MemoryStorage();
  const saves: [ProgressScope, ProgressDocument][] = [];
  /** When set, a save waits until the test completes it. */
  const gate: { pending: Subject<void> | null } = { pending: null };
  const revisions: Partial<Record<ProgressScope, number>> = {};
  for (const scope of Object.keys(account) as ProgressScope[]) revisions[scope] = 1;
  /** The server: reachable or not, and how often each document was read. */
  const server = { offline: options.offline ?? false, loads: 0 };
  /** Another device saves `state` to the account. */
  const otherDevice = (scope: ProgressScope, state: ProgressDocument): void => {
    account[scope] = state;
    revisions[scope] = (revisions[scope] ?? 0) + 1;
  };
  TestBed.configureTestingModule({
    providers: [
      { provide: SYNC_STORAGE, useValue: storage },
      { provide: PROGRESS_STORAGE, useValue: storage },
      { provide: PROGRESS_LOCKS, useValue: null },
      {
        provide: ProgressApiService,
        useValue: {
          load: (scope: ProgressScope): Observable<SavedProgress> => {
            server.loads++;
            return server.offline
              ? throwError(() => new ApiError(0, 'offline'))
              : of({ state: account[scope] ?? null, revision: revisions[scope] ?? 0 });
          },
          save: (
            scope: ProgressScope,
            state: ProgressDocument,
            baseRevision: number,
          ): Observable<number> => {
            if (server.offline) return throwError(() => new ApiError(0, 'offline'));
            if (baseRevision !== (revisions[scope] ?? 0))
              return throwError(() => new ApiError(409, 'stale'));
            saves.push([scope, state]);
            account[scope] = state;
            const revision = (revisions[scope] = baseRevision + 1);
            return gate.pending ? gate.pending.pipe(map(() => revision)) : of(revision);
          },
        },
      },
    ],
  });
  return {
    sync: TestBed.inject(ProgressSyncService),
    storage,
    saves,
    gate,
    account,
    server,
    otherDevice,
  };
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

  it('gives way when another device saved first: the account’s document replaces the device’s copy', async () => {
    const { sync, storage, saves, account, otherDevice } = device({
      lesson: { schemaVersion: 3, xp: 10 },
    });
    const replaced: string[] = [];
    sync.onReplaced((scope) => replaced.push(scope));
    await sync.hydrate('user-1');
    // The learner went on, on a laptop, while this device stayed open with the older progress.
    otherDevice('lesson', { schemaVersion: 3, xp: 90 });

    storage.setItem(LESSON_PROGRESS_KEY, '{"schemaVersion":3,"xp":20}');
    sync.push('lesson', { schemaVersion: 3, xp: 20 });
    await sync.settled();
    // The older copy did not replace the laptop's progress, and the device now holds the account's.
    expect(saves).toEqual([]);
    expect(account.lesson).toEqual({ schemaVersion: 3, xp: 90 });
    expect(stored(storage, LESSON_PROGRESS_KEY)).toEqual({ schemaVersion: 3, xp: 90 });
    expect(replaced).toEqual(['lesson']);

    // From there the device saves again.
    sync.push('lesson', { schemaVersion: 3, xp: 100 });
    await sync.settled();
    expect(account.lesson).toEqual({ schemaVersion: 3, xp: 100 });
  });

  it('reads what another device saved when the page is shown again, at most once per interval', async () => {
    vi.useFakeTimers();
    try {
      const roleplay = { v: 1, done: {} };
      const { sync, storage, server, otherDevice } = device({ roleplay });
      const replaced: string[] = [];
      const stop = sync.onReplaced((scope) => replaced.push(scope));
      await sync.hydrate('user-1');
      const loads = server.loads;

      // Nothing changed: the keys stay as they are, and nobody is told.
      await sync.refresh();
      expect(server.loads).toBe(loads + 2);
      expect(replaced).toEqual([]);

      otherDevice('roleplay', { v: 1, done: { 'mama-manu': { n: 1, at: '2026-12-22' } } });
      // Asked again too soon: no request.
      await sync.refresh();
      expect(server.loads).toBe(loads + 2);
      expect(stored(storage, ROLEPLAY_PROGRESS_KEY)).toEqual(roleplay);

      vi.advanceTimersByTime(ACCOUNT_CHECK_MIN_MS);
      await sync.refresh();
      expect(stored(storage, ROLEPLAY_PROGRESS_KEY)).toEqual({
        v: 1,
        done: { 'mama-manu': { n: 1, at: '2026-12-22' } },
      });
      expect(replaced).toEqual(['roleplay']);

      stop();
      otherDevice('roleplay', { v: 1, done: {} });
      vi.advanceTimersByTime(ACCOUNT_CHECK_MIN_MS);
      await sync.refresh();
      expect(replaced).toEqual(['roleplay']);
    } finally {
      vi.useRealTimers();
    }
  });

  it('reads the account on coming back when it could not be reached at sign-in', async () => {
    const { sync, storage, saves, server } = device(
      { lesson: { schemaVersion: 3, xp: 40 } },
      { offline: true },
    );
    await sync.hydrate('user-1');
    expect(storage.getItem(LESSON_PROGRESS_KEY)).toBeNull();
    server.offline = false;
    await sync.refresh();
    expect(stored(storage, LESSON_PROGRESS_KEY)).toEqual({ schemaVersion: 3, xp: 40 });
    // And from then on the device's writes reach the account.
    sync.push('lesson', { schemaVersion: 3, xp: 50 });
    await sync.settled();
    expect(saves).toEqual([['lesson', { schemaVersion: 3, xp: 50 }]]);
  });

  it('sends a save again when the server could not be reached, and only the newest document', async () => {
    vi.useFakeTimers();
    try {
      const { sync, saves, server } = device();
      await sync.hydrate('user-1');
      server.offline = true;
      sync.push('lesson', { schemaVersion: 3, xp: 1 });
      await sync.settled();
      expect(saves).toEqual([]);

      // Still unreachable at the first new attempt; back before the second.
      await vi.advanceTimersByTimeAsync(SAVE_RETRY_MS[0]);
      await sync.settled();
      expect(saves).toEqual([]);
      server.offline = false;
      await vi.advanceTimersByTimeAsync(SAVE_RETRY_MS[1]);
      await sync.settled();
      expect(saves).toEqual([['lesson', { schemaVersion: 3, xp: 1 }]]);

      // A newer write replaces a document that still waits to be sent again.
      server.offline = true;
      sync.push('lesson', { schemaVersion: 3, xp: 2 });
      await sync.settled();
      server.offline = false;
      sync.push('lesson', { schemaVersion: 3, xp: 3 });
      await sync.settled();
      await vi.advanceTimersByTimeAsync(SAVE_RETRY_MS.at(-1) ?? 0);
      await sync.settled();
      expect(saves.map(([, state]) => state['xp'])).toEqual([1, 3]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('sends nothing again once the account has signed out', async () => {
    vi.useFakeTimers();
    try {
      const { sync, saves, server } = device();
      await sync.hydrate('user-1');
      server.offline = true;
      sync.push('lesson', { schemaVersion: 3, xp: 1 });
      await sync.settled();
      sync.clear();
      server.offline = false;
      await vi.advanceTimersByTimeAsync(SAVE_RETRY_MS.at(-1) ?? 0);
      await sync.settled();
      expect(saves).toEqual([]);
    } finally {
      vi.useRealTimers();
    }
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

describe('ProgressSyncService with no network', () => {
  const owedLesson = (storage: MemoryStorage) => stored(storage, PENDING_PROGRESS_KEYS.lesson);
  const owedRoleplay = (storage: MemoryStorage) => stored(storage, PENDING_PROGRESS_KEYS.roleplay);

  it('marks a key as unsent from the write until the account has it', async () => {
    const { sync, storage, gate } = device({ lesson: { schemaVersion: 3, xp: 10 } });
    await sync.hydrate('user-1');
    expect(owedLesson(storage)).toBeNull();
    gate.pending = new Subject<void>();
    const request = gate.pending;
    sync.push('lesson', { schemaVersion: 3, xp: 20 });
    // On its way: the device says so, with the account and the revision the write was made on.
    expect(owedLesson(storage)).toMatchObject({ v: 1, owner: 'user-1', revision: 1 });
    gate.pending = null;
    request.next();
    request.complete();
    await sync.settled();
    expect(owedLesson(storage)).toBeNull();
  });

  it('sends on the next visit what a visit could not, then forgets that it was unsent', async () => {
    const first = device({ lesson: { schemaVersion: 3, xp: 10 } });
    await first.sync.hydrate('user-1');
    first.server.offline = true;
    first.storage.setItem(LESSON_PROGRESS_KEY, '{"schemaVersion":3,"xp":20}');
    first.sync.push('lesson', { schemaVersion: 3, xp: 20 });
    await first.sync.settled();
    expect(first.saves).toEqual([]);
    expect(owedLesson(first.storage)).toMatchObject({ owner: 'user-1', revision: 1 });
    // The app is closed with no network.
    TestBed.resetTestingModule();

    // The next visit: the account still has what it had, so the device's progress goes on top of it.
    const next = device({ lesson: { schemaVersion: 3, xp: 10 } }, { storage: first.storage });
    await next.sync.hydrate('user-1');
    await next.sync.settled();
    expect(next.saves).toEqual([['lesson', { schemaVersion: 3, xp: 20 }]]);
    expect(stored(next.storage, LESSON_PROGRESS_KEY)).toEqual({ schemaVersion: 3, xp: 20 });
    expect(owedLesson(next.storage)).toBeNull();
  });

  it('keeps the roleplay completions of both when another device saved before the unsent ones arrived', async () => {
    const first = device({ roleplay: { v: 1, done: { market: { n: 1, at: '2026-12-01' } } } });
    await first.sync.hydrate('user-1');
    first.server.offline = true;
    const offline = {
      v: 1,
      done: { market: { n: 2, at: '2026-12-20' }, doctor: { n: 1, at: '2026-12-20' } },
    };
    first.storage.setItem(ROLEPLAY_PROGRESS_KEY, JSON.stringify(offline));
    first.sync.push('roleplay', offline);
    await first.sync.settled();
    TestBed.resetTestingModule();

    const next = device(
      { roleplay: { v: 1, done: { market: { n: 1, at: '2026-12-01' } } } },
      { storage: first.storage },
    );
    next.otherDevice('roleplay', {
      v: 1,
      done: { market: { n: 1, at: '2026-12-01' }, 'mama-manu': { n: 1, at: '2026-12-21' } },
    });
    const replaced: string[] = [];
    next.sync.onReplaced((scope) => replaced.push(scope));
    await next.sync.hydrate('user-1');
    await next.sync.settled();
    const both = {
      v: 1,
      done: {
        market: { n: 2, at: '2026-12-20' },
        'mama-manu': { n: 1, at: '2026-12-21' },
        doctor: { n: 1, at: '2026-12-20' },
      },
    };
    expect(next.account.roleplay).toEqual(both);
    expect(stored(next.storage, ROLEPLAY_PROGRESS_KEY)).toEqual(both);
    expect(replaced).toEqual(['roleplay']);
    expect(owedRoleplay(next.storage)).toBeNull();
  });

  it('keeps the roleplay completions of both when a save is refused, too', async () => {
    const { sync, storage, account, otherDevice } = device({
      roleplay: { v: 1, done: { market: { n: 1, at: '' } } },
    });
    await sync.hydrate('user-1');
    otherDevice('roleplay', { v: 1, done: { market: { n: 1, at: '' }, doctor: { n: 1, at: '' } } });
    sync.push('roleplay', { v: 1, done: { market: { n: 2, at: '' } } });
    await sync.settled();
    const both = { v: 1, done: { market: { n: 2, at: '' }, doctor: { n: 1, at: '' } } };
    expect(account.roleplay).toEqual(both);
    expect(stored(storage, ROLEPLAY_PROGRESS_KEY)).toEqual(both);
    expect(owedRoleplay(storage)).toBeNull();
  });

  it('lets the account’s development lesson stand when another device saved before the unsent one arrived', async () => {
    const first = device({ lesson: { schemaVersion: 3, xp: 10 } });
    await first.sync.hydrate('user-1');
    first.server.offline = true;
    first.storage.setItem(LESSON_PROGRESS_KEY, '{"schemaVersion":3,"xp":20}');
    first.sync.push('lesson', { schemaVersion: 3, xp: 20 });
    await first.sync.settled();
    TestBed.resetTestingModule();

    const next = device({ lesson: { schemaVersion: 3, xp: 10 } }, { storage: first.storage });
    next.otherDevice('lesson', { schemaVersion: 3, xp: 90 });
    await next.sync.hydrate('user-1');
    await next.sync.settled();
    expect(next.saves).toEqual([]);
    expect(stored(next.storage, LESSON_PROGRESS_KEY)).toEqual({ schemaVersion: 3, xp: 90 });
    expect(owedLesson(next.storage)).toBeNull();
  });

  it('sends what waits as soon as the network is back', async () => {
    vi.useFakeTimers();
    try {
      const { sync, saves, server, storage } = device();
      await sync.hydrate('user-1');
      server.offline = true;
      sync.push('lesson', { schemaVersion: 3, xp: 5 });
      await sync.settled();
      expect(saves).toEqual([]);
      server.offline = false;
      // No waiting for the next attempt.
      window.dispatchEvent(new Event('online'));
      await sync.settled();
      expect(saves).toEqual([['lesson', { schemaVersion: 3, xp: 5 }]]);
      expect(owedLesson(storage)).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('remembers a write made while the account could not be read, and settles it when it can', async () => {
    const { sync, storage, saves, server } = device({}, { offline: true });
    storage.setItem(PROGRESS_OWNER_KEY, 'user-1');
    await sync.hydrate('user-1');
    storage.setItem(ROLEPLAY_PROGRESS_KEY, '{"v":1,"done":{"market":{"n":1,"at":""}}}');
    sync.push('roleplay', { v: 1, done: { market: { n: 1, at: '' } } });
    expect(owedRoleplay(storage)).toMatchObject({ owner: 'user-1', revision: null });
    server.offline = false;
    await sync.refresh();
    await sync.settled();
    expect(saves).toEqual([['roleplay', { v: 1, done: { market: { n: 1, at: '' } } }]]);
    expect(owedRoleplay(storage)).toBeNull();
  });

  it('sends what was written after a start with no network, on top of what the key was last filled from', async () => {
    // A visit online: the key is filled from the account, and the device is known to hold this account's progress.
    const online = device({ lesson: { schemaVersion: 3, xp: 10 } });
    await online.sync.hydrate('user-1');
    expect(online.sync.owner()).toBe('user-1');
    TestBed.resetTestingModule();

    // The app opens with no network: the account cannot be read, and the lesson is played from the key.
    const offline = device(
      { lesson: { schemaVersion: 3, xp: 10 } },
      { storage: online.storage, offline: true },
    );
    await offline.sync.hydrate('user-1');
    offline.storage.setItem(LESSON_PROGRESS_KEY, '{"schemaVersion":3,"xp":40}');
    offline.sync.push('lesson', { schemaVersion: 3, xp: 40 });
    expect(owedLesson(offline.storage)).toMatchObject({ owner: 'user-1', revision: 1 });

    // The network returns: the account has not moved since the key was filled, so the lesson goes on top of it.
    offline.server.offline = false;
    await offline.sync.refresh();
    await offline.sync.settled();
    expect(offline.saves).toEqual([['lesson', { schemaVersion: 3, xp: 40 }]]);
    expect(stored(offline.storage, LESSON_PROGRESS_KEY)).toEqual({ schemaVersion: 3, xp: 40 });
    expect(owedLesson(offline.storage)).toBeNull();
  });

  it('removes what was unsent, and the account’s settings, from the device at sign-out', async () => {
    const { sync, storage, server } = device();
    await sync.hydrate('user-1');
    server.offline = true;
    sync.push('lesson', { schemaVersion: 3, xp: 5 });
    await sync.settled();
    storage.setItem(PENDING_PROGRESS_KEYS.map, '{"v":1,"owner":"user-1"}');
    for (const key of ACCOUNT_SETTINGS_KEYS) storage.setItem(key, 'x');
    sync.clear();
    for (const key of [...Object.values(PENDING_PROGRESS_KEYS), ...ACCOUNT_SETTINGS_KEYS])
      expect(storage.getItem(key)).toBeNull();
  });

  it('drops what another account left unsent, and leaves the device’s settings to the account that arrives', async () => {
    const { sync, storage, saves } = device();
    storage.setItem(PROGRESS_OWNER_KEY, 'user-1');
    storage.setItem(LESSON_PROGRESS_KEY, '{"schemaVersion":3,"xp":900}');
    storage.setItem(PENDING_PROGRESS_KEYS.lesson, '{"v":1,"owner":"user-1","revision":4}');
    storage.setItem(PENDING_PROGRESS_KEYS.map, '{"v":1,"owner":"user-1","revision":2}');
    for (const key of ACCOUNT_SETTINGS_KEYS) storage.setItem(key, 'x');
    await sync.hydrate('user-2');
    await sync.settled();
    expect(saves).toEqual([]);
    expect(storage.getItem(PENDING_PROGRESS_KEYS.lesson)).toBeNull();
    expect(storage.getItem(PENDING_PROGRESS_KEYS.map)).toBeNull();
    // The settings keys are filled from the account when the map opens (a map test may also have set them).
    for (const key of ACCOUNT_SETTINGS_KEYS) expect(storage.getItem(key)).toBe('x');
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

  it('shows what another device saved once the account’s document replaced the key', async () => {
    const saved = createInitialProgress(new Date('2026-12-19T08:00:00Z'));
    const { sync, otherDevice } = device({ lesson: saved });
    await sync.hydrate('user-1');
    const store = TestBed.inject(ProgressStoreService);
    await store.load();
    expect(store.state()?.learning.xp).toBe(saved.learning.xp);

    otherDevice('lesson', { ...saved, learning: { ...saved.learning, xp: 75 } });
    await sync.refresh();
    await Promise.resolve();
    expect(store.state()?.learning.xp).toBe(75);
    // A write made now builds on the other device's progress instead of replacing it.
    await store.update((state) => ({
      ...state,
      learning: { ...state.learning, xp: state.learning.xp + 5 },
    }));
    await sync.settled();
    expect((await TestBed.inject(ProgressStoreService).load()).learning.xp).toBe(80);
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
