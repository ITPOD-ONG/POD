import { TestBed } from '@angular/core/testing';
import type { Params } from '@angular/router';
import { stepCount } from '../../../core/domain/map/lesson-path';
import { approvedChapterFixture } from '../../../core/domain/map/testing/chapter-fixture';
import { MAP_LESSONS } from '../../../core/domain/map/testing/map-lessons';
import { PATH_WORLD } from '../../../core/domain/map/world-space';
import { CHAPTER_PACK } from './chapter-pack';
import { MapStore } from './map-store.service';
import { MAP_WORLD } from './map-world';
import { mapVisit } from './testing';

/** A visit to the map with the learning path (the default; the classic map's store is map-store.service.spec.ts). */
function visit(query: Params = {}, pack?: unknown) {
  const { lessons } = mapVisit(query);
  TestBed.configureTestingModule({
    providers: [
      MapStore,
      { provide: MAP_WORLD, useValue: PATH_WORLD },
      { provide: CHAPTER_PACK, useValue: pack },
    ],
  });
  const store = TestBed.inject(MapStore);
  lessons.next(MAP_LESSONS);
  return store;
}
/** Answers every question of the lesson under way right at the first attempt. */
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
/** What a reward would change: XP, the day's count, the streak, the bridge and Podi. */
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

describe('MapStore on the learning path', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('names the next place for the greeting\'s "Start the lesson": a chapter to read, then its lessons (D-054)', () => {
    const store = visit({ world: 'ro0' });
    const first = store.nextTarget();
    if (first?.kind !== 'chapter') throw new Error('expected a chapter to start');
    expect(store.startChapter(first.key)).toBe(true);
    expect(store.nextTarget()).toEqual({
      kind: 'step',
      id: `${first.key}.1`,
      key: first.key,
      n: 1,
    });
    TestBed.resetTestingModule();
    expect(visit({ world: 'ro0', steps: '2' }).nextTarget()).toMatchObject({ kind: 'step', n: 3 });
  });

  it('is on for every address but ?path=classic, and off without a path world', () => {
    expect(visit({ world: 'ro0' }).pathOn).toBe(true);
    TestBed.resetTestingModule();
    mapVisit({ world: 'ro0' });
    TestBed.configureTestingModule({ providers: [MapStore] });
    const classic = TestBed.inject(MapStore);
    expect(classic.pathOn).toBe(false);
    expect(classic.pathView()).toBeNull();
    expect(classic.openStep('l4.1')).toBe(false);
    expect(classic.startChapter('l4')).toBe(false);
    expect(classic.completeStep('l4.1')).toBe(false);
  });

  describe('the chapter gate', () => {
    it('makes the unlocked chapter the target until Start on its teaching page', () => {
      const store = visit({ world: 'ro0' });
      // chapters 1–3 came finished with the seed: all their lessons count as done
      expect(store.chapterDone('l1')).toBe(true);
      expect(store.chapterDone('l3')).toBe(true);
      expect(store.chapterDone('l4')).toBe(false);
      expect(store.currentLesson()?.key).toBe('l4');
      expect(store.chapterWaits('l4')).toBe(true);
      expect(store.pathHere()).toBeNull();
      const view = store.pathView();
      // the learner stands on the chapter's checkpoint, and the progress line ends there
      expect(view?.onStone).toBe(false);
      expect(view?.start).toBeNull();
      expect(view?.dest).toEqual(PATH_WORLD.N[3]);
      expect(store.roadIndex(3)).toBe(PATH_WORLD.RIDX[3]);
    });

    it('opens the teaching page from the checkpoint, and the chapter sheet while it is locked', () => {
      const store = visit({ world: 'ro0' });
      store.openSheet('l4', 'node-l4');
      expect(store.overlay()?.overlay).toEqual({ type: 'chapter', id: 'l4', tab: null });
      expect(store.closeOverlay().focus).toBe('node-l4');
      store.openSheet('l6', 'node-l6');
      expect(store.overlay()?.overlay).toEqual({ type: 'cat', id: 'l6' });
      store.closeOverlay();
      // a finished chapter stays open for revision
      store.openSheet('l1', 'node-l1');
      expect(store.overlay()?.overlay).toEqual({ type: 'chapter', id: 'l1', tab: null });
      store.closeOverlay();
      // the level test is not a chapter: its own sheet, as before
      store.openSheet('p1', 'node-p1');
      expect(store.overlay()?.overlay).toEqual({ type: 'sheet', id: 'p1' });
    });

    it('keeps the lessons locked while the chapter waits, whatever asks', () => {
      const store = visit({ world: 'ro0' });
      const before = rewards(store);
      expect(store.completeStep('l4.1')).toBe(false);
      expect(store.toast()?.text).toBe('Ez a lecke még zárva van. Haladj sorban!');
      expect(store.startLesson('l4')).toBe(false);
      expect(store.session()).toBeNull();
      expect(stones(store, 'l4')).toBe('-----');
      expect(rewards(store)).toEqual(before);
    });

    it('starts the chapter with Start: lesson 1 opens, the learner walks to it, nothing is awarded', () => {
      const store = visit({ world: 'ro0' });
      const before = rewards(store);
      store.openSheet('l4', 'node-l4');
      expect(store.overlayRedraws()).toBe(false);
      expect(store.startChapter('l4')).toBe(true);
      expect(store.overlayRedraws()).toBe(true);
      expect(store.chapterWaits('l4')).toBe(false);
      expect(store.pathHere()?.id).toBe('l4.1');
      const view = store.pathView();
      expect(view?.stepWalk).toEqual([PATH_WORLD.RIDX[3], (PATH_WORLD.RIDX[3] ?? 0) + 1]);
      expect(view?.start).toEqual(PATH_WORLD.N[3]);
      // focus goes to the stone the learner walks to
      expect(store.closeOverlay().focus).toBe('step-l4-1');
      expect(rewards(store)).toEqual(before);
      // the walk is taken once
      view?.takeStepWalk();
      expect(store.pathView()?.stepWalk).toBeNull();
      expect(store.pathView()?.onStone).toBe(true);
    });

    it('starts a chapter only once, and never a locked or unknown one', () => {
      const store = visit({ world: 'ro0' });
      expect(store.startChapter('l6')).toBe(false);
      expect(store.startChapter('p1')).toBe(false);
      expect(store.startChapter('nope')).toBe(false);
      expect(store.startChapter('l4')).toBe(true);
      const rec = store.pathRecord();
      store.pathView()?.takeStepWalk();
      // again: allowed to close the page, but nothing changes and nobody walks
      expect(store.startChapter('l4')).toBe(true);
      expect(store.pathRecord()).toBe(rec);
      expect(store.pathView()?.stepWalk).toBeNull();
    });

    it('applies ?chapter=start and ?steps=N once, to the current chapter only', () => {
      expect(visit({ world: 'ro0', chapter: 'start' }).pathHere()?.id).toBe('l4.1');
      TestBed.resetTestingModule();
      const store = visit({ world: 'ro0', steps: '2' });
      expect(stones(store, 'l4')).toBe('xx---');
      expect(store.pathHere()?.id).toBe('l4.3');
      TestBed.resetTestingModule();
      // never the chapter's own lesson: at most four of five, and no reward for any
      const four = visit({ world: 'ro0', steps: '9' });
      expect(stones(four, 'l4')).toBe('xxxx-');
      expect(four.pathHere()?.id).toBe('l4.5');
      TestBed.resetTestingModule();
      // …and at most two of Greetings' three (D-061)
      const most = visit({ world: 'ro0', steps: '9', done: '0' });
      expect(stones(most, 'l1')).toBe('xx-');
      expect(most.pathHere()?.id).toBe('l1.3');
      expect(most.progress().xp).toBe(0);
      expect(most.doneCount()).toBe(0);
    });
  });

  describe('the order of the lessons', () => {
    it('marks pending lessons done one after the other, and walks on each time without a reward', () => {
      const store = visit({ world: 'ro0', chapter: 'start' });
      const before = rewards(store);
      expect(store.openStep('l4.1')).toBe(true);
      expect(store.overlay()?.overlay).toEqual({ type: 'step', id: 'l4.1' });
      expect(store.completeStep('l4.1')).toBe(true);
      expect(store.pathView()?.stepWalk).toEqual([
        (PATH_WORLD.RIDX[3] ?? 0) + 1,
        (PATH_WORLD.RIDX[3] ?? 0) + 2,
      ]);
      expect(store.closeOverlay().focus).toBe('step-l4-2');
      expect(stones(store, 'l4')).toBe('x----');
      expect(store.pathHere()?.id).toBe('l4.2');
      expect(rewards(store)).toEqual(before);
    });

    it('refuses a lesson out of order even when the action is sent directly', () => {
      const store = visit({ world: 'ro0', chapter: 'start' });
      const before = rewards(store);
      for (const id of ['l4.2', 'l4.3', 'l4.4', 'l4.5', 'l5.1', 'l9.1', 'l4', '', '__proto__.1']) {
        expect(store.completeStep(id)).toBe(false);
        expect(store.toast()?.text).toBe('Ez a lecke még zárva van. Haladj sorban!');
      }
      expect(stones(store, 'l4')).toBe('-----');
      // the chapter's own lesson cannot be started before lessons 1–4, from its sheet or from anywhere else
      expect(store.startLesson('l4')).toBe(false);
      expect(store.session()).toBeNull();
      expect(rewards(store)).toEqual(before);
    });

    it('never records the chapter’s own lesson by marking it: it is a real lesson', () => {
      const store = visit({ world: 'ro0', steps: '4' });
      const before = rewards(store);
      expect(store.completeStep('l4.5')).toBe(false);
      expect(stones(store, 'l4')).toBe('xxxx-');
      expect(rewards(store)).toEqual(before);
    });

    it('marking a lesson again changes nothing', () => {
      const store = visit({ world: 'ro0', steps: '2' });
      const rec = store.pathRecord();
      expect(store.completeStep('l4.1')).toBe(true);
      expect(store.pathRecord()).toBe(rec);
      expect(store.pathView()?.stepWalk).toBeNull();
    });

    it('opens a sheet only for a lesson on the map, and returns focus to its stone or its chapter', () => {
      const store = visit({ world: 'ro0', steps: '2' });
      expect(store.openStep('l4.9')).toBe(false);
      expect(store.openStep('p1.1')).toBe(false);
      expect(store.openStep('l4.3')).toBe(true);
      expect(store.closeOverlay().focus).toBe('step-l4-3');
      // a finished or locked lesson is opened from the chapter's rows: focus returns to the chapter
      expect(store.openStep('l4.1')).toBe(true);
      expect(store.closeOverlay().focus).toBe('node-l4');
    });
  });

  describe('the chapter’s milestone', () => {
    function finishChapter(store: MapStore, key: string): void {
      store.openStep(`${key}.5`);
      expect(store.startLesson(key)).toBe(true);
      answer(store);
    }

    it('happens once, when the chapter’s own lesson is finished: reward, plank, the next chapter', () => {
      const store = visit({ world: 'ro0', steps: '4' });
      const before = rewards(store);
      finishChapter(store, 'l4');
      expect(store.overlayProgress().xp).toBe(before.xp + 30);
      store.closeOverlay();
      expect(stones(store, 'l4')).toBe('xxxxx');
      expect(store.chapterDone('l4')).toBe(true);
      expect(store.progress().xp).toBe(before.xp + 30);
      expect(store.doneCount()).toBe(before.done + 1);
      expect(store.bridge().built).toBeGreaterThanOrEqual(before.planks);
      // the next chapter is unlocked and waits for Start on its teaching page
      expect(store.currentLesson()?.key).toBe('l5');
      expect(store.chapterWaits('l5')).toBe(true);
      expect(store.pathHere()).toBeNull();
      // the walk to it starts from the chapter's last stone, along the road
      const view = store.pathView();
      expect(store.markerFrom()).toBe(3);
      expect(view?.start).toEqual(PATH_WORLD.STEPS.find((s) => s.id === 'l4.5')?.at);
      const via = view?.via(3, 4);
      expect(via?.[0]).toEqual(view?.start);
      expect(via?.[via.length - 1]).toEqual(PATH_WORLD.N[4]);
    });

    it('turns the stones mint in a wave once, held while a sheet covers the map', () => {
      const store = visit({ world: 'ro0', steps: '4' });
      expect(store.pathView()?.held.size).toBe(0);
      finishChapter(store, 'l4');
      // the reward screen is still open: nothing is new on the map yet
      expect(store.pathView()?.held.has('l4')).toBe(false);
      store.closeOverlay();
      const drawn = store.pathView();
      expect(drawn?.held.has('l4')).toBe(true);
      expect(drawn?.clear).toBe(true);
      expect(drawn?.covered()).toBe(false);
      // a sheet opens before the wave starts (Podi's growth, a treasure…): the wave waits
      store.openSheet('p1', 'node-p1');
      expect(drawn?.covered()).toBe(true);
      expect(store.pathView()?.clear).toBe(false);
      expect(store.pathView()?.held.has('l4')).toBe(true);
      store.closeOverlay();
      expect(store.pathView()?.clear).toBe(true);
      // it starts: from then on the stones are simply mint, on every later drawing
      store.pathView()?.waveStarted('l4');
      expect(store.pathView()?.held.has('l4')).toBe(false);
      store.setLang('ro');
      expect(store.pathView()?.held.size).toBe(0);
      store.setTab('profile');
      store.setTab('learn');
      expect(store.pathView()?.held.size).toBe(0);
      expect(store.chapterDone('l4')).toBe(true);
    });

    it('plays no wave for chapters that arrive finished: the seed, a preview, a Design Lab jump', () => {
      expect(visit({ world: 'ro0' }).pathView()?.held.size).toBe(0);
      TestBed.resetTestingModule();
      expect(visit({ world: 'ro0', done: '9' }).pathView()?.held.size).toBe(0);
      TestBed.resetTestingModule();
      const store = visit({ world: 'ro0', steps: '2' });
      store.previewStage('town');
      expect(store.pathView()?.held.size).toBe(0);
      // the jump sets every lesson anew: so do the path's lessons
      expect(store.pathRecord().intro).toEqual({});
      expect(store.currentLesson() && store.chapterWaits(store.currentLesson()?.key ?? '')).toBe(
        true,
      );
    });

    it('replays a finished chapter’s lesson for the small reward, and nothing else again', () => {
      const store = visit({ world: 'ro0', steps: '4' });
      finishChapter(store, 'l4');
      store.closeOverlay();
      store.pathView()?.waveStarted('l4');
      store.settleMarker();
      const before = rewards(store),
        rec = store.pathRecord();
      // from the finished chapter's Lessons tab
      store.openSheet('l4', 'node-l4');
      store.openStep('l4.5');
      expect(store.startLesson('l4')).toBe(true);
      answer(store);
      expect(store.overlayProgress().xp).toBe(before.xp + 5);
      store.closeOverlay();
      expect(rewards(store)).toEqual({ ...before, xp: before.xp + 5, today: before.today + 5 });
      expect(store.pathRecord()).toEqual(rec);
      expect(store.pathView()?.held.size).toBe(0);
      expect(store.pathView()?.stepWalk).toBeNull();
      expect(store.currentLesson()?.key).toBe('l5');
    });

    it('lets Podi grow only at a chapter’s milestone, never for lessons 1–4', () => {
      const store = visit({ world: 'ro0', done: '4', chapter: 'start' });
      const stage = store.podiStage();
      for (const n of [1, 2, 3, 4]) {
        expect(store.completeStep(`l5.${String(n)}`)).toBe(true);
        expect(store.podiStage()).toBe(stage);
        expect(store.evolution()).toBeNull();
      }
      finishChapter(store, 'l5');
      store.closeOverlay();
      expect(store.evolution()).toEqual({ from: 3, to: 4 });
    });

    it('leaves the level test and the last chapters in order', () => {
      const store = visit({ world: 'ro0', done: '6' });
      // the level test is next: no stone, no chapter page; it starts as before
      expect(store.currentLesson()?.key).toBe('p1');
      expect(store.pathHere()).toBeNull();
      expect(store.chapterWaits('l7')).toBe(false);
      expect(store.startChapter('l7')).toBe(false);
      expect(store.startLesson('p1')).toBe(true);
      answer(store);
      store.closeOverlay();
      expect(store.currentLesson()?.key).toBe('l7');
      expect(store.chapterWaits('l7')).toBe(true);
      // everything finished: nothing is next
      TestBed.resetTestingModule();
      const end = visit({ world: 'ro0', done: '9' });
      expect(end.pathHere()).toBeNull();
      expect(end.pathRecord().done).toEqual({});
      expect(end.chapterDone('l8')).toBe(true);
    });
  });

  describe('the teaching page', () => {
    it('remembers its tab without a redraw, and opens on the teaching content from a lesson', () => {
      const store = visit({ world: 'ro0', steps: '1' });
      store.openSheet('l4', 'node-l4');
      const draw = store.overlay()?.draw;
      store.setChapterTab('teach');
      expect(store.overlay()?.overlay).toEqual({ type: 'chapter', id: 'l4', tab: 'teach' });
      expect(store.overlay()?.draw).toBe(draw);
      // another language draws the page again, on the same tab
      store.setLang('ro');
      expect(store.overlay()?.overlay).toEqual({ type: 'chapter', id: 'l4', tab: 'teach' });
      store.closeOverlay();
      store.openStep('l4.2');
      expect(store.openChapterPage('l4', 'teach')).toBe(true);
      expect(store.overlay()?.overlay).toEqual({ type: 'chapter', id: 'l4', tab: 'teach' });
      expect(store.closeOverlay().focus).toBe('node-l4');
      expect(store.openChapterPage('p1', 'teach')).toBe(false);
    });

    it('shows placeholders until a well-formed content pack brings a chapter', () => {
      const plain = visit({ world: 'ro0' });
      expect(Object.keys(plain.chapterContent)).toEqual([
        'l1',
        'l2',
        'l3',
        'l4',
        'l5',
        'l6',
        'l7',
        'l8',
      ]);
      expect(Object.values(plain.chapterContent).every((c) => c.status === 'pending')).toBe(true);
      TestBed.resetTestingModule();
      const good = approvedChapterFixture('l4'),
        bad = { ...approvedChapterFixture('l5'), sections: [{ id: 'x', type: 'quiz' }] };
      const store = visit({ world: 'ro0' }, { chapters: { l4: good, l5: bad } });
      expect(store.chapterContent['l4']).toEqual(good);
      // a broken chapter is refused whole (and reported): its placeholder stays
      expect(store.chapterContent['l5']?.status).toBe('pending');
      expect(console.warn).toHaveBeenCalledTimes(1);
    });
  });
});
