import { TestBed } from '@angular/core/testing';
import type { Params } from '@angular/router';
import { MAP_LESSONS } from '../../../core/domain/map/testing/map-lessons';
import { parseMapSave } from './map-save';
import { PATH_WORLD } from '../../../core/domain/map/world-space';
import { MapStore, SAVE_DELAY_MS } from './map-store.service';
import { MAP_WORLD } from './map-world';
import { DEMO_MAP_SAVE, mapVisit, type MapVisitOptions } from './testing';

// The daily learning-time goal and the suggestions for reaching it (D-048).

const MIN = 60_000;
/** A Tuesday morning; the learner's clock, not a time zone's. */
const MORNING = new Date(2026, 11, 22, 9, 0);

/** A visit to the classic map (a checkpoint is its lesson there), or with `path` to the learning path's. */
function visit(query: Params = {}, options: MapVisitOptions = {}, path = false) {
  const made = mapVisit({ world: 'ro0', ...query }, options);
  TestBed.configureTestingModule({
    providers: [MapStore, ...(path ? [{ provide: MAP_WORLD, useValue: PATH_WORLD }] : [])],
  });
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
const pass = (ms: number) => {
  vi.advanceTimersByTime(ms);
};
const targets = (store: MapStore) => store.suggestions().map((s) => [s.why, s.target]);

describe('MapStore, the daily learning time (D-048)', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ now: MORNING });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts the day at nothing learned, against a goal of ten minutes', () => {
    const { store } = visit();
    expect(store.studyGoal()).toEqual({ minutes: 0, goal: 10, left: 10, reached: false });
  });

  it('counts the time a lesson is open, added when it closes', () => {
    const { store } = visit();
    store.openSheet('l4', 'node-l4');
    pass(5 * MIN);
    // Reading a lesson's sheet is not learning yet.
    expect(store.startLesson('l4')).toBe(true);
    pass(3 * MIN + 20_000);
    expect(store.studyGoal().minutes).toBe(0);
    store.closeOverlay();
    expect(store.studyGoal()).toMatchObject({ minutes: 3, left: 7, reached: false });
  });

  it('counts a teaching page, the talk with Podi and the roleplay, and nothing else', () => {
    const { store } = visit({}, {}, true);
    expect(store.openChapter('l4', 'node-l4')).toBe(true);
    pass(2 * MIN);
    store.closeOverlay();
    expect(store.studyGoal().minutes).toBe(2);
    store.openTalk();
    pass(MIN);
    store.closeOverlay();
    store.openRoleplay();
    pass(MIN);
    store.closeOverlay();
    expect(store.studyGoal().minutes).toBe(4);

    store.openAudio('sound-btn');
    pass(9 * MIN);
    store.closeOverlay();
    store.openStudio('studio-open-2');
    pass(9 * MIN);
    store.closeOverlay();
    store.openAudio('sound-btn');
    pass(9 * MIN);
    store.closeOverlay();
    pass(9 * MIN);
    expect(store.studyGoal().minutes).toBe(4);
  });

  it('adds the time when one thing that counts gives way to one that does not', () => {
    const { store } = visit({}, {}, true);
    store.openChapter('l4', 'node-l4');
    pass(2 * MIN);
    // The chapter's lessons open over its page: a step's sheet, which is not learning yet.
    store.openStep('l4.1');
    expect(store.studyGoal().minutes).toBe(2);
    pass(5 * MIN);
    store.closeOverlay();
    expect(store.studyGoal().minutes).toBe(2);
  });

  it('stops while the page is hidden, and goes on when it is shown again', () => {
    const { store } = visit();
    store.startLesson('l4');
    pass(2 * MIN);
    store.studyVisible(false);
    expect(store.studyGoal().minutes).toBe(2);
    pass(45 * MIN);
    store.studyVisible(true);
    pass(MIN);
    store.closeOverlay();
    expect(store.studyGoal().minutes).toBe(3);
    // Hidden and shown with nothing open: nothing is counted.
    store.studyVisible(false);
    store.studyVisible(true);
    pass(5 * MIN);
    store.studyVisible(false);
    expect(store.studyGoal().minutes).toBe(3);
  });

  it('counts at most twenty minutes for one thing left open', () => {
    const { store } = visit();
    store.startLesson('l4');
    pass(3 * 60 * MIN);
    store.closeOverlay();
    expect(store.studyGoal()).toMatchObject({ minutes: 20, left: 0, reached: true });
  });

  it('starts from nothing on a new day, once the clock is read', () => {
    const { store } = visit();
    store.startLesson('l4');
    pass(12 * MIN);
    store.closeOverlay();
    expect(store.studyGoal().reached).toBe(true);
    vi.setSystemTime(new Date(2026, 11, 23, 0, 1));
    store.tick();
    expect(store.studyGoal()).toMatchObject({ minutes: 0, reached: false });
  });

  it('saves the day’s time with the account, and reads it back on the next visit', async () => {
    const first = visit({}, { userId: 'user-1' });
    await first.settle();
    first.store.startLesson('l4');
    pass(4 * MIN);
    first.store.closeOverlay();
    await first.settle();
    expect(first.last()?.study).toEqual({ day: '2026-12-22', seconds: 240 });

    TestBed.resetTestingModule();
    const next = visit(
      {},
      { saved: { ...DEMO_MAP_SAVE, study: { day: '2026-12-22', seconds: 240 } } },
    );
    expect(next.store.studyGoal().minutes).toBe(4);
    TestBed.resetTestingModule();
    // Another day's time counts for nothing, and one not in its format is left out with the rest read.
    const stale = visit(
      {},
      { saved: { ...DEMO_MAP_SAVE, study: { day: '2026-12-21', seconds: 900 } } },
    );
    expect(stale.store.studyGoal().minutes).toBe(0);
    TestBed.resetTestingModule();
    const broken = visit({}, { saved: { ...DEMO_MAP_SAVE, study: { day: 'today', seconds: -1 } } });
    expect(broken.store.studyGoal().minutes).toBe(0);
    expect(broken.store.progress().xp).toBe(340);
  });

  it('sends what was learned as soon as the page is hidden, with the lesson still open', async () => {
    const { store, settle, saves, last } = visit({}, { userId: 'user-1' });
    await settle();
    const before = saves.length;
    store.startLesson('l4');
    pass(2 * MIN);
    // As the page does when it is hidden: the time is added, then what waits is sent, with no drawing in between.
    store.studyVisible(false);
    await store.saved();
    expect(saves).toHaveLength(before + 1);
    expect(last()?.study).toEqual({ day: '2026-12-22', seconds: 120 });
    // Hidden again with nothing new: nothing is sent.
    store.studyVisible(false);
    await store.saved();
    expect(saves).toHaveLength(before + 1);
  });

  it('does not save anything for a visit that learned nothing', async () => {
    const { store, settle, saves } = visit({}, { userId: 'user-1' });
    await settle();
    const before = saves.length;
    store.openStudio('studio-open-2');
    pass(5 * MIN);
    store.closeOverlay();
    await settle();
    expect(saves).toHaveLength(before);
    expect(parseMapSave(DEMO_MAP_SAVE)?.study).toBeUndefined();
  });
});

describe('MapStore, what to learn now (D-048)', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ now: MORNING });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('suggests the checkpoint’s lesson and the one finished last, on the classic map', () => {
    const { store } = visit();
    expect(store.suggestions()).toEqual([
      { target: { kind: 'lesson', key: 'l4', test: false }, why: 'bridge', minutes: 3 },
      { target: { kind: 'lesson', key: 'l3', test: false }, why: 'repeat', minutes: 3 },
    ]);
  });

  it('suggests the chapter’s next lesson on the learning path, or its teaching page before it is started', () => {
    const started = visit({ steps: '2' }, {}, true);
    expect(targets(started.store)).toEqual([
      ['bridge', { kind: 'step', id: 'l4.3', key: 'l4', n: 3 }],
      ['repeat', { kind: 'step', id: 'l3.5', key: 'l3', n: 5 }],
    ]);
    TestBed.resetTestingModule();
    const fresh = visit({ done: '0' }, {}, true);
    expect(targets(fresh.store)).toEqual([['chapter', { kind: 'chapter', key: 'l1' }]]);
  });

  it('suggests the level test when it is next, and only a repeat when everything is finished', () => {
    const test = visit({ done: '6' }, {}, true);
    expect(targets(test.store)[0]).toEqual(['test', { kind: 'lesson', key: 'p1', test: true }]);
    expect(test.store.suggestions().map((s) => s.minutes)).toEqual([6, 3]);
    TestBed.resetTestingModule();
    const all = visit({ done: '9' }, {}, true);
    expect(targets(all.store)).toEqual([['repeat', { kind: 'step', id: 'l8.5', key: 'l8', n: 5 }]]);
  });

  it('changes with the day: the goal reached makes the next lesson an extra and drops the repeat', () => {
    const { store } = visit();
    expect(store.suggestions().map((s) => s.why)).toEqual(['bridge', 'repeat']);
    store.startLesson('l4');
    pass(11 * MIN);
    store.closeOverlay();
    expect(store.suggestions().map((s) => s.why)).toEqual(['extra']);
    vi.setSystemTime(new Date(2026, 11, 23, 8, 0));
    store.tick();
    expect(store.suggestions().map((s) => s.why)).toEqual(['bridge', 'repeat']);
  });
});
