import type { Provider } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { Params } from '@angular/router';
import { smooth } from '../../../core/domain/map/geometry';
import { SCENES } from '../../../core/domain/map/hamlets';
import { MAP_LESSONS } from '../../../core/domain/map/testing/map-lessons';
import { ROUTE } from '../../../core/domain/map/world-map';
import { PATH_WORLD } from '../../../core/domain/map/world-space';
import { MapMotionService } from './map-motion.service';
import { MapSceneService } from './map-scene.service';
import { MapStore } from './map-store.service';
import { MAP_WORLD } from './map-world';
import { LIVE_READING, mapVisit, settled } from './testing';

/** The learning path's world for the visit (without it a visit draws the classic map). */
const ON_THE_PATH: Provider[] = [{ provide: MAP_WORLD, useValue: PATH_WORLD }];

function scene(query: Params = {}, world: Provider[] = []) {
  const { lessons, weather } = mapVisit({
    world: 'ro0',
    time: 'day',
    wx: 'sunny',
    season: 'spring',
    ...query,
  });
  TestBed.configureTestingModule({
    providers: [MapStore, MapMotionService, MapSceneService, ...world],
  });
  const store = TestBed.inject(MapStore);
  lessons.next(MAP_LESSONS);
  return { store, scene: TestBed.inject(MapSceneService), weather };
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

  it('draws the real weather once it is read, with the real temperature', async () => {
    vi.useFakeTimers({
      now: new Date((LIVE_READING.sunrise + LIVE_READING.sunset) * 500),
      toFake: ['Date'],
    });
    try {
      const { store, scene: s, weather } = scene({ wx: undefined, season: undefined });
      // the estimate until then
      expect(s.view().source).toBe('simulated');
      await settled();
      // 13 °C in December: outside what the living world takes for a winter day, and shown as it is
      weather.answer({ ...LIVE_READING, code: 61, tempC: 13.2 });
      const v = s.view();
      expect(v).toMatchObject({
        source: 'live',
        condition: 'rain',
        season: 'winter',
        tempC: 13,
        gear: 'rain',
      });
      expect(v.layers).toContain('w-wxfront');
      // a clock tick that changes nothing does not draw the map again
      store.tick();
      expect(s.view()).toBe(v);
    } finally {
      vi.useRealTimers();
    }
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

describe('MapSceneService on the learning-path map', () => {
  /** The `d` of the road's surface (drawn once outside snow, in this colour). */
  const roadOf = (art: string) => /<path d="([^"]+)" fill="none" stroke="#D6B47A"/.exec(art)?.[1];
  const curves = (d: string | undefined) => (d ?? '').split(' C').length - 1;
  const ground = (height: number) =>
    `<linearGradient id="w-ground" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${String(height)}">`;
  /** How markup with its ground line at a design y starts on the path map (world-space.ts g()). */
  const moved = (y: number) => `<g transform="translate(0 ${String(PATH_WORLD.dy(y))})">`;

  beforeEach(() => {
    localStorage.clear();
  });

  it('keeps the classic map as it was: its own road, 400 × 1400, nothing moved, no hamlets', () => {
    const v = scene({ done: '9' }).scene.view();
    expect(roadOf(v.art)).toBe(smooth(ROUTE));
    expect(curves(roadOf(v.art))).toBe(ROUTE.length - 1);
    expect(v.art).toContain(ground(1400));
    expect(v.art).not.toContain('class="hm');
    expect(v.art).not.toContain('<g transform="translate(0 ');
    expect(v.layers).toContain('class="w-lights" viewBox="0 0 400 1400"');
    expect(v.layers).not.toContain('<g transform="translate(0 ');
  });

  it('draws the path map: the road through the stones, the taller ground and every hamlet', () => {
    const v = scene({ done: '9' }, ON_THE_PATH).scene.view();
    expect(roadOf(v.art)).toBe(PATH_WORLD.road());
    // one curve per stretch between the road's points: the classic road's, one more per lesson stone (38, D-061),
    // and one for chapter 1's checkpoint, which stands further along its road (D-063)
    expect(curves(roadOf(v.art))).toBe(PATH_WORLD.ROUTE.length - 1);
    expect(curves(roadOf(v.art))).toBe(51);
    expect(v.art).toContain(ground(1768));
    expect(v.art).toContain(
      '<rect x="-20" y="-20" width="440" height="1808" fill="url(#w-ground)"/>',
    );
    expect(v.art).toContain('class="hm hm-g"');
    for (const s of SCENES) expect(v.art).toContain(`<g class="hm" data-scene="${s.id}">`);
    expect(v.layers).toContain('class="w-lights" viewBox="0 0 400 1768"');
  });

  it('moves what stands on the map, and its light, down with its ground line', () => {
    const v = scene({ done: '9' }, ON_THE_PATH).scene.view();
    expect(PATH_WORLD.dy(1400)).toBe(368);
    // The village houses stand below every stretch, so they and their window lights move by all of it; the village
    // ribbon (design y 1032) lies inside one and moves by its share; the camp at the top stays where it was.
    expect(v.art).toContain(`${moved(1348)}<g id="h-v0">`);
    expect(v.layers).toContain(`${moved(1341)}<g class="l-win`);
    expect(PATH_WORLD.dy(1032)).toBeLessThan(368);
    expect(v.art).toContain(`${moved(1032)}<g class="w-ribbon">`);
    expect(PATH_WORLD.dy(96)).toBe(0);
    expect(v.art).toContain('<circle cx="232" cy="96" r="70" fill="#E4E2CC"/>');
    expect(v.art).not.toContain(`${moved(96)}<circle cx="232" cy="96" r="70"`);
  });

  it('brings the deer and the roaming fox out at twilight, on the path map only', () => {
    const dusk = { time: 'dusk', season: 'summer', done: '9' };
    const path = scene(dusk, ON_THE_PATH).scene.view();
    expect(path.art).toContain('<g class="w-deer">');
    expect(path.art.split('<g class="w-fox">')).toHaveLength(2);
    TestBed.resetTestingModule();
    const day = scene({ ...dusk, time: 'day' }, ON_THE_PATH).scene.view();
    expect(day.art).not.toContain('class="w-deer"');
    expect(day.art).not.toContain('class="w-fox"');
    TestBed.resetTestingModule();
    const classic = scene(dusk).scene.view();
    expect(classic.art).not.toContain('class="w-deer"');
    expect(classic.art).not.toContain('class="w-fox"');
  });

  it('lets the hamlets follow the world: a bare stall until the town opens, no ducks on the ice', () => {
    /** The flower stall's buckets of cut flowers (five, only while the town is open). */
    const buckets = (art: string) => art.split('width="2.8" height="2.4" rx=".5"').length - 1;
    const start = scene({ stage: 'start', season: 'summer' }, ON_THE_PATH).scene.view();
    expect(start.art).toContain('<g class="hm" data-scene="town-flowers">');
    expect(buckets(start.art)).toBe(0);
    TestBed.resetTestingModule();
    const open = scene({ done: '9', season: 'summer' }, ON_THE_PATH).scene.view();
    expect(buckets(open.art)).toBe(5);
    expect(open.art).toContain('<g class="hm-paddle">');
    TestBed.resetTestingModule();
    const snow = scene({ done: '9', season: 'winter', wx: 'snow' }, ON_THE_PATH).scene.view();
    expect(snow.art).not.toContain('class="hm-paddle"');
  });

  it('lets the golden bloom of a new plank land on the bridge where it now is', () => {
    const { store, scene: s } = scene({ stage: 'start' }, ON_THE_PATH);
    const motion = TestBed.inject(MapMotionService);
    expect(s.view().layers).not.toContain('class="l-fx"');
    motion.change(() => {
      store.previewStage('today');
    });
    const today = s.view();
    expect(today.freshPlanks.length).toBeGreaterThan(0);
    expect(today.layers).toContain(
      `<svg class="l-fx" viewBox="0 0 400 1768" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${moved(476)}<circle class="l-burst`,
    );
  });
});
