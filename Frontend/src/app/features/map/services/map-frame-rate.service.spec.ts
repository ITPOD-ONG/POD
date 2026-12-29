import { TestBed } from '@angular/core/testing';
import type { Params } from '@angular/router';
import { MAP_LESSONS } from '../../../core/domain/map/testing/map-lessons';
import { MAP_FRAME_METER } from '../../../core/services/frame-meter';
import { FRAME_MEASURE_MS, FRAME_WARM_UP_MS, MapFrameRateService } from './map-frame-rate.service';
import { MapMotionService } from './map-motion.service';
import { MapStore } from './map-store.service';
import { mapVisit } from './testing';

describe('MapFrameRateService', () => {
  /** The frame callbacks the service asked for, and the page's clock. */
  let frames: ((now: number) => void)[] = [];
  let now = 0;

  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    frames = [];
    now = 0;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      frames.push(callback);
      return frames.length;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {
      frames = [];
    });
    vi.spyOn(performance, 'now').mockImplementation(() => now);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  function visit(query: Params = { world: 'ro0' }, on = true) {
    const { lessons } = mapVisit(query);
    TestBed.configureTestingModule({
      providers: [
        MapStore,
        MapMotionService,
        MapFrameRateService,
        { provide: MAP_FRAME_METER, useValue: on },
      ],
    });
    const store = TestBed.inject(MapStore);
    lessons.next(MAP_LESSONS);
    TestBed.inject(MapFrameRateService);
    TestBed.tick();
    return { store };
  }

  /** The map has settled: the warm-up is over and frames are counted. */
  function warmUp(): void {
    now += FRAME_WARM_UP_MS;
    vi.advanceTimersByTime(FRAME_WARM_UP_MS);
  }

  /** The browser draws a frame every `gap` ms for `ms` milliseconds. */
  function draw(gap: number, ms: number): void {
    for (let t = gap; t <= ms && frames.length; t += gap) {
      now += gap;
      const callbacks = frames;
      frames = [];
      for (const callback of callbacks) callback(now);
    }
    TestBed.tick();
  }

  it('measures nothing unless the application turns it on', () => {
    visit({ world: 'ro0' }, false);
    warmUp();
    expect(frames).toHaveLength(0);
  });

  it('waits for the map to settle before it counts frames', () => {
    visit();
    expect(frames).toHaveLength(0);
    warmUp();
    expect(frames).toHaveLength(1);
  });

  it('leaves a device that keeps up alone, and stops counting after a while', () => {
    const { store } = visit();
    warmUp();
    draw(16, FRAME_MEASURE_MS + 100);
    expect(store.detail()).toBe('rich');
    expect(store.toast()).toBeNull();
    expect(frames).toHaveLength(0);
  });

  it('gives a device that does not keep 30 frames a second the lighter detail, once', () => {
    const { store } = visit();
    warmUp();
    draw(50, 3500);
    expect(store.detail()).toBe('rich');
    draw(50, 1000);
    expect([store.quality(), store.detail()]).toEqual(['auto', 'lite']);
    expect(store.toast()?.text).toBe('A térkép most egyszerűbb, hogy simán fusson.');
    // The lighter detail is not measured: nothing is lower than it.
    warmUp();
    expect(frames).toHaveLength(0);
  });

  it('does not measure under High or Low, in calm mode, on another tab or under a sheet', () => {
    const { store } = visit();
    store.setQuality('high');
    TestBed.tick();
    warmUp();
    expect(frames).toHaveLength(0);

    store.setQuality('auto');
    TestBed.tick();
    warmUp();
    expect(frames).toHaveLength(1);

    // A sheet opens over the map: the measurement stops, and starts again, from nothing, once it has closed.
    store.openAudio('sound-btn');
    TestBed.tick();
    expect(frames).toHaveLength(0);
    store.closeOverlay();
    TestBed.tick();
    expect(frames).toHaveLength(0);
    warmUp();
    expect(frames).toHaveLength(1);

    store.setTab('practice');
    TestBed.tick();
    expect(frames).toHaveLength(0);
    store.setTab('learn');
    store.setMotionMode('calm');
    TestBed.tick();
    warmUp();
    expect(frames).toHaveLength(0);
  });

  it('does not measure on the world selection', () => {
    visit({});
    warmUp();
    expect(frames).toHaveLength(0);
  });
});
