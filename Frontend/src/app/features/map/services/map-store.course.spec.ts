import { TestBed } from '@angular/core/testing';
import type { Params } from '@angular/router';
import { stepCount } from '../../../core/domain/map/lesson-path';
import { applyDone, initialProgress } from '../../../core/domain/map/map-progress';
import { MAP_LESSONS } from '../../../core/domain/map/testing/map-lessons';
import { PATH_WORLD } from '../../../core/domain/map/world-space';
import { parseMapSave } from './map-save';
import { MapStore, SAVE_DELAY_MS } from './map-store.service';
import { MAP_WORLD } from './map-world';
import { DEMO_MAP_SAVE, mapVisit, type MapVisitOptions } from './testing';

// The course's lessons on the learning path (Phase 10, D-061): Greetings' three lessons, what finishing one records
// and what it earns. The reward rules are the chapter's own, unchanged; these tests pin that nothing else is added.

const MIN = 60_000;
const MORNING = new Date(2026, 11, 22, 9, 0);
const PERFECT = { first: 20, total: 20 };

/** A visit to the learning path's map; with `path` false, to the classic map. */
function visit(query: Params = {}, options: MapVisitOptions = {}, path = true) {
  const made = mapVisit({ world: 'ro0', ...query }, options);
  TestBed.configureTestingModule({
    providers: [MapStore, ...(path ? [{ provide: MAP_WORLD, useValue: PATH_WORLD }] : [])],
  });
  const store = TestBed.inject(MapStore);
  made.lessons.next(MAP_LESSONS);
  const settle = async () => {
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
    await store.saved();
    await vi.advanceTimersByTimeAsync(0);
  };
  return { ...made, store, settle, last: () => parseMapSave(made.saves.at(-1)) };
}
/** A learner at the very start: Greetings is the current chapter, started, with its first `steps` lessons done. */
const greetings = (steps = 0) =>
  visit({ done: '0', chapter: 'start', ...(steps ? { steps: String(steps) } : {}) });
/**
 * A new account, which has saved nothing: Greetings is its first chapter. The address previews nothing here, so
 * what the learner does is saved (a preview of the address never is).
 */
function account(lessonsDone = 0) {
  const made = visit({}, { saved: null });
  made.store.startChapter('l1');
  for (let n = 1; n <= lessonsDone; n++) {
    made.store.startCourse(`l1.${String(n)}`);
    made.store.finishCourse(PERFECT);
  }
  return made;
}
/** What a reward would change: XP, the day's count, the streak, the bridge, the chapters done and Podi. */
const rewards = (store: MapStore) => ({
  xp: store.progress().xp,
  today: store.progress().today,
  streak: store.progress().streak,
  planks: store.bridge().built,
  done: store.doneCount(),
  cleared: store.cleared(),
  podi: store.podiStage(),
  evolution: store.evolution(),
});
const stones = (store: MapStore, chapter: string): string =>
  Array.from({ length: stepCount(chapter) }, (_, i) => i + 1)
    .map((n) => (store.pathRecord().done[`${chapter}.${String(n)}`] ? 'x' : '-'))
    .join('');

describe('MapStore, the course lessons on the path (D-061)', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ now: MORNING });
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('opening a lesson', () => {
    it('opens the current lesson over the map, by its stable lesson id', () => {
      const { store } = greetings();
      expect(store.course()).toBeNull();
      expect(store.pathHere()?.id).toBe('l1.1');
      expect(store.startCourse('l1.1')).toBe(true);
      expect(store.course()).toEqual({ step: 'l1.1', lesson: 'P01L01' });
      // one lesson at a time
      expect(store.startCourse('l1.1')).toBe(false);
      expect(store.course()).toEqual({ step: 'l1.1', lesson: 'P01L01' });
    });

    it('keeps the order: a later lesson stays locked, with the path’s own message', () => {
      const { store } = greetings();
      for (const id of ['l1.2', 'l1.3']) {
        expect(store.startCourse(id)).toBe(false);
        expect(store.toast()?.text).toBe('Ez a lecke még zárva van. Haladj sorban!');
      }
      expect(store.course()).toBeNull();
    });

    it('waits for Start on the chapter’s teaching page, like every lesson', () => {
      const { store } = visit({ done: '0' });
      expect(store.chapterWaits('l1')).toBe(true);
      expect(store.startCourse('l1.1')).toBe(false);
      expect(store.course()).toBeNull();
    });

    it('opens nothing for a lesson that is not of the course, an unknown id, or off the path map', () => {
      const { store } = visit({ chapter: 'start' }); // chapter 4 is current: its lessons are not course lessons
      for (const id of ['l4.1', 'l4.5', 'l1.4', 'l1.5', 'l9.1', 'p1.1', '', '__proto__.1'])
        expect(store.startCourse(id), id).toBe(false);
      expect(store.course()).toBeNull();
      TestBed.resetTestingModule();
      const classic = visit({ done: '0' }, {}, false).store;
      expect(classic.pathOn).toBe(false);
      expect(classic.startCourse('l1.1')).toBe(false);
      expect(classic.finishCourse(PERFECT)).toBeNull();
    });

    it('lets a finished lesson be repeated', () => {
      const { store } = greetings(2);
      expect(store.startCourse('l1.1')).toBe(true);
      store.closeCourse();
      expect(store.startCourse('l1.2')).toBe(true);
    });
  });

  describe('leaving a lesson before its end', () => {
    it('records nothing and awards nothing', () => {
      const { store } = greetings();
      const before = rewards(store),
        rec = store.pathRecord();
      store.startCourse('l1.1');
      store.closeCourse();
      expect(store.course()).toBeNull();
      expect(store.pathRecord()).toBe(rec);
      expect(rewards(store)).toEqual(before);
      expect(store.pathHere()?.id).toBe('l1.1');
      store.closeCourse(); // nothing open: nothing happens
      expect(store.course()).toBeNull();
    });
  });

  describe('finishing lessons 1 and 2', () => {
    it('records the lesson on the path and walks on to the next stone, without any reward', () => {
      const { store } = greetings();
      const before = rewards(store);
      store.startCourse('l1.1');
      expect(store.finishCourse({ first: 17, total: 20 })).toBe('recorded');
      expect(store.course()).toBeNull();
      expect(stones(store, 'l1')).toBe('x--');
      expect(store.pathHere()?.id).toBe('l1.2');
      expect(store.pathView()?.stepWalk).toEqual([
        (PATH_WORLD.RIDX[0] ?? 0) + 1,
        (PATH_WORLD.RIDX[0] ?? 0) + 2,
      ]);
      expect(store.overlayFocus()).toBe('step-l1-2');
      // no reward screen, no XP, no plank, no streak, no growth: only the chapter's last lesson has them
      expect(store.overlay()).toBeNull();
      expect(rewards(store)).toEqual(before);
      store.startCourse('l1.2');
      expect(store.finishCourse(PERFECT)).toBe('recorded');
      expect(stones(store, 'l1')).toBe('xx-');
      expect(store.pathHere()?.id).toBe('l1.3');
      expect(rewards(store)).toEqual(before);
      expect(store.chapterDone('l1')).toBe(false);
    });

    it('records the same whatever the score is: a low score never blocks the path', () => {
      const { store } = greetings();
      store.startCourse('l1.1');
      expect(store.finishCourse({ first: 0, total: 20 })).toBe('recorded');
      expect(stones(store, 'l1')).toBe('x--');
    });

    it('records a lesson once: a second report is ignored, and repeating the lesson changes nothing', () => {
      const { store } = greetings();
      store.startCourse('l1.1');
      expect(store.finishCourse(PERFECT)).toBe('recorded');
      expect(store.finishCourse(PERFECT)).toBeNull(); // the layer reported twice
      const rec = store.pathRecord(),
        before = rewards(store);
      // the learner repeats lesson 1
      expect(store.startCourse('l1.1')).toBe(true);
      expect(store.finishCourse(PERFECT)).toBe('replay');
      expect(store.pathRecord()).toBe(rec);
      expect(rewards(store)).toEqual(before);
      expect(store.pathHere()?.id).toBe('l1.2');
    });

    it('saves the lesson with the map: it is there after the save', async () => {
      const { store, settle, last } = account();
      await settle();
      store.startCourse('l1.1');
      store.finishCourse(PERFECT);
      await settle();
      expect(last()?.path).toEqual({ v: 2, done: { 'l1.1': 1 }, legacy: {}, intro: { l1: 1 } });
    });
  });

  describe('finishing lesson 3, the chapter’s closing lesson', () => {
    it('cannot be finished before lessons 1 and 2', () => {
      const { store } = greetings(1);
      expect(store.startCourse('l1.3')).toBe(false);
      expect(store.finishCourse(PERFECT)).toBeNull();
      expect(store.chapterDone('l1')).toBe(false);
    });

    it('earns the chapter’s own reward, once: the reward screen, 30 XP, the plank, the next chapter', () => {
      const { store } = greetings(2);
      const before = rewards(store);
      expect(store.startCourse('l1.3')).toBe(true);
      expect(store.finishCourse({ first: 18, total: 20 })).toBe('reward');
      expect(store.course()).toBeNull();
      expect(store.overlay()?.overlay).toEqual({ type: 'lesson' });
      // the reward screen shows the lesson's own score, of twenty
      expect(store.session()?.done).toBe(true);
      expect(store.session()?.score).toEqual({ first: 18, total: 20 });
      expect(store.session()?.result).toMatchObject({ gain: 30, tier: null });
      expect(store.overlayProgress().xp).toBe(before.xp + 30);
      // a second report while the reward is shown earns nothing more
      expect(store.finishCourse(PERFECT)).toBeNull();
      store.closeOverlay();
      expect(stones(store, 'l1')).toBe('xxx');
      expect(store.chapterDone('l1')).toBe(true);
      expect(store.progress().xp).toBe(before.xp + 30);
      expect(store.progress().today).toBe(before.today + 30);
      expect(store.doneCount()).toBe(before.done + 1);
      expect(store.bridge().built).toBeGreaterThanOrEqual(before.planks);
      // the next chapter is unlocked and waits for Start on its teaching page
      expect(store.currentLesson()?.key).toBe('l2');
      expect(store.chapterWaits('l2')).toBe(true);
      // the walk to it starts from Greetings' third and last stone
      expect(store.pathView()?.start).toEqual(PATH_WORLD.STEPS.find((s) => s.id === 'l1.3')?.at);
    });

    it('pays the same reward whatever the score: the score is shown, it is not a second reward', () => {
      const low = greetings(2).store;
      const xp = low.progress().xp;
      low.startCourse('l1.3');
      low.finishCourse({ first: 3, total: 20 });
      low.closeOverlay();
      expect(low.progress().xp).toBe(xp + 30);
      expect(low.chapterDone('l1')).toBe(true);
    });

    it('replays for the chapter’s small reward, and for nothing else again', () => {
      const { store } = greetings(2);
      store.startCourse('l1.3');
      store.finishCourse(PERFECT);
      store.closeOverlay();
      store.pathView()?.waveStarted('l1');
      store.settleMarker();
      const before = rewards(store),
        rec = store.pathRecord();
      expect(store.startCourse('l1.3')).toBe(true);
      expect(store.finishCourse(PERFECT)).toBe('reward');
      expect(store.session()?.result).toMatchObject({ gain: 5, plank: false });
      store.closeOverlay();
      expect(rewards(store)).toEqual({ ...before, xp: before.xp + 5, today: before.today + 5 });
      expect(store.pathRecord()).toEqual(rec);
      expect(store.currentLesson()?.key).toBe('l2');
      // lessons 1 and 2 of the finished chapter still earn nothing
      store.startCourse('l1.1');
      expect(store.finishCourse(PERFECT)).toBe('replay');
      expect(rewards(store)).toEqual({ ...before, xp: before.xp + 5, today: before.today + 5 });
    });

    it('saves the finished chapter with three lessons, and no lesson 4 or 5', async () => {
      const { store, settle, last } = account(2);
      store.startCourse('l1.3');
      store.finishCourse(PERFECT);
      store.closeOverlay();
      await settle();
      const saved = last();
      expect(Object.keys(saved?.path?.done ?? {}).sort()).toEqual(['l1.1', 'l1.2', 'l1.3']);
      expect(saved?.progress.status['l1']).toBe('done');
      expect(saved?.progress.status['l2']).toBe('current');
    });
  });

  describe('a save made when Greetings had five placeholder lessons', () => {
    const fresh = applyDone(MAP_LESSONS, initialProgress(MAP_LESSONS), 0);
    const saved = (done: Record<string, 1>) => ({
      ...DEMO_MAP_SAVE,
      progress: { ...fresh, xp: 120, streak: 2 },
      path: { v: 2, done, legacy: {}, intro: { l1: 1 } },
    });

    it('is read without losing anything earned: the learner goes on with the chapter’s closing lesson', async () => {
      const { store, settle, saves } = visit(
        {},
        { saved: saved({ 'l1.1': 1, 'l1.2': 1, 'l1.3': 1, 'l1.4': 1 }) },
      );
      expect(store.progress().xp).toBe(120);
      expect(store.progress().streak).toBe(2);
      expect(stones(store, 'l1')).toBe('xx-');
      expect(store.chapterWaits('l1')).toBe(false);
      expect(store.pathHere()?.id).toBe('l1.3');
      // whatever the map writes back holds what was earned, and the marks that still mean something
      await settle();
      for (const document of saves) {
        const back = parseMapSave(document);
        expect(back?.progress.xp).toBe(120);
        expect(back?.progress.status['l1']).toBe('current');
        expect(back?.path?.done).toEqual({ 'l1.1': 1, 'l1.2': 1 });
        expect(back?.path?.intro).toEqual({ l1: 1 });
      }
      // the closing lesson finishes the chapter as it always did
      expect(store.startCourse('l1.3')).toBe(true);
      expect(store.finishCourse(PERFECT)).toBe('reward');
      store.closeOverlay();
      expect(store.progress().xp).toBe(150);
      expect(store.chapterDone('l1')).toBe(true);
    });

    it('drops the marks of lessons 4 and 5 the next time the map is saved, and nothing else', async () => {
      const { store, settle, last } = visit({}, { saved: saved({ 'l1.1': 1, 'l1.2': 1 }) });
      expect(stones(store, 'l1')).toBe('xx-');
      store.setOutfit('camp');
      await settle();
      expect(last()?.path).toEqual({
        v: 2,
        done: { 'l1.1': 1, 'l1.2': 1 },
        legacy: {},
        intro: { l1: 1 },
      });
      expect(last()?.progress.xp).toBe(120);
    });
  });

  describe('the daily learning time (D-048)', () => {
    it('counts the time a course lesson is open, like any lesson; a lesson left counts too', () => {
      const { store } = greetings();
      store.startCourse('l1.1');
      vi.advanceTimersByTime(3 * MIN);
      store.closeCourse();
      expect(store.studyGoal().minutes).toBe(3);
      vi.advanceTimersByTime(5 * MIN); // the map alone is not learning
      store.startCourse('l1.1');
      vi.advanceTimersByTime(2 * MIN);
      store.finishCourse(PERFECT);
      expect(store.studyGoal().minutes).toBe(5);
    });

    it('stops while the page is hidden', () => {
      const { store } = greetings();
      store.startCourse('l1.1');
      vi.advanceTimersByTime(2 * MIN);
      store.studyVisible(false);
      vi.advanceTimersByTime(30 * MIN);
      store.studyVisible(true);
      vi.advanceTimersByTime(MIN);
      store.closeCourse();
      expect(store.studyGoal().minutes).toBe(3);
    });
  });
});
