import { TestBed } from '@angular/core/testing';
import type { Params } from '@angular/router';
import { MAP_LESSONS } from '../../../core/domain/map/testing/map-lessons';
import { MapStore } from './map-store.service';
import { MOTION_KEY } from './map-preferences';
import { mapVisit } from './testing';

function visit(query: Params = {}, loaded = true) {
  const { lessons, requests } = mapVisit(query);
  TestBed.configureTestingModule({ providers: [MapStore] });
  const store = TestBed.inject(MapStore);
  if (loaded) lessons.next(MAP_LESSONS);
  return { store, lessons, requests };
}

describe('MapStore', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('starts on the world selection in Hungarian, with the seed progress', () => {
    const { store } = visit();
    expect(store.load()).toBe('ready');
    expect(store.screen()).toBe('worlds');
    expect(store.lang()).toBe('hu');
    expect(store.tab()).toBe('learn');
    expect(store.doneCount()).toBe(3);
    expect(store.lessonCount()).toBe(8);
    expect(store.progress().xp).toBe(340);
    expect(store.bridge().built).toBe(7);
    expect(store.currentLesson()?.key).toBe('l4');
    // Podi is still an egg until the world is first shown
    expect(store.podiStage()).toBe(0);
  });

  it('reads the language and the world from the address', () => {
    const { store } = visit({ lang: 'ro', world: 'ro0' });
    expect(store.lang()).toBe('ro');
    expect(store.screen()).toBe('world');
    expect(store.podiStage()).toBe(3);
    expect(store.t('practice')).toBe('Exersare');
  });

  it('ignores an unknown language or world in the address', () => {
    const { store } = visit({ lang: 'de', world: 'mars' });
    expect(store.lang()).toBe('hu');
    expect(store.screen()).toBe('worlds');
  });

  it('applies ?done= once, the first time the world is shown', () => {
    const { store } = visit({ done: '9' });
    expect(store.doneCount()).toBe(3);
    expect(store.enterWorld('ro0')).toBe(true);
    expect(store.doneCount()).toBe(8);
    expect(store.progress().tier).toBe('gold');
    expect(store.labStage()).toBeNull();
    expect(store.podiStage()).toBe(5);
    store.showWorlds();
    store.enterWorld('ro0');
    expect(store.doneCount()).toBe(8);
  });

  it('applies a ?stage= preview, and ?done= wins over it', () => {
    expect(visit({ world: 'ro0', stage: 'town' }).store.progress()).toMatchObject({
      xp: 520,
      tier: 'silver',
      streak: 9,
    });
    TestBed.resetTestingModule();
    const { store } = visit({ world: 'ro0', stage: 'town', done: '0' });
    expect(store.doneCount()).toBe(0);
    expect(store.podiStage()).toBe(0);
    TestBed.resetTestingModule();
    expect(visit({ world: 'ro0', done: '10' }).store.doneCount()).toBe(3);
  });

  it('opens only Română de la 0', () => {
    const { store } = visit();
    expect(store.enterWorld('school')).toBe(false);
    expect(store.screen()).toBe('worlds');
    expect(store.enterWorld('ro0')).toBe(true);
    expect(store.screen()).toBe('world');
  });

  it('goes back to the worlds on the Learn tab', () => {
    const { store } = visit({ world: 'ro0' });
    store.setTab('profile');
    store.showWorlds();
    expect(store.screen()).toBe('worlds');
    expect(store.tab()).toBe('learn');
  });

  it('accepts only known tabs, languages and outfits', () => {
    const { store } = visit({ world: 'ro0' });
    store.setTab('talk');
    expect(store.tab()).toBe('learn');
    expect(store.setLang('en')).toBe(false);
    expect(store.lang()).toBe('hu');
    store.setOutfit('pirate');
    expect(store.outfit()).toBe('none');
    store.setOutfit('doctor');
    expect(store.outfit()).toBe('doctor');
  });

  describe('motion', () => {
    it('starts calm from ?calm or a saved calm choice', () => {
      expect(visit({ calm: '' }).store.calm()).toBe(true);
      TestBed.resetTestingModule();
      localStorage.setItem(MOTION_KEY, 'calm');
      const { store } = visit();
      expect(store.calm()).toBe(true);
      expect(store.reduced()).toBe(true);
    });

    it('turns calm on and off and saves the choice', () => {
      vi.useFakeTimers();
      const { store } = visit();
      store.toggleCalm();
      expect(store.calm()).toBe(true);
      expect(localStorage.getItem(MOTION_KEY)).toBe('calm');
      expect(store.toast()).toMatchObject({ text: 'Nyugodt mód: ON', on: true });
      store.toggleCalm();
      expect(store.calm()).toBe(false);
      expect(localStorage.getItem(MOTION_KEY)).toBe('auto');
      expect(store.toast()?.text).toBe('Nyugodt mód: OFF');
      vi.useRealTimers();
    });

    it('treats switching calm off under a device reduced-motion request as "animations on"', () => {
      const { store } = visit();
      store.setDeviceReduce(true);
      expect(store.reduced()).toBe(true);
      expect(store.motionNote()).toBe(true);
      store.toggleCalm();
      expect(store.motionOn()).toBe(true);
      expect(store.reduced()).toBe(false);
      expect(store.motionNote()).toBe(false);
      expect(localStorage.getItem(MOTION_KEY)).toBe('on');
    });

    it('lets the map note turn animations on', () => {
      const { store } = visit({ calm: '' });
      store.setDeviceReduce(true);
      store.allowMotion();
      expect(store.calm()).toBe(false);
      expect(store.motionOn()).toBe(true);
      expect(localStorage.getItem(MOTION_KEY)).toBe('on');
      expect(store.toast()?.text).toBe('Nyugodt mód: OFF');
    });

    it('reads a saved "animations on"', () => {
      localStorage.setItem(MOTION_KEY, 'on');
      const { store } = visit();
      store.setDeviceReduce(true);
      expect(store.reduced()).toBe(false);
    });
  });

  it('shows a toast for 2.4 s', () => {
    vi.useFakeTimers();
    const { store } = visit();
    store.conceptOnly();
    expect(store.toast()).toMatchObject({
      on: true,
      text: 'Koncepció – nem része ennek a kísérletnek.',
    });
    vi.advanceTimersByTime(2399);
    expect(store.toast()?.on).toBe(true);
    vi.advanceTimersByTime(1);
    expect(store.toast()?.on).toBe(false);
    vi.useRealTimers();
  });

  it('reports a failed load and loads again on retry', () => {
    const { store, lessons, requests } = visit({}, false);
    expect(store.load()).toBe('loading');
    lessons.error(new Error('offline'));
    expect(store.load()).toBe('failed');
    store.retry();
    expect(requests.count).toBe(2);
  });
});
