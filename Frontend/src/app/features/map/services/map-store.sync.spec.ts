import {
  INTERFACE_LOCALE_CHOICE_KEY,
  INTERFACE_LOCALE_KEY,
} from '../../../core/services/interface-locale.service';
import { TestBed } from '@angular/core/testing';
import type { Params } from '@angular/router';
import { statusesFor } from '../../../core/domain/map/map-progress';
import { MAP_LESSONS } from '../../../core/domain/map/testing/map-lessons';
import { PATH_WORLD } from '../../../core/domain/map/world-space';
import type { ProgressDocument } from '../../../core/domain/saved-progress';
import { ApiError } from '../../../core/services/api.service';
import { ACCOUNT_CHECK_MIN_MS, SAVE_RETRY_MS } from '../../../core/services/progress-api.service';
import { accountCopy } from '../components/account-panel/account.i18n';
import { parseMapSave, type MapSave } from './map-save';
import { MapStore, SAVE_DELAY_MS } from './map-store.service';
import { MAP_WORLD } from './map-world';
import { DEMO_MAP_SAVE, mapVisit, type MapVisitOptions } from './testing';

// The account is the truth on every device (D-040): everything a learner does on the map is saved with it, at the
// moment it is done, and a device that holds older progress continues from the account's instead of replacing it.

type Options = MapVisitOptions & Readonly<{ classic?: boolean }>;

/** A map visit with the learning path (or the classic map); the account has saved DEMO_MAP_SAVE by default. */
function visit(query: Params = {}, { classic = false, ...options }: Options = {}) {
  const { lessons, saves, account, otherDevice } = mapVisit(query, options);
  TestBed.configureTestingModule({
    providers: [MapStore, ...(classic ? [] : [{ provide: MAP_WORLD, useValue: PATH_WORLD }])],
  });
  const store = TestBed.inject(MapStore);
  lessons.next(MAP_LESSONS);
  /** Runs the store's effects, lets the save delay pass and waits for the request and what follows it. */
  const settle = async () => {
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
    await store.saved();
    await vi.advanceTimersByTimeAsync(0);
  };
  const last = () => parseMapSave(saves.at(-1));
  return { store, saves, settle, last, account, otherDevice };
}

/** Answers every question of the lesson under way; its reward screen stays open. */
function answer(store: MapStore): void {
  for (;;) {
    const s = store.session();
    const q = s?.qs[s.i];
    if (!s || !q) return;
    if (q.type === 'choice') store.pickOption(q.answer);
    else store.typeAnswer(q.answer);
    store.checkAnswer();
    if (store.nextQuestion() === 'done') return;
  }
}

/** Lessons 1 to `n` of the chapter under way, marked as done. */
function doSteps(store: MapStore, chapter: string, n: number): void {
  store.startChapter(chapter);
  for (let k = 1; k <= n; k++) store.completeStep(`${chapter}.${String(k)}`);
}

const stones = (store: MapStore, chapter: string): string =>
  [1, 2, 3, 4, 5]
    .map((n) => (store.pathRecord().done[`${chapter}.${String(n)}`] ? 'x' : '-'))
    .join('');

/** A document as another device would save it: `done` lessons, and whatever else is given. */
const saved = (done: number, overrides: Partial<MapSave> = {}): ProgressDocument => ({
  v: 1,
  progress: {
    status: statusesFor(MAP_LESSONS, done),
    xp: done * 30,
    today: 30,
    goal: 30,
    streak: done,
    week: [1, 1, 1, 0, 0, 0, 0],
    todayIdx: 3,
    tier: null,
  },
  podiSeen: 2,
  found: [],
  owned: [],
  avatar: { skin: 1, hair: 'short' },
  name: 'Zsófi',
  age: 'adult',
  job: 'doctor',
  outfit: 'explorer',
  ...overrides,
});

describe('MapStore, everything saved with the account', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('the learning path', () => {
    it('saves the chapter started and its lessons done, and continues there on another device', async () => {
      const first = visit({ world: 'ro0' });
      doSteps(first.store, 'l4', 2);
      await first.settle();
      expect(first.last()?.path).toEqual({
        v: 2,
        done: { 'l4.1': 1, 'l4.2': 1 },
        legacy: { l1: 1, l2: 1, l3: 1 },
        intro: { l4: 1 },
      });
      const document = first.account.state;
      TestBed.resetTestingModule();

      const second = visit({ world: 'ro0' }, { saved: document });
      expect(stones(second.store, 'l4')).toBe('xx---');
      // The chapter does not wait for its Start again, and the learner stands on the third lesson's stone.
      expect(second.store.chapterWaits('l4')).toBe(false);
      expect(second.store.pathHere()?.id).toBe('l4.3');
      // Nothing changed since it was read: nothing is sent back.
      await second.settle();
      expect(second.saves).toEqual([]);
    });

    it('saves a chapter’s own lesson with its record when it is completed, before its reward screen is closed', async () => {
      const { store, saves, settle, last } = visit({ world: 'ro0' });
      doSteps(store, 'l4', 4);
      expect(store.startLesson('l4')).toBe(true);
      answer(store);
      // The reward screen is open; the page behind it still shows the progress from before.
      expect(store.session()?.done).toBe(true);
      expect(store.progress().status['l4']).toBe('current');
      await settle();
      expect(last()?.progress.status['l4']).toBe('done');
      expect(last()?.progress.status['l5']).toBe('current');
      expect(last()?.progress.xp).toBe(store.overlayProgress().xp);
      expect(last()?.path?.done).toEqual({ 'l4.1': 1, 'l4.2': 1, 'l4.3': 1, 'l4.4': 1, 'l4.5': 1 });

      // Closing the screen saves nothing more: the account already has it.
      const before = saves.length;
      store.closeOverlay();
      await settle();
      expect(store.progress().status['l4']).toBe('done');
      expect(stones(store, 'l4')).toBe('xxxxx');
      expect(saves.length).toBe(before);
    });

    it('does not save the path preview of the address', async () => {
      const { store, settle, last } = visit({ world: 'ro0', steps: '2' });
      expect(stones(store, 'l4')).toBe('xx---');
      store.setOutfit('camp');
      await settle();
      expect(last()?.outfit).toBe('camp');
      expect(last()?.path?.done).toEqual({});
      expect(last()?.path?.intro).toEqual({});
    });

    it('does not save the path of a Design Lab preview', async () => {
      const { store, settle, last } = visit({ world: 'ro0' });
      doSteps(store, 'l4', 1);
      store.previewStage('end');
      store.setOutfit('camp');
      await settle();
      expect(last()?.path?.done).toEqual({ 'l4.1': 1 });
      expect(last()?.progress.status['l4']).toBe('current');
    });

    it('keeps the saved path when the classic map, which has none, saves', async () => {
      const path = {
        v: 2,
        done: { 'l4.1': 1 },
        legacy: { l1: 1, l2: 1, l3: 1 },
        intro: { l4: 1 },
      } as const;
      const { store, settle, last } = visit(
        { world: 'ro0' },
        { classic: true, saved: { ...DEMO_MAP_SAVE, path } },
      );
      store.setOutfit('camp');
      await settle();
      expect(last()?.outfit).toBe('camp');
      expect(last()?.path).toEqual(path);
    });

    it('reads a document whose path is not in its format, without the path', () => {
      const { store } = visit({ world: 'ro0' }, { saved: { ...DEMO_MAP_SAVE, path: 'gone' } });
      expect(store.doneCount()).toBe(3);
      expect(stones(store, 'l4')).toBe('-----');
      // A record that names lessons out of order or of a locked chapter is made true by the path's own rules.
      TestBed.resetTestingModule();
      const forged = visit(
        { world: 'ro0' },
        {
          saved: {
            ...DEMO_MAP_SAVE,
            path: { v: 2, done: { 'l4.3': 1, 'l6.1': 1 }, legacy: {}, intro: { l6: 1 } },
          },
        },
      );
      expect(stones(forged.store, 'l4')).toBe('-----');
      expect(stones(forged.store, 'l6')).toBe('-----');
      expect(forged.store.chapterWaits('l4')).toBe(true);
    });
  });

  it('saves a treasure when it is found, before its sheet is closed', async () => {
    const { store, settle, last } = visit({ world: 'ro0' });
    store.discover('bakery', null);
    await settle();
    expect(last()?.found).toEqual(['bakery']);
    expect([...store.found()]).toEqual([]);
  });

  describe('the language', () => {
    it('saves the language the learner switched to, and opens the map in it next time', async () => {
      const first = visit({ world: 'ro0' });
      first.store.setOutfit('camp');
      await first.settle();
      // Until the learner chooses, the account holds no language and the map opens in its own.
      expect(first.last()?.lang).toBeUndefined();
      first.store.setLang('ro');
      await first.settle();
      expect(first.last()?.lang).toBe('ro');
      const document = first.account.state;
      TestBed.resetTestingModule();

      const second = visit({ world: 'ro0' }, { saved: document });
      expect(second.store.lang()).toBe('ro');
      await second.settle();
      expect(second.saves).toEqual([]);
    });

    it('lets the address choose the language of a visit without changing the learner’s choice', async () => {
      const { store, settle, last } = visit(
        { world: 'ro0', lang: 'hu' },
        { saved: { ...DEMO_MAP_SAVE, lang: 'ro' } },
      );
      expect(store.lang()).toBe('hu');
      store.setOutfit('camp');
      await settle();
      expect(last()?.lang).toBe('ro');
    });

    it('takes a language just chosen on the sign-in pages over the one the account had, and saves it', async () => {
      localStorage.setItem(INTERFACE_LOCALE_CHOICE_KEY, 'en');
      const { store, settle, last } = visit(
        { world: 'ro0' },
        { saved: { ...DEMO_MAP_SAVE, lang: 'ro' }, locale: 'en' },
      );
      expect(store.lang()).toBe('en');
      await settle();
      expect(last()?.lang).toBe('en');
      expect(localStorage.getItem(INTERFACE_LOCALE_CHOICE_KEY)).toBeNull();
    });

    it('otherwise opens in the account’s language, which is then the next sign-in’s', async () => {
      const { store, settle, last } = visit(
        { world: 'ro0' },
        { saved: { ...DEMO_MAP_SAVE, lang: 'ro' }, locale: null },
      );
      expect(store.lang()).toBe('ro');
      expect(localStorage.getItem(INTERFACE_LOCALE_KEY)).toBe('ro');
      await settle();
      expect(last()?.lang).toBe('ro');
    });
  });

  describe('with another device', () => {
    it('does not replace newer progress with an older copy: the map continues from the account', async () => {
      const { store, saves, settle, account, otherDevice } = visit(
        { world: 'ro0' },
        { saved: saved(2) },
      );
      await settle();
      // The learner went on, on a laptop, while this device stayed open on the map.
      const laptop = saved(6, { name: 'Zsófi', outfit: 'camp', found: ['bakery'], lang: 'ro' });
      otherDevice(laptop);

      const before = saves.length;
      store.setOutfit('doctor');
      await settle();
      // The save was refused, and the account still has the laptop's progress.
      expect(saves.length).toBe(before);
      expect(account.state).toBe(laptop);
      expect(store.accountChanged()).toBe(true);
      expect(store.doneCount()).toBe(2);

      expect(store.takeAccount()).toBe(true);
      expect(store.accountChanged()).toBe(false);
      expect(store.doneCount()).toBe(6);
      expect(store.progress().xp).toBe(180);
      expect([...store.found()]).toEqual(['bakery']);
      expect(store.lang()).toBe('ro');
      // What this device changed meanwhile (the outfit) is kept, on top of the laptop's progress.
      expect(store.outfit()).toBe('doctor');
      expect(store.toast()?.text).toBe(accountCopy.ro.synced);
      // No cinematic for a milestone reached on the other device.
      expect(store.takeQuietMilestone()).toBe(true);

      // The two together are saved: the laptop's lessons and treasure, this device's outfit.
      await settle();
      const kept = parseMapSave(account.state);
      expect(kept).toMatchObject({
        outfit: 'doctor',
        name: 'Zsófi',
        found: ['bakery'],
        lang: 'ro',
      });
      expect(kept?.progress.status).toEqual(statusesFor(MAP_LESSONS, 6));
      expect(kept?.progress.xp).toBe(180);
    });

    it('continues from the account without sending anything when this device changed nothing', async () => {
      const { store, saves, settle, account, otherDevice } = visit(
        { world: 'ro0' },
        { saved: saved(2) },
      );
      await settle();
      const laptop = saved(6, { outfit: 'camp' });
      otherDevice(laptop);
      await vi.advanceTimersByTimeAsync(ACCOUNT_CHECK_MIN_MS);
      store.refresh();
      await settle();
      expect(store.takeAccount()).toBe(true);
      expect(store.outfit()).toBe('camp');
      await settle();
      expect(saves).toEqual([]);
      expect(account.state).toBe(laptop);
    });

    it('reads what another device saved when the page is shown again', async () => {
      const { store, saves, settle, account, otherDevice } = visit(
        { world: 'ro0' },
        { saved: saved(2) },
      );
      await settle();
      const loads = account.loads;

      // Nothing was saved elsewhere: the visit goes on as it is.
      store.refresh();
      await settle();
      expect(account.loads).toBe(loads + 1);
      expect(store.accountChanged()).toBe(false);

      otherDevice(saved(5));
      // Asked again too soon: no request.
      store.refresh();
      await settle();
      expect(account.loads).toBe(loads + 1);

      await vi.advanceTimersByTimeAsync(ACCOUNT_CHECK_MIN_MS);
      store.refresh();
      await settle();
      expect(account.loads).toBe(loads + 2);
      expect(store.accountChanged()).toBe(true);
      expect(store.takeAccount()).toBe(true);
      expect(store.doneCount()).toBe(5);
      expect(store.currentLesson()?.key).toBe('l6');
      expect(store.toast()?.text).toBe(accountCopy.hu.synced);
      await settle();
      expect(saves).toEqual([]);
    });

    it('continues the learning path from the other device', async () => {
      const { store, settle, otherDevice } = visit({ world: 'ro0' });
      doSteps(store, 'l4', 1);
      await settle();
      otherDevice({
        ...DEMO_MAP_SAVE,
        path: {
          v: 2,
          done: { 'l4.1': 1, 'l4.2': 1, 'l4.3': 1 },
          legacy: { l1: 1, l2: 1, l3: 1 },
          intro: { l4: 1 },
        },
      });
      await vi.advanceTimersByTimeAsync(ACCOUNT_CHECK_MIN_MS);
      store.refresh();
      await settle();
      expect(store.takeAccount()).toBe(true);
      expect(stones(store, 'l4')).toBe('xxx--');
      expect(store.pathHere()?.id).toBe('l4.4');
    });

    it('lets an open lesson be closed first, and never shows it on top of older progress', async () => {
      const { store, saves, settle, account, otherDevice } = visit(
        { world: 'ro0', path: 'classic' },
        { classic: true, saved: saved(2) },
      );
      await settle();
      otherDevice(saved(6));

      const before = saves.length;
      store.openSheet('l3', null);
      store.startLesson('l3');
      answer(store);
      await settle();
      // The lesson's save was refused; its reward screen is still open, so the account's progress waits.
      expect(saves.length).toBe(before);
      expect(store.accountChanged()).toBe(true);
      expect(store.takeAccount()).toBe(false);
      expect(store.overlay()).not.toBeNull();

      store.closeOverlay();
      // Closing does not show the lesson as done on top of the older progress, and nothing walks.
      expect(store.doneCount()).toBe(2);
      expect(store.markerFrom()).toBeNull();
      expect(store.takeAccount()).toBe(true);
      // The other device was already past this lesson: its six lessons and its XP stand, counted once.
      expect(store.doneCount()).toBe(6);
      expect(store.progress().xp).toBe(180);
      await settle();
      expect(parseMapSave(account.state)?.progress.status).toEqual(statusesFor(MAP_LESSONS, 6));
      expect(parseMapSave(account.state)?.progress.xp).toBe(180);
    });

    it('leaves a Design Lab preview for the account’s progress', async () => {
      const { store, settle, otherDevice } = visit({ world: 'ro0' }, { saved: saved(2) });
      store.previewStage('end');
      expect(store.doneCount()).toBe(8);
      otherDevice(saved(4));
      store.refresh();
      await settle();
      expect(store.takeAccount()).toBe(true);
      expect(store.doneCount()).toBe(4);
      // What is done from here on is the account's again.
      store.setOutfit('camp');
      await settle();
      expect(store.labStage()).toBeNull();
    });

    it('takes nothing when nothing waits', () => {
      const { store } = visit({ world: 'ro0' });
      expect(store.accountChanged()).toBe(false);
      expect(store.takeAccount()).toBe(false);
    });
  });

  describe('when the server cannot be reached', () => {
    it('sends the newest document again until the account has it', async () => {
      const { store, saves, settle, account, last } = visit({ world: 'ro0' }, { saved: saved(2) });
      await settle();
      const before = saves.length;
      account.failure = new ApiError(0, 'unreachable');
      store.setOutfit('camp');
      await settle();
      expect(saves.length).toBe(before);

      // Still unreachable at the first new attempt; a change made meanwhile goes with the next one.
      await vi.advanceTimersByTimeAsync(SAVE_RETRY_MS[0]);
      store.typeName('Kata');
      account.failure = null;
      await settle();
      expect(saves.length).toBe(before + 1);
      expect(last()).toMatchObject({ outfit: 'camp', name: 'Kata' });
    });

    it('sends a save again by itself, with no further change, also after a server error', async () => {
      const { store, saves, settle, account, last } = visit({ world: 'ro0' }, { saved: saved(2) });
      await settle();
      const before = saves.length;
      account.failure = new ApiError(503, 'busy');
      store.setOutfit('camp');
      await settle();
      account.failure = null;
      await vi.advanceTimersByTimeAsync(SAVE_RETRY_MS[0]);
      await store.saved();
      expect(saves.length).toBe(before + 1);
      expect(last()?.outfit).toBe('camp');
    });

    it('does not send again what the account refused for good, or after the account left', async () => {
      const { store, saves, settle, account } = visit({ world: 'ro0' }, { saved: saved(2) });
      await settle();
      const before = saves.length;
      account.failure = new ApiError(400, 'unknown format');
      store.setOutfit('camp');
      await settle();
      account.failure = null;
      await vi.advanceTimersByTimeAsync(SAVE_RETRY_MS.at(-1) ?? 0);
      expect(saves.length).toBe(before);

      account.failure = new ApiError(0, 'unreachable');
      store.setOutfit('doctor');
      await settle();
      store.stopSaving();
      account.failure = null;
      await vi.advanceTimersByTimeAsync(SAVE_RETRY_MS.at(-1) ?? 0);
      expect(saves.length).toBe(before);
    });

    it('stops trying once the page has closed', async () => {
      const { store, saves, settle, account } = visit({ world: 'ro0' }, { saved: saved(2) });
      await settle();
      const before = saves.length;
      let attempts = 0;
      account.failure = new ApiError(0, 'unreachable');
      Object.defineProperty(account, 'failure', {
        get: () => {
          attempts++;
          return new ApiError(0, 'unreachable');
        },
      });
      store.setOutfit('camp');
      TestBed.tick();
      // The page closes with the change still waiting: it is sent once, and not again.
      TestBed.resetTestingModule();
      await vi.advanceTimersByTimeAsync(SAVE_RETRY_MS.at(-1) ?? 0);
      expect(saves.length).toBe(before);
      // One attempt reads the failure twice (to test it, then to throw it).
      expect(attempts).toBe(2);
    });

    it('asks the account again after a refused save, and sends nothing until it was read', async () => {
      const { store, saves, settle, account, otherDevice } = visit(
        { world: 'ro0' },
        { saved: saved(2) },
      );
      await settle();
      const laptop = saved(6);
      otherDevice(laptop);
      account.unreadable = true;
      store.setOutfit('camp');
      await settle();
      store.setOutfit('doctor');
      await settle();
      // Refused once; while the account cannot be read, no further save is tried.
      expect(saves).toEqual([]);
      expect(account.state).toBe(laptop);
      expect(store.accountChanged()).toBe(false);

      // Reachable again: the next attempt, however long the pause had grown, reads it.
      account.unreadable = false;
      await vi.advanceTimersByTimeAsync(SAVE_RETRY_MS.at(-1) ?? 0);
      expect(store.accountChanged()).toBe(true);
      expect(store.takeAccount()).toBe(true);
      expect(store.doneCount()).toBe(6);
    });
  });
});
