import { TestBed } from '@angular/core/testing';
import type { Params } from '@angular/router';
import { MAP_LESSONS } from '../../../core/domain/map/testing/map-lessons';
import { statusesFor } from '../../../core/domain/map/map-progress';
import type { ProgressDocument } from '../../../core/domain/saved-progress';
import { parseMapSave, restoreProgress, type MapSave } from './map-save';
import { MapStore, SAVE_DELAY_MS } from './map-store.service';
import { DEMO_MAP_SAVE, mapVisit, type MapVisitOptions } from './testing';

// What the account keeps of the learning map (D-039): a visit starts from it and saves what changes.

/** A map visit; the account has saved nothing (a new account) unless `options.saved` says otherwise. */
function visit(query: Params = {}, options: MapVisitOptions = {}) {
  options = { saved: null, ...options };
  const { lessons, saves } = mapVisit(query, options);
  TestBed.configureTestingModule({ providers: [MapStore] });
  const store = TestBed.inject(MapStore);
  lessons.next(MAP_LESSONS);
  /** Runs the store's effects, then lets the save delay pass. */
  const settle = async () => {
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
    await store.saved();
  };
  const last = () => parseMapSave(saves.at(-1));
  return { store, saves, settle, last };
}

/** Answers every question of the current lesson correctly and closes its reward screen. */
function completeCurrentLesson(store: MapStore): void {
  const key = store.currentLesson()?.key ?? '';
  store.openSheet(key, null);
  store.startLesson(key);
  for (let guard = 0; guard < 20 && !store.session()?.done; guard++) {
    const session = store.session();
    if (!session) break;
    const question = session.qs[session.i];
    if (!question) break;
    if (question.type === 'choice') store.pickOption(question.answer);
    else store.typeAnswer(question.answer);
    store.checkAnswer();
    store.nextQuestion();
  }
  store.closeOverlay();
}

const saved = (overrides: Partial<MapSave> = {}): ProgressDocument => ({
  v: 1,
  progress: {
    status: statusesFor(MAP_LESSONS, 5),
    xp: 400,
    today: 30,
    goal: 30,
    streak: 6,
    week: [1, 1, 1, 1, 1, 0, 0],
    todayIdx: 4,
    tier: null,
  },
  podiSeen: 4,
  found: ['bakery'],
  owned: ['strawhat'],
  avatar: { skin: 1, hair: 'short', hat: 'strawhat' },
  name: 'Zsófi',
  age: 'adult',
  job: 'doctor',
  outfit: 'explorer',
  ...overrides,
});

describe('MapStore, saved with the account', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts a new account from nothing', async () => {
    const { store, saves, settle } = visit({ world: 'ro0' });
    expect(store.doneCount()).toBe(0);
    expect(store.cleared()).toBe(0);
    expect(store.currentLesson()?.key).toBe('l1');
    expect(store.progress()).toMatchObject({ xp: 0, today: 0, streak: 0, tier: null });
    expect(store.progress().week).toEqual([0, 0, 0, 0, 0, 0, 0]);
    expect(store.bridge().built).toBe(0);
    // Podi is still an egg, nothing is found, and the Lab shows its "start" preset.
    expect(store.podiStage()).toBe(0);
    expect([...store.found()]).toEqual([]);
    expect(store.labStage()).toBe('start');
    expect(store.name()).toBe('Bence');
    // Entering the world shows Podi's egg: that it was seen is the only thing there is to save.
    await settle();
    expect(saves.map((document) => parseMapSave(document)?.podiSeen)).toEqual([0]);
    expect(parseMapSave(saves[0])?.progress).toEqual(store.progress());
  });

  it('saves nothing while a new account has only looked at the world selection', async () => {
    const { saves, settle } = visit();
    await settle();
    expect(saves).toEqual([]);
  });

  it('calls the learner by the account’s first name until they choose one', () => {
    const { store } = visit({}, { firstName: '  Ágnes   Mária Zsuzsanna ' });
    expect(store.name()).toBe('Ágnes Mária Zsuz');
    expect(store.typeName('   ')).toBe('Ágnes Mária Zsuz');
  });

  it('shows the Design Lab preset as chosen only when the saved progress is exactly that preset', () => {
    // The prototype's starting state is the Lab's "today".
    expect(visit({}, { saved: DEMO_MAP_SAVE }).store.labStage()).toBe('today');
    TestBed.resetTestingModule();
    expect(visit({}, { saved: saved() }).store.labStage()).toBeNull();
  });

  it('continues from what the account saved: lessons, XP, Podi, treasures and the character', () => {
    const { store } = visit({ world: 'ro0' }, { saved: saved() });
    expect(store.load()).toBe('ready');
    expect(store.doneCount()).toBe(5);
    expect(store.currentLesson()?.key).toBe('l6');
    expect(store.progress().xp).toBe(400);
    expect(store.progress().streak).toBe(6);
    expect(store.podiStage()).toBe(4);
    expect(store.evolution()).toBeNull();
    expect([...store.found()]).toEqual(['bakery']);
    expect([...store.owned()]).toEqual(['strawhat']);
    expect(store.avatar()).toMatchObject({ skin: 1, hat: 'strawhat' });
    expect(store.name()).toBe('Zsófi');
    expect(store.learnerName()).toBe('Zsófi');
    expect(store.age()).toBe('adult');
    expect(store.outfit()).toBe('explorer');
    // The Lab's "today" preview is not what is shown.
    expect(store.labStage()).toBeNull();
  });

  it('plays the evolution the learner had not seen yet when they come back', () => {
    const { store } = visit({ world: 'ro0' }, { saved: saved({ podiSeen: 3 }) });
    expect(store.podiStage()).toBe(3);
    expect(store.evolution()).toEqual({ from: 3, to: 4 });
  });

  it('ignores a saved document it does not understand, and what it does not know inside one', () => {
    const broken = visit({}, { saved: { v: 2, progress: 'gone' } });
    expect(broken.store.doneCount()).toBe(0);
    TestBed.resetTestingModule();

    const { store } = visit(
      {},
      {
        saved: saved({ age: 'ancient', job: 'wizard', outfit: 'cape', found: ['bakery', 'nope'] }),
      },
    );
    expect(store.age()).toBe('teen');
    expect(store.outfit()).toBe('none');
    expect([...store.found()]).toEqual(['bakery']);
  });

  it('saves the first lesson of a new account: the progress, the XP and the form of Podi seen', async () => {
    const { store, settle, last } = visit({ world: 'ro0' });
    await settle();
    completeCurrentLesson(store);
    await settle();
    const document = last();
    expect(document?.progress.status['l1']).toBe('done');
    expect(document?.progress.status['l2']).toBe('current');
    expect(document?.progress.xp).toBe(30);
    expect(document?.progress.xp).toBe(store.progress().xp);
    // The egg cracked: its evolution waits to be seen, so the form seen is still the egg.
    expect(document?.podiSeen).toBe(0);
    expect(store.evolution()).toEqual({ from: 0, to: 1 });
  });

  it('comes back, on another device, to exactly what was saved', async () => {
    const first = visit({ world: 'ro0' });
    completeCurrentLesson(first.store);
    first.store.discover('bakery', null);
    first.store.closeOverlay();
    first.store.typeName('Zsófi');
    first.store.chooseLook('skin', '4');
    await first.settle();
    const document = first.saves.at(-1);
    const expected = {
      done: first.store.doneCount(),
      xp: first.store.progress().xp,
      found: [...first.store.found()],
    };
    TestBed.resetTestingModule();

    const second = visit({ world: 'ro0' }, { saved: document ?? null });
    expect(second.store.doneCount()).toBe(expected.done);
    expect(second.store.progress().xp).toBe(expected.xp);
    expect([...second.store.found()]).toEqual(expected.found);
    expect(second.store.name()).toBe('Zsófi');
    expect(second.store.avatar().skin).toBe(4);
    // Nothing changed since it was read: nothing is sent back.
    await second.settle();
    expect(second.saves).toEqual([]);
  });

  it('saves the character: look, name and outfit, in one request for a burst of changes', async () => {
    const { store, saves, settle, last } = visit({ world: 'ro0' });
    await settle();
    const before = saves.length;
    store.chooseLook('skin', '4');
    store.typeName('  Zsófi  ');
    store.setOutfit('camp');
    await settle();
    expect(saves.length).toBe(before + 1);
    expect(last()).toMatchObject({
      name: 'Zsófi',
      outfit: 'camp',
      avatar: { skin: 4 },
    });
  });

  it('saves on, unchanged, the age group and the job an account holds (nothing sets them, D-069)', async () => {
    const { store, settle, last } = visit({}, { saved: saved() });
    await settle();
    store.setOutfit('camp');
    await settle();
    expect(last()).toMatchObject({ age: 'adult', job: 'doctor', outfit: 'camp' });
  });

  it('saves a treasure found and the item it gave', async () => {
    const { store, settle, last } = visit({ world: 'ro0' });
    store.discover('bakery', null);
    store.closeOverlay();
    await settle();
    expect(last()?.found).toEqual(['bakery']);
  });

  it('never saves a Design Lab preview, nor the lessons done on top of one', async () => {
    const { store, settle, last } = visit({ world: 'ro0' }, { saved: saved() });
    store.previewStage('end');
    expect(store.doneCount()).toBe(8);
    store.setOutfit('camp');
    await settle();
    // The character change is saved; the lessons are still the ones the account had.
    expect(last()?.outfit).toBe('camp');
    expect(last()?.progress.status).toEqual(statusesFor(MAP_LESSONS, 5));
    expect(last()?.progress.xp).toBe(400);
    expect(last()?.podiSeen).toBe(4);
  });

  it('does not save the preview in the address either', async () => {
    const { store, saves, settle } = visit({ world: 'ro0', done: '9' });
    expect(store.doneCount()).toBe(8);
    await settle();
    expect(saves).toEqual([]);
  });

  it('sends what waits at once when asked (before signing out), and nothing after the account left', async () => {
    const { store, saves } = visit({ world: 'ro0' });
    store.setOutfit('camp');
    TestBed.tick();
    expect(saves).toEqual([]);
    await store.saved();
    expect(saves.length).toBe(1);

    store.stopSaving();
    store.setOutfit('doctor');
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
    await store.saved();
    expect(saves.length).toBe(1);
  });
});

describe('the saved map document', () => {
  it('is read only in its own format', () => {
    expect(parseMapSave(saved())).not.toBeNull();
    for (const raw of [
      null,
      undefined,
      'text',
      {},
      { ...saved(), v: 2 },
      { ...saved(), podiSeen: 9 },
      { ...saved(), name: 'x'.repeat(41) },
      { ...saved(), progress: { xp: -1 } },
    ])
      expect(parseMapSave(raw)).toBeNull();
  });

  it('keeps the number of lessons done when the lessons of the map changed', () => {
    const progress = parseMapSave(saved())?.progress;
    if (!progress) throw new Error('expected a document');
    expect(restoreProgress(MAP_LESSONS, progress).status).toEqual(progress.status);
    const fewer = MAP_LESSONS.slice(0, 6);
    const restored = restoreProgress(fewer, progress);
    expect(Object.keys(restored.status)).toEqual(fewer.map(({ key }) => key));
    expect(Object.values(restored.status).filter((s) => s === 'done')).toHaveLength(5);
    expect(restored.xp).toBe(400);
  });
});
