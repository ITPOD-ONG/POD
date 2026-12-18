import { TestBed } from '@angular/core/testing';
import type { Params } from '@angular/router';
import { MAP_LESSONS } from '../../../core/domain/map/testing/map-lessons';
import { MapMotionService } from './map-motion.service';
import { MapSceneService } from './map-scene.service';
import { MapStore } from './map-store.service';
import { mapVisit } from './testing';

function scene(query: Params = {}) {
  const { lessons } = mapVisit({
    world: 'ro0',
    time: 'day',
    wx: 'sunny',
    season: 'spring',
    ...query,
  });
  TestBed.configureTestingModule({ providers: [MapStore, MapMotionService, MapSceneService] });
  const store = TestBed.inject(MapStore);
  lessons.next(MAP_LESSONS);
  return { store, scene: TestBed.inject(MapSceneService) };
}

describe('MapSceneService', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('draws the map for the weather, time and progress', () => {
    const { scene: s } = scene();
    const v = s.view();
    expect(v).toMatchObject({
      time: 'day',
      condition: 'sunny',
      season: 'spring',
      detail: 'rich',
      source: 'manual',
    });
    expect(v.tempC).toBeGreaterThanOrEqual(4);
    expect(v.art).toContain('data-region="village"');
    expect(v.art).toContain('>FALU</text>');
    expect(v.layers).toContain('class="w-lights"');
  });

  it('redraws in the chosen language and time of day', () => {
    const { store, scene: s } = scene();
    store.setLang('ro');
    store.cycleTime();
    const v = s.view();
    expect(v.time).toBe('dusk');
    expect(v.art).toContain('>SAT</text>');
  });

  it('lets people walk home when the evening comes, unless motion is reduced', () => {
    const { store, scene: s } = scene();
    expect(s.view().art).not.toContain('is-going-in');
    store.cycleTime();
    store.cycleTime();
    expect(s.view().art).toContain('is-going-in');
    store.setCalm(true);
    store.cycleTime();
    expect(s.view().art).not.toContain('l-move');
  });

  it('marks regions that grew since the last drawing', () => {
    const { store, scene: s } = scene({ stage: 'start' });
    store.enterWorld('ro0');
    expect(s.view().art).not.toContain('is-growing');
    expect(store.doneCount()).toBe(0);
  });

  it('lays planks, grows regions and bursts the finished checkpoint for one drawing only', () => {
    const { store, scene: s } = scene({ stage: 'start' });
    const motion = TestBed.inject(MapMotionService);
    expect(s.view().freshPlanks).toEqual([]);
    motion.change(() => {
      store.previewStage('today');
    });
    const today = s.view();
    expect(today.freshPlanks).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(today.burst).toBe('l1');
    expect(today.current).toBe(3);
    expect(today.bridge.built).toBe(7);
    expect(today.art).toContain('is-growing');
    // Any other redraw (here Podi's next animation) draws the same world with nothing new in it.
    motion.change(() => {
      store.pokePodi();
    });
    const next = s.view();
    expect(next.freshPlanks).toEqual([]);
    expect(next.burst).toBeNull();
    expect(next.art).not.toContain('is-growing');
    expect(next.bridge.built).toBe(7);
  });

  it('offers the reactions whose subject is there, in regions grown far enough', () => {
    const day = scene({ time: 'day', wx: 'sunny', season: 'summer', done: '7' }).scene.view();
    const ids = day.reactions.map((r) => r.id);
    expect(ids).toEqual(expect.arrayContaining(['mill', 'bell', 'cat', 'cow', 'bloom']));
    expect(ids).not.toContain('lamp');
    expect(day.reactions.find((r) => r.id === 'mill')?.at).toEqual([338, 790]);
    TestBed.resetTestingModule();
    const start = scene({ time: 'night', stage: 'start' }).scene.view();
    expect(start.reactions.map((r) => r.id)).not.toContain('bell');
    expect(start.reactions.map((r) => r.id)).not.toContain('mill');
  });

  it("gives Podi's state and the characters' weather gear", () => {
    const winter = scene({ time: 'night', wx: 'cloudy', season: 'winter' }).scene.view();
    expect(winter.podi).toBe('yawn');
    expect(winter.gear).toBe('snow');
    TestBed.resetTestingModule();
    const spring = scene({ time: 'dusk', wx: 'sunny', season: 'spring' }).scene.view();
    expect(spring.podi).toBe('bloom');
    expect(spring.gear).toBe('sunny');
  });

  it('reads out the villagers for the Design Lab', () => {
    const v = scene({ time: 'day', wx: 'storm' }).scene.view();
    expect(v.life.weather).toBe('storm');
    expect(v.life.out + v.life.shelter + v.life.in).toBeGreaterThan(0);
    expect(v.life.rows.every((r) => r.place !== 'absent')).toBe(true);
  });

  it('announces the regions a new drawing opened, and a completed bridge', () => {
    const { store, scene: s } = scene({ stage: 'start' });
    expect(s.view().announce).toEqual({ opened: [], bridge: false });
    store.previewStage('town');
    expect(s.view().announce).toEqual({ opened: ['fields', 'river', 'town'], bridge: true });
    expect(s.view().announce).toEqual({ opened: ['fields', 'river', 'town'], bridge: true });
    store.setLang('ro');
    expect(s.view().announce).toEqual({ opened: [], bridge: false });
  });
});
