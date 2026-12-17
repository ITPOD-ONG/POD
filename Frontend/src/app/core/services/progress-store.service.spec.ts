import { TestBed } from '@angular/core/testing';
import type { CompanionJourney } from '../domain/companion-evolution';
import { bindRoZeroCompanionJourney } from '../domain/companion-journeys';
import { createInitialProgress } from '../domain/progress-state';
import {
  COMPANION_JOURNEYS,
  PROGRESS_LOCKS,
  PROGRESS_STORAGE,
  PROGRESS_STORAGE_KEY,
  ProgressStoreService,
  type ProgressLocks,
  type ProgressStorage,
} from './progress-store.service';

// Ported from the former src/storage/progress-store.test.ts, plus the Web Lock and signal behaviour.

class MemoryStorage implements ProgressStorage {
  readonly #values = new Map<string, string>();
  getItem(key: string) {
    return this.#values.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.#values.set(key, value);
  }
  removeItem(key: string) {
    this.#values.delete(key);
  }
}

function createStore(
  storage: ProgressStorage,
  options: { journeys?: readonly CompanionJourney[]; locks?: ProgressLocks | null } = {},
): ProgressStoreService {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      { provide: PROGRESS_STORAGE, useValue: storage },
      { provide: PROGRESS_LOCKS, useValue: options.locks ?? null },
      ...(options.journeys ? [{ provide: COMPANION_JOURNEYS, useValue: options.journeys }] : []),
    ],
  });
  return TestBed.inject(ProgressStoreService);
}

const stored = (storage: ProgressStorage): unknown =>
  JSON.parse(storage.getItem(PROGRESS_STORAGE_KEY) ?? '');

describe('ProgressStoreService', () => {
  it('recovers corrupted state and persists a valid replacement', async () => {
    const storage = new MemoryStorage();
    storage.setItem(PROGRESS_STORAGE_KEY, '{broken');
    const state = await createStore(storage).load();
    expect(state.schemaVersion).toBe(3);
    expect(stored(storage)).toMatchObject({ schemaVersion: 3 });
  });

  it('migrates version one with all earned progress, profile and presentation intact', async () => {
    const storage = new MemoryStorage();
    const current = createInitialProgress();
    const legacy = {
      schemaVersion: 1,
      profile: { ...current.profile, avatar: { ...current.profile.avatar, outfit: 'yellow' } },
      learning: {
        ...current.learning,
        xp: 100,
        bridgeUnits: 1,
        completedLessonIds: ['first'],
        unlockedRegionIds: ['ro_zero_village', 'ro_zero_town'],
        achievementIds: ['first_lesson'],
      },
      presentation: { ...current.presentation, seenCinematicIds: ['first_scene'] },
      updatedAt: current.updatedAt,
    };
    storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(legacy));
    const store = createStore(storage);
    const migrated = await store.load();
    expect(migrated).toEqual({
      ...legacy,
      schemaVersion: 3,
      companions: current.companions,
      educational: { attempts: [], vocabulary: {}, completions: [] },
    });
    expect(await store.load()).toEqual(migrated);
  });

  it('recovers a corrupt education record without losing prior XP and clears learning on reset', async () => {
    const storage = new MemoryStorage();
    const state = createInitialProgress();
    storage.setItem(
      PROGRESS_STORAGE_KEY,
      JSON.stringify({ ...state, learning: { ...state.learning, xp: 72 }, educational: 'invalid' }),
    );
    const store = createStore(storage);
    expect((await store.load()).learning.xp).toBe(72);
    await store.update((progress) => ({
      ...progress,
      educational: {
        ...progress.educational,
        completions: [{ lessonId: 'test', at: state.updatedAt }],
      },
    }));
    expect((await store.reset()).educational).toEqual(state.educational);
    expect((await store.load()).learning.xp).toBe(0);
  });

  it('migrates the supported legacy schema and resets', async () => {
    const storage = new MemoryStorage();
    storage.setItem(
      PROGRESS_STORAGE_KEY,
      JSON.stringify({ schemaVersion: 0, xp: 25, completedLessonIds: ['old'] }),
    );
    const store = createStore(storage);
    expect((await store.load()).learning.xp).toBe(25);
    expect((await store.reset()).learning.xp).toBe(0);
  });

  it('backfills only bound stages from a v2 completion ledger and preserves adaptive progress and avatar', async () => {
    const storage = new MemoryStorage();
    const journey = bindRoZeroCompanionJourney({ l1: 'first', l2: 'second', l3: 'third' });
    const current = createInitialProgress(new Date('2026-12-07T08:00:00Z'));
    const legacy = {
      schemaVersion: 2,
      profile: { ...current.profile, avatar: { ...current.profile.avatar, outfit: 'yellow' } },
      learning: {
        ...current.learning,
        xp: 125,
        bridgeUnits: 3,
        completedLessonIds: ['first', 'second', 'unmapped'],
        unlockedRegionIds: ['ro_zero_village', 'ro_zero_town'],
        achievementIds: ['bridge_builder'],
      },
      educational: {
        ...current.educational,
        completions: [{ lessonId: 'first', at: current.updatedAt }],
        attempts: [
          {
            id: 'attempt',
            sessionId: 'session',
            lessonId: 'first',
            lessonVersion: '1.0.0',
            exerciseId: 'exercise',
            score: 1,
            at: current.updatedAt,
          },
        ],
        vocabulary: {
          word: {
            box: 3,
            mistakes: 1,
            consecutiveMistakes: 0,
            everMastered: true,
            dueAt: current.updatedAt,
            lastPracticedAt: current.updatedAt,
          },
        },
      },
      presentation: { ...current.presentation, seenCinematicIds: ['bridge'] },
      updatedAt: current.updatedAt,
    };
    storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(legacy));
    const store = createStore(storage, { journeys: [journey] });
    expect(await store.load()).toEqual({
      ...legacy,
      schemaVersion: 3,
      companions: {
        ro_zero: {
          stage: 'head_emerging',
          milestones: [
            { stage: 'cracked_egg', ceremony: 'historical' },
            { stage: 'head_emerging', ceremony: 'historical' },
          ],
        },
      },
    });
    expect((await store.reset()).companions).toEqual(current.companions);
  });

  it('runs every read-modify-write under the progress Web Lock and publishes the result', async () => {
    const storage = new MemoryStorage();
    const names: string[] = [];
    const locks: ProgressLocks = {
      request: ((name: string, callback: () => unknown) => {
        names.push(name);
        return Promise.resolve(callback());
      }) as ProgressLocks['request'],
    };
    const store = createStore(storage, { locks });
    expect(store.state()).toBeNull();
    await store.load();
    const updated = await store.update((state) => ({
      ...state,
      learning: { ...state.learning, xp: 5 },
    }));
    await store.reset();
    expect(names).toEqual([PROGRESS_STORAGE_KEY, PROGRESS_STORAGE_KEY, PROGRESS_STORAGE_KEY]);
    expect(updated.learning.xp).toBe(5);
    expect(store.state()?.learning.xp).toBe(0);
  });

  it('rejects an update that would store invalid progress and keeps the stored value', async () => {
    const storage = new MemoryStorage();
    const store = createStore(storage);
    await store.load();
    const before = storage.getItem(PROGRESS_STORAGE_KEY);
    await expect(
      store.update((state) => ({ ...state, learning: { ...state.learning, xp: -1 } })),
    ).rejects.toThrow();
    expect(storage.getItem(PROGRESS_STORAGE_KEY)).toBe(before);
  });
});
