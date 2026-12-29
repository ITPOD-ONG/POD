import { TestBed } from '@angular/core/testing';
import type { Params } from '@angular/router';
import { statusesFor } from '../../../core/domain/map/map-progress';
import { MAP_LESSONS } from '../../../core/domain/map/testing/map-lessons';
import { PENDING_PROGRESS_KEYS, type ProgressDocument } from '../../../core/domain/saved-progress';
import { ApiError } from '../../../core/services/api.service';
import { SAVE_RETRY_MS } from '../../../core/services/progress-api.service';
import { accountCopy } from '../components/account-panel/account.i18n';
import { DETAIL_KEY, MOTION_KEY } from './map-preferences';
import { mergeMapSaves, parseMapSave, type MapSave } from './map-save';
import { MapStore, SAVE_DELAY_MS } from './map-store.service';
import { mapVisit, type MapVisitOptions } from './testing';

// Playing with no network, and settings that follow the account (D-041). What a visit cannot send is kept on the
// device from the moment it changes, sent when the server can be reached (by this visit or the next), and removed
// from the device once the account has it.

const KEY = PENDING_PROGRESS_KEYS.map;
const USER = 'user-1';

type Options = MapVisitOptions &
  Readonly<{
    /** What another device saved since this device's unsent progress was made. */
    moved?: ProgressDocument;
    /** The session gives no account id (as in the map's other tests). */
    anonymous?: boolean;
  }>;

/** A visit to the classic map by USER (a checkpoint is its lesson there). */
function visit(query: Params = {}, { moved, anonymous, ...options }: Options = {}) {
  const made = mapVisit(
    { world: 'ro0', ...query },
    anonymous ? options : { userId: USER, ...options },
  );
  if (moved) made.otherDevice(moved);
  TestBed.configureTestingModule({ providers: [MapStore] });
  const store = TestBed.inject(MapStore);
  made.lessons.next(MAP_LESSONS);
  /** Runs the store's effects, lets the save delay pass and waits for the request and what follows it. */
  const settle = async () => {
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
    await store.saved();
    await vi.advanceTimersByTimeAsync(0);
  };
  return { ...made, store, settle, last: () => parseMapSave(made.saves.at(-1)) };
}

/** Completes the current lesson and closes its reward screen. */
function completeCurrentLesson(store: MapStore): void {
  const key = store.currentLesson()?.key ?? '';
  store.openSheet(key, null);
  store.startLesson(key);
  for (let guard = 0; guard < 20 && !store.session()?.done; guard++) {
    const session = store.session();
    const question = session?.qs[session.i];
    if (!question) break;
    if (question.type === 'choice') store.pickOption(question.answer);
    else store.typeAnswer(question.answer);
    store.checkAnswer();
    store.nextQuestion();
  }
  store.closeOverlay();
}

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
const doc = (done: number, overrides: Partial<MapSave> = {}): MapSave => {
  const parsed = parseMapSave(saved(done, overrides));
  if (!parsed) throw new Error('expected a document');
  return parsed;
};

const kept = (): { owner: string; revision: number; state: MapSave; base: MapSave } | null =>
  JSON.parse(localStorage.getItem(KEY) ?? 'null') as never;
const unreachable = () => new ApiError(0, 'unreachable');

describe('MapStore with no network', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('keeps a change on the device from the moment it is made, and removes it once the account has it', async () => {
    const { store, settle, last } = visit({}, { saved: saved(2) });
    await settle();
    expect(localStorage.getItem(KEY)).toBeNull();

    store.setOutfit('camp');
    TestBed.tick();
    // Before anything is sent: the document, whose account it is, and what the account had.
    expect(kept()).toMatchObject({
      owner: USER,
      revision: 1,
      state: { outfit: 'camp' },
      base: { outfit: 'explorer' },
    });
    await settle();
    expect(last()?.outfit).toBe('camp');
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('keeps nothing on the device without an account to keep it for', async () => {
    const { store, settle, account } = visit({}, { saved: saved(2), anonymous: true });
    account.failure = unreachable();
    store.setOutfit('camp');
    await settle();
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('lets the learner play on, says the progress is kept, and sends it when the server is back', async () => {
    const { store, saves, settle, account, last } = visit({}, { saved: saved(2) });
    await settle();
    account.failure = unreachable();
    completeCurrentLesson(store);
    await settle();
    // Played, not sent: the lesson is on the device, and the learner is told.
    expect(store.doneCount()).toBe(3);
    expect(saves).toEqual([]);
    expect(kept()?.state.progress.status['l3']).toBe('done');
    expect(store.toast()?.text).toBe(accountCopy.hu.offlineKept);

    // A second lesson with still no network: the newest document replaces the one that waited.
    completeCurrentLesson(store);
    await settle();
    expect(kept()?.state.progress.status['l4']).toBe('done');
    expect(saves).toEqual([]);

    // The network returns: sent at once, the device's copy goes, and the learner is told.
    account.failure = null;
    store.reconnect();
    await store.saved();
    expect(saves.length).toBe(1);
    expect(last()?.progress.status['l4']).toBe('done');
    expect(last()?.progress.xp).toBe(store.progress().xp);
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(store.toast()?.text).toBe(accountCopy.hu.offlineSynced);
  });

  it('sends on the next visit what a visit could not, then removes it from the device', async () => {
    const first = visit({}, { saved: saved(2) });
    await first.settle();
    first.account.failure = unreachable();
    completeCurrentLesson(first.store);
    first.store.setOutfit('camp');
    await first.settle();
    expect(first.saves).toEqual([]);
    // The page is closed with no network.
    TestBed.resetTestingModule();
    await vi.advanceTimersByTimeAsync(SAVE_RETRY_MS.at(-1) ?? 0);
    expect(kept()?.state.progress.status['l3']).toBe('done');

    // The next visit, online: the account still has the older progress.
    const second = visit({}, { saved: saved(2) });
    expect(second.store.doneCount()).toBe(3);
    expect(second.store.progress().xp).toBe(90);
    expect(second.store.outfit()).toBe('camp');
    await second.settle();
    expect(parseMapSave(second.account.state)).toMatchObject({ outfit: 'camp' });
    expect(parseMapSave(second.account.state)?.progress.status).toEqual(
      statusesFor(MAP_LESSONS, 3),
    );
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(second.store.toast()?.text).toBe(accountCopy.hu.offlineSynced);
  });

  it('keeps what both earned when another device saved before the unsent progress arrived', async () => {
    const first = visit({}, { saved: saved(2) });
    await first.settle();
    first.account.failure = unreachable();
    completeCurrentLesson(first.store);
    first.store.discover('well', null);
    first.store.closeOverlay();
    first.store.setOutfit('camp');
    await first.settle();
    TestBed.resetTestingModule();

    // Meanwhile a laptop went further, found a treasure and renamed the character.
    const laptop = saved(5, { found: ['bakery'], name: 'Kata', podiSeen: 4 });
    const second = visit({}, { saved: saved(2), moved: laptop });
    expect(second.store.doneCount()).toBe(5);
    expect(second.store.progress().xp).toBe(150);
    expect(second.store.podiStage()).toBe(4);
    expect([...second.store.found()].sort()).toEqual(['bakery', 'well']);
    // The laptop's name (this device did not change it) and this device's outfit (the laptop did not).
    expect(second.store.name()).toBe('Kata');
    expect(second.store.outfit()).toBe('camp');
    await second.settle();
    const account = parseMapSave(second.account.state);
    expect(account).toMatchObject({ name: 'Kata', outfit: 'camp' });
    expect(account?.progress.status).toEqual(statusesFor(MAP_LESSONS, 5));
    expect([...(account?.found ?? [])].sort()).toEqual(['bakery', 'well']);
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('never shows or sends what another account left on the device', async () => {
    const first = visit({}, { saved: saved(2) });
    await first.settle();
    first.account.failure = unreachable();
    completeCurrentLesson(first.store);
    await first.settle();
    TestBed.resetTestingModule();

    const other = visit({}, { saved: saved(2), userId: 'user-2' });
    expect(other.store.doneCount()).toBe(2);
    await other.settle();
    expect(other.saves).toEqual([]);
  });

  it('drops a record it cannot read', async () => {
    localStorage.setItem(KEY, JSON.stringify({ v: 1, owner: USER, revision: 1, state: 'gone' }));
    const { store, saves, settle } = visit({}, { saved: saved(2) });
    expect(store.doneCount()).toBe(2);
    expect(localStorage.getItem(KEY)).toBeNull();
    await settle();
    expect(saves).toEqual([]);
  });

  it('removes the record when a change is undone before it was sent', async () => {
    const { store, saves, settle } = visit({}, { saved: saved(2) });
    await settle();
    store.setOutfit('camp');
    TestBed.tick();
    store.setOutfit('explorer');
    await settle();
    expect(saves).toEqual([]);
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('does not keep a document the account refused for good', async () => {
    const { store, settle, account } = visit({}, { saved: saved(2) });
    await settle();
    account.failure = new ApiError(400, 'unknown format');
    store.setOutfit('camp');
    await settle();
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('loads the map again by itself when the network returns after a failed load', () => {
    const { store, lessons, requests } = visit({}, { saved: saved(2) });
    lessons.error(unreachable());
    expect(store.load()).toBe('failed');
    expect(requests.count).toBe(1);
    // The lessons are asked for again (the test's source of them has ended, so it fails again).
    store.reconnect();
    expect(requests.count).toBe(2);
  });
});

describe('MapStore, opened with no network', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  /** A visit online, which leaves the device the account's document; then the page is closed. */
  async function earlier(document: ProgressDocument = saved(2, { outfit: 'camp' })) {
    const online = visit({}, { saved: document });
    await online.settle();
    TestBed.resetTestingModule();
  }
  /** A visit that cannot read the account. */
  function offline(options: Options = {}) {
    const made = mapVisit({ world: 'ro0' }, { userId: USER, saved: saved(2), ...options });
    made.account.unreadable = true;
    made.account.failure = unreachable();
    TestBed.configureTestingModule({ providers: [MapStore] });
    const store = TestBed.inject(MapStore);
    made.lessons.next(MAP_LESSONS);
    const settle = async () => {
      TestBed.tick();
      await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
      await store.saved();
      await vi.advanceTimersByTimeAsync(0);
    };
    return { ...made, store, settle };
  }

  it('starts from the account’s document as the device last knew it, and says the progress is kept', async () => {
    await earlier();
    const { store } = offline();
    expect(store.load()).toBe('ready');
    expect(store.doneCount()).toBe(2);
    expect(store.progress().xp).toBe(60);
    expect(store.outfit()).toBe('camp');
    expect(store.name()).toBe('Zsófi');
    expect(store.toast()?.text).toBe(accountCopy.hu.offlineKept);
  });

  it('cannot be opened on a device that never held the account’s map', () => {
    const { store } = offline();
    expect(store.load()).toBe('failed');
    // Nor from what another account left.
    TestBed.resetTestingModule();
    localStorage.setItem(
      'pod.progress.snapshot.map.v1',
      JSON.stringify({ v: 1, owner: 'user-2', revision: 3, state: saved(5) }),
    );
    expect(offline().store.load()).toBe('failed');
  });

  it('opens for a new account that has saved nothing yet', () => {
    const online = visit({}, { saved: null });
    TestBed.resetTestingModule();
    expect(online.store.doneCount()).toBe(0);
    const { store } = offline({ saved: null });
    expect(store.load()).toBe('ready');
    expect(store.doneCount()).toBe(0);
    expect(store.currentLesson()?.key).toBe('l1');
  });

  it('keeps what is played, visit after visit, and saves it when the server is back', async () => {
    await earlier();
    const first = offline();
    completeCurrentLesson(first.store);
    await first.settle();
    expect(first.saves).toEqual([]);
    TestBed.resetTestingModule();

    // The app is opened again, still with no network: the lesson is there, and another one is played.
    const second = offline();
    expect(second.store.doneCount()).toBe(3);
    completeCurrentLesson(second.store);
    await second.settle();
    expect(second.store.doneCount()).toBe(4);
    expect(second.saves).toEqual([]);

    // The network returns while the page is open.
    second.account.unreadable = false;
    second.account.failure = null;
    second.store.reconnect();
    await second.store.saved();
    const account = parseMapSave(second.account.state);
    expect(account?.progress.status).toEqual(statusesFor(MAP_LESSONS, 4));
    expect(account?.progress.xp).toBe(120);
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(second.store.toast()?.text).toBe(accountCopy.hu.offlineSynced);
    // The device's copy to start from follows the account.
    TestBed.resetTestingModule();
    expect(offline().store.doneCount()).toBe(4);
  });

  it('reads the account when the server is back, and continues from what another device saved', async () => {
    await earlier();
    const { store, account, otherDevice, settle } = offline();
    otherDevice(saved(6, { outfit: 'doctor' }));
    account.unreadable = false;
    account.failure = null;
    // Nothing to send: the account is still read, once.
    store.reconnect();
    await settle();
    expect(store.accountChanged()).toBe(true);
    expect(store.takeAccount()).toBe(true);
    expect(store.doneCount()).toBe(6);
    expect(store.outfit()).toBe('doctor');
    const loads = account.loads;
    store.reconnect();
    await settle();
    expect(account.loads).toBe(loads);
  });

  it('puts what was played with no network together with what another device saved', async () => {
    await earlier();
    const { store, account, otherDevice, settle } = offline();
    completeCurrentLesson(store);
    store.discover('well', null);
    store.closeOverlay();
    await settle();
    otherDevice(saved(2, { found: ['bakery'], name: 'Kata' }));
    account.unreadable = false;
    account.failure = null;
    store.reconnect();
    await settle();
    expect(store.takeAccount()).toBe(true);
    await settle();
    const merged = parseMapSave(account.state);
    expect(merged?.progress.status).toEqual(statusesFor(MAP_LESSONS, 3));
    expect([...(merged?.found ?? [])].sort()).toEqual(['bakery', 'well']);
    expect(merged?.name).toBe('Kata');
    expect(localStorage.getItem(KEY)).toBeNull();
  });
});

describe('MapStore, settings saved with the account', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const sound = {
    on: true,
    muted: true,
    volumes: { music: 0.2, ambience: 0.3, effects: 0.4, voice: 0.9 },
  } as const;

  it('saves the animation choice, the map detail and the sound settings', async () => {
    const { store, settle, last } = visit({}, { saved: saved(2) });
    await settle();
    store.setMotionMode('calm');
    store.setDetail('lite');
    await settle();
    expect(last()?.settings).toEqual({ motion: 'calm', detail: 'lite' });

    store.reportSound(sound);
    await settle();
    expect(last()?.settings).toEqual({ motion: 'calm', detail: 'lite', sound });
    store.allowMotion();
    await settle();
    expect(last()?.settings?.motion).toBe('on');
  });

  it('opens the map with the account’s settings on a device that had others', async () => {
    localStorage.setItem(MOTION_KEY, 'on');
    localStorage.setItem(DETAIL_KEY, 'rich');
    const { store, saves, settle } = visit(
      {},
      { saved: saved(2, { settings: { motion: 'calm', detail: 'lite', sound } }) },
    );
    expect(store.calm()).toBe(true);
    expect(store.motionMode()).toBe('calm');
    expect(store.accountSound()).toEqual(sound);
    // The device's working copy follows, under its own key and format.
    expect(localStorage.getItem(MOTION_KEY)).toBe('calm');
    // The map's detail is this device's own (D-070): what another device needed is not taken over.
    expect(store.detail()).toBe('rich');
    expect(localStorage.getItem(DETAIL_KEY)).toBe('rich');
    // Nothing changed since it was read: nothing is sent back.
    await settle();
    expect(saves).toEqual([]);
  });

  it('keeps the device’s settings when the account has none yet, and saves them with the next change', async () => {
    localStorage.setItem(MOTION_KEY, 'calm');
    localStorage.setItem(DETAIL_KEY, 'lite');
    const { store, saves, settle, last } = visit({}, { saved: saved(2) });
    expect(store.calm()).toBe(true);
    expect(store.detail()).toBe('lite');
    expect(store.accountSound()).toBeNull();
    await settle();
    expect(saves).toEqual([]);
    store.setOutfit('camp');
    await settle();
    expect(last()?.settings).toEqual({ motion: 'calm', detail: 'lite' });
  });

  it('keeps the account’s sound settings when a visit without sound saves', async () => {
    const { store, settle, last } = visit({}, { saved: saved(2, { settings: { sound } }) });
    store.setOutfit('camp');
    await settle();
    expect(last()?.settings?.sound).toEqual(sound);
  });

  it('does not save the address’s calm or the Design Lab frame’s switch as the learner’s choice', async () => {
    const { store, settle, last } = visit({ calm: '' }, { saved: saved(2) });
    expect(store.calm()).toBe(true);
    store.setCalm(true);
    store.setOutfit('camp');
    await settle();
    expect(last()?.settings?.motion).toBe('auto');
  });

  it('reads a document whose settings are not in their format, without them', () => {
    const { store } = visit(
      {},
      { saved: { ...saved(3), settings: { motion: 'fast', detail: 7, sound: { on: 'yes' } } } },
    );
    expect(store.doneCount()).toBe(3);
    expect(store.motionMode()).toBe('auto');
    expect(store.detail()).toBe('rich');
    expect(store.accountSound()).toBeNull();
  });

  it('takes the other device’s settings with its progress, and keeps the one changed here', async () => {
    const { store, settle, otherDevice, account } = visit({}, { saved: saved(2) });
    await settle();
    otherDevice(saved(4, { settings: { motion: 'calm', detail: 'lite', sound } }));
    store.setDetail('rich');
    store.setMotionMode('rich');
    await settle();
    expect(store.takeAccount()).toBe(true);
    expect(store.doneCount()).toBe(4);
    // Animations were changed on this device since it last read the account: its choice stays. Sound was not.
    expect(store.motionMode()).toBe('rich');
    expect(store.accountSound()).toEqual(sound);
    await settle();
    expect(parseMapSave(account.state)?.settings).toEqual({ motion: 'on', detail: 'rich', sound });
  });
});

describe('mergeMapSaves', () => {
  it('keeps the lessons of whichever went further, and the higher of what was earned', () => {
    const account = doc(5, { podiSeen: 4 });
    const device = {
      ...doc(3, { podiSeen: null }),
      progress: {
        ...doc(3).progress,
        xp: 400,
        today: 60,
        streak: 9,
        week: [0, 0, 0, 1, 1, 0, 0],
        tier: 'silver' as const,
      },
    };
    const merged = mergeMapSaves(account, device, null);
    expect(merged.progress.status).toEqual(statusesFor(MAP_LESSONS, 5));
    expect(merged.progress).toMatchObject({ xp: 400, today: 60, streak: 9, tier: 'silver' });
    expect(merged.progress.week).toEqual([1, 1, 1, 1, 1, 0, 0]);
    expect(merged.podiSeen).toBe(4);
    // The same either way round.
    expect(mergeMapSaves(device, account, null).progress).toEqual(merged.progress);
  });

  it('counts a lesson done on both devices once: XP is never added up', () => {
    const base = doc(2);
    const each = { ...doc(3), progress: { ...doc(3).progress, xp: 90 } };
    expect(mergeMapSaves(each, each, base).progress.xp).toBe(90);
  });

  it('keeps the treasures, the items and the learning-path lessons of both', () => {
    const path = (done: Record<string, 1>, intro: Record<string, 1>) => ({
      v: 2,
      done,
      legacy: {},
      intro,
    });
    const merged = mergeMapSaves(
      doc(3, { found: ['bakery'], owned: ['strawhat'], path: path({ 'l4.1': 1 }, { l4: 1 }) }),
      doc(3, {
        found: ['well', 'bakery'],
        owned: ['scarf'],
        path: path({ 'l4.1': 1, 'l4.2': 1 }, { l4: 1 }),
      }),
      null,
    );
    expect(merged.found).toEqual(['bakery', 'well']);
    expect(merged.owned).toEqual(['strawhat', 'scarf']);
    expect(merged.path?.done).toEqual({ 'l4.1': 1, 'l4.2': 1 });
    expect(merged.path?.intro).toEqual({ l4: 1 });
  });

  it('takes what the learner chose from the device that changed it', () => {
    const base = doc(2, { name: 'Zsófi', outfit: 'explorer', lang: 'hu' });
    const account = doc(2, { name: 'Kata', outfit: 'explorer', lang: 'ro' });
    const device = doc(2, { name: 'Zsófi', outfit: 'camp', lang: 'hu', age: 'kid' });
    expect(mergeMapSaves(account, device, base)).toMatchObject({
      name: 'Kata',
      outfit: 'camp',
      lang: 'ro',
      age: 'kid',
    });
    // Changed on both: this device's. And without the document both started from, this device's throughout.
    expect(mergeMapSaves(account, { ...device, name: 'Bori' }, base).name).toBe('Bori');
    expect(mergeMapSaves(account, device, null)).toMatchObject({ name: 'Zsófi', lang: 'hu' });
  });

  it('puts the settings together one by one', () => {
    const quiet = {
      on: false,
      muted: false,
      volumes: { music: 0, ambience: 0, effects: 0, voice: 1 },
    };
    const base = doc(2, { settings: { motion: 'auto', detail: 'rich' } });
    const account = doc(2, { settings: { motion: 'calm', detail: 'rich', sound: quiet } });
    const device = doc(2, { settings: { motion: 'auto', detail: 'lite' } });
    expect(mergeMapSaves(account, device, base).settings).toEqual({
      motion: 'calm',
      detail: 'lite',
      sound: quiet,
    });
    expect(mergeMapSaves(doc(2), device, null).settings).toEqual({
      motion: 'auto',
      detail: 'lite',
    });
    expect(mergeMapSaves(doc(2), doc(2), null).settings).toBeUndefined();
  });

  it('keeps the learning time of the later day, and the longer one of the same day (D-048)', () => {
    const today = { day: '2026-12-22', seconds: 240 },
      longer = { day: '2026-12-22', seconds: 600 },
      yesterday = { day: '2026-12-21', seconds: 900 };
    expect(mergeMapSaves(doc(3, { study: today }), doc(3, { study: longer }), null).study).toEqual(
      longer,
    );
    expect(
      mergeMapSaves(doc(3, { study: today }), doc(3, { study: yesterday }), null).study,
    ).toEqual(today);
    expect(mergeMapSaves(doc(3), doc(3, { study: yesterday }), null).study).toEqual(yesterday);
    expect(mergeMapSaves(doc(3, { study: today }), doc(3), null).study).toEqual(today);
    expect('study' in mergeMapSaves(doc(3), doc(3), null)).toBe(false);
  });

  it('gives a document the map reads back as it is', () => {
    const merged = mergeMapSaves(doc(5, { found: ['bakery'] }), doc(3, { outfit: 'camp' }), doc(2));
    expect(parseMapSave(JSON.parse(JSON.stringify(merged)))).toEqual(merged);
  });
});
