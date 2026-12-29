import { TestBed } from '@angular/core/testing';
import type { Params } from '@angular/router';
import { MAP_LESSONS } from '../../../core/domain/map/testing/map-lessons';
import {
  INTERFACE_LOCALE_KEY,
  InterfaceLocaleService,
} from '../../../core/services/interface-locale.service';
import { MapStore } from './map-store.service';
import { MAP_GREETED_KEY } from '../../../core/domain/saved-progress';
import { DEFAULT_ACCESS } from '../../../core/domain/map/accessibility';
import { MAP_ACCESS_KEY, MAP_QUALITY_KEY } from '../../../core/domain/saved-progress';
import { DETAIL_KEY, MOTION_KEY } from './map-preferences';
import { LIVE_READING, mapVisit, settled, type MapVisitOptions, type TestWeather } from './testing';

function visit(
  query: Params = {},
  loaded = true,
  options: MapVisitOptions = {},
  device: Partial<Pick<TestWeather, 'permission' | 'place' | 'slow'>> = {},
) {
  const { lessons, requests, weather } = mapVisit(query, options);
  Object.assign(weather, device);
  TestBed.configureTestingModule({ providers: [MapStore] });
  const store = TestBed.inject(MapStore);
  if (loaded) lessons.next(MAP_LESSONS);
  return { store, lessons, requests, weather };
}

describe('MapStore', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('starts on the world selection, with the seed progress', () => {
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

  it('is in English until a language is chosen', () => {
    const { store } = visit({}, true, { locale: null });
    expect(store.lang()).toBe('en');
    expect(store.t('learn')).toBe('Learn');
  });

  it('is in the language chosen on the sign-in pages, and a language chosen here is theirs', () => {
    const { store } = visit({}, true, { locale: 'ro' });
    const signIn = TestBed.inject(InterfaceLocaleService);
    expect(store.lang()).toBe('ro');
    store.setLang('hu');
    expect(signIn.locale()).toBe('hu');
    expect(localStorage.getItem(INTERFACE_LOCALE_KEY)).toBe('hu');
  });

  it('names the next lesson in English while the interface is in English (D-052)', () => {
    const { store } = visit({ world: 'ro0', done: '4' }, true, { locale: 'en' });
    expect(store.podiLine()).toBe('Well done. Up next: Objects.');
  });

  it('reads the language and the world from the address', () => {
    const { store } = visit({ lang: 'ro', world: 'ro0' });
    expect(store.lang()).toBe('ro');
    // for this visit only: the learner's own choice stays
    expect(localStorage.getItem(INTERFACE_LOCALE_KEY)).toBe('hu');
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
    store.setTab('social');
    store.showWorlds();
    expect(store.screen()).toBe('worlds');
    expect(store.tab()).toBe('learn');
  });

  it('accepts only known tabs, languages and outfits', () => {
    const { store } = visit({ world: 'ro0' });
    store.setTab('talk');
    expect(store.tab()).toBe('learn');
    expect(store.setLang('de')).toBe(false);
    expect(store.lang()).toBe('hu');
    expect(store.setLang('en')).toBe(true);
    expect(store.lang()).toBe('en');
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

    it('lets the map note turn animations on', () => {
      const { store } = visit({ calm: '' });
      store.setDeviceReduce(true);
      expect(store.reduced()).toBe(true);
      store.allowMotion();
      expect(store.reduced()).toBe(false);
      expect(store.motionNote()).toBe(false);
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

  describe('weather and time of day', () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it('shows the estimate of the clock, the season from the date, until the real weather is read', () => {
      vi.useFakeTimers({ now: new Date(2026, 6, 10, 14, 0), toFake: ['Date'] });
      const { store } = visit({ world: 'ro0' });
      expect(store.weather()).toMatchObject({ mode: 'auto', status: 'simulated' });
      expect(store.weatherNow()).toMatchObject({ season: 'summer', source: 'simulated' });
      expect(store.timeNow()).toBe(store.weatherNow().phase);
      expect(store.festive()).toBe('auto');
    });

    it('reads the weather, season, time and festive preview from the address', () => {
      const { store } = visit({ wx: 'snow', season: 'winter', time: 'night', festive: 'on' });
      expect(store.weatherNow()).toMatchObject({
        condition: 'snow',
        season: 'winter',
        source: 'manual',
      });
      expect(store.timeNow()).toBe('night');
      expect(store.festive()).toBe('on');
    });

    it('ignores unknown weather, season, time and festive values', () => {
      vi.useFakeTimers({ now: new Date(2026, 3, 15, 10, 30), toFake: ['Date'] });
      const { store } = visit({ wx: 'hail', season: 'monsoon', time: 'noon', festive: 'yes' });
      expect(store.weather().mode).toBe('auto');
      expect(store.weatherNow().season).toBe('spring');
      expect(store.timeNow()).toBe(store.weatherNow().phase);
      expect(store.festive()).toBe('auto');
    });

    it('cycles the time of day from the one shown', () => {
      const { store } = visit({ time: 'dusk' });
      store.cycleTime();
      expect(store.timeNow()).toBe('night');
      store.cycleTime();
      expect(store.timeNow()).toBe('dawn');
    });

    it('follows the device’s clock at each tick, and changes nothing while nothing changed', () => {
      vi.useFakeTimers({ now: new Date(2026, 3, 15, 10, 30), toFake: ['Date'] });
      const { store } = visit();
      const before = store.weatherNow();
      expect(before).toMatchObject({ season: 'spring', phase: 'day' });
      // a minute later the weather is the same: the map is not drawn again
      vi.setSystemTime(new Date(2026, 3, 15, 10, 31));
      store.tick();
      expect(store.weatherNow()).toBe(before);
      // the evening comes with the clock
      vi.setSystemTime(new Date(2026, 3, 15, 23, 30));
      store.tick();
      expect(store.timeNow()).toBe('night');
      vi.setSystemTime(new Date(2026, 6, 15, 10, 30));
      store.tick();
      expect(store.weatherNow()).toMatchObject({ season: 'summer', phase: 'day' });
    });

    it('counts the visits to the world', () => {
      const { store } = visit();
      expect(store.visit()).toBe(0);
      store.enterWorld('ro0');
      store.showWorlds();
      store.enterWorld('ro0');
      expect(store.visit()).toBe(2);
    });
  });

  describe('live weather (D-044)', () => {
    /** The middle of the day of LIVE_READING, as an instant: day wherever the test runs. */
    const NOON = (LIVE_READING.sunrise + LIVE_READING.sunset) * 500;
    const MINUTE = 60_000;
    const CLUJ = { lat: 46.77, lon: 23.6 };
    const ORADEA = { lat: 47.07, lon: 21.92 };
    const DEVICE = { lat: 47.5, lon: 19 };
    const at = (ms: number) => {
      vi.setSystemTime(new Date(ms));
    };

    beforeEach(() => {
      vi.useFakeTimers({ now: new Date(NOON), toFake: ['Date'] });
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    it('reads the real weather of the chosen city at once, and shows it when it arrives', async () => {
      const { store, weather } = visit({ world: 'ro0' });
      await settled();
      expect(weather.asked).toMatchObject([CLUJ]);
      // the device was not asked where it is: the browser would refuse
      expect(weather.located).toBe(0);
      // until the reading arrives, the estimate
      expect(store.weather()).toMatchObject({ liveOptIn: true, status: 'simulated' });
      expect(store.weatherNow().source).toBe('simulated');
      weather.answer(LIVE_READING);
      expect(store.weather()).toMatchObject({ status: 'live', lastError: null });
      expect(store.weatherNow()).toMatchObject({
        condition: 'cloudy',
        tempC: 8,
        windKmh: 6,
        season: 'winter',
        source: 'live',
        city: 'cluj',
      });
      // the sun times are the reading's own, on the device's clock
      const rise = new Date(LIVE_READING.sunrise * 1000),
        set = new Date(LIVE_READING.sunset * 1000);
      expect(store.weatherNow().sunrise).toBe(rise.getHours() * 60 + rise.getMinutes());
      expect(store.weatherNow().sunset).toBe(set.getHours() * 60 + set.getMinutes());
      expect(store.timeNow()).toBe('day');
      // and the time of day follows them: night two hours after that sunset
      at(LIVE_READING.sunset * 1000 + 120 * MINUTE);
      store.tick();
      expect(store.timeNow()).toBe('night');
    });

    it('names the estimate as the fallback when the weather cannot be read, and tries again soon', async () => {
      const { store, weather } = visit({ world: 'ro0' });
      await settled();
      weather.fail();
      expect(store.weather()).toMatchObject({
        status: 'fallback',
        lastError: 'unavailable',
        live: null,
      });
      expect(store.weatherNow().source).toBe('simulated');
      at(NOON + MINUTE);
      store.tick();
      await settled();
      expect(weather.asked).toHaveLength(1);
      at(NOON + 2 * MINUTE);
      store.tick();
      await settled();
      expect(weather.asked).toHaveLength(2);
      weather.answer(LIVE_READING);
      expect(store.weather()).toMatchObject({ status: 'live', lastError: null });
    });

    it('reads the weather again every quarter of an hour, and keeps a reading for an hour', async () => {
      const { store, weather } = visit({ world: 'ro0' });
      await settled();
      weather.answer(LIVE_READING);
      at(NOON + 15 * MINUTE - 1);
      store.tick();
      await settled();
      expect(weather.asked).toHaveLength(1);
      at(NOON + 15 * MINUTE);
      store.tick();
      await settled();
      expect(weather.asked).toHaveLength(2);
      // the network is gone: the reading of a quarter of an hour ago is still shown
      weather.fail();
      expect(store.weather()).toMatchObject({ status: 'live', lastError: 'unavailable' });
      expect(store.weatherNow().condition).toBe('cloudy');
      // an hour after it was read, it is too old: the estimate, named as the fallback
      at(NOON + 60 * MINUTE);
      store.tick();
      expect(store.weather()).toMatchObject({ status: 'fallback', live: null });
      expect(store.weatherNow().source).toBe('simulated');
      // the network is back: read at once
      await settled();
      weather.fail();
      store.refreshWeather();
      await settled();
      expect(weather.asked).toHaveLength(4);
      weather.answer({ ...LIVE_READING, code: 61 });
      expect(store.weatherNow()).toMatchObject({ condition: 'rain', source: 'live' });
    });

    it('reads the weather where the device is, when the browser already gives its position', async () => {
      const { store, weather } = visit({}, true, {}, { permission: 'granted', place: DEVICE });
      await settled();
      expect(weather.located).toBe(1);
      // only for the device's place, never the city first
      expect(weather.asked).toMatchObject([DEVICE]);
      weather.answer(LIVE_READING);
      expect(store.weather()).toMatchObject({ status: 'live', device: DEVICE, useDevice: true });
      expect(store.weatherNow().city).toBe('device');
    });

    it('lets the browser ask for the position only once the map is shown, once a visit', async () => {
      const { store, weather } = visit({}, true, {}, { permission: 'prompt', slow: true });
      await settled();
      // on the world selection: the city's weather, and no question
      expect(weather.located).toBe(0);
      expect(weather.asked).toMatchObject([CLUJ]);
      weather.answer(LIVE_READING);
      // the map is shown: the browser asks, and the city's weather is read meanwhile
      store.enterWorld('ro0');
      await settled();
      expect(weather.located).toBe(1);
      expect(weather.asked).toMatchObject([CLUJ, CLUJ]);
      weather.answer(LIVE_READING);
      expect(store.weatherNow()).toMatchObject({ source: 'live', city: 'cluj' });
      // the learner takes a while, and the weather is read again meanwhile: the answer still counts
      at(NOON + 15 * MINUTE);
      store.tick();
      await settled();
      expect(weather.asked).toMatchObject([CLUJ, CLUJ, CLUJ]);
      weather.share(DEVICE);
      await settled();
      // the learner agreed: the weather of the device's place
      expect(weather.asked).toMatchObject([CLUJ, CLUJ, CLUJ, DEVICE]);
      weather.answer({ ...LIVE_READING, code: 71 });
      expect(store.weatherNow()).toMatchObject({ condition: 'snow', city: 'device' });
      store.showWorlds();
      store.enterWorld('ro0');
      await settled();
      expect(weather.located).toBe(1);
      expect(weather.asked).toHaveLength(4);
    });

    it('lets go of the device’s position when the browser no longer gives it', async () => {
      const { store, weather } = visit(
        { world: 'ro0' },
        true,
        {},
        { permission: 'granted', place: DEVICE },
      );
      await settled();
      weather.answer(LIVE_READING);
      expect(store.weather().device).toEqual(DEVICE);
      // the learner takes the permission back in the browser
      weather.permission = 'denied';
      at(NOON + 15 * MINUTE);
      store.tick();
      await settled();
      expect(store.weather().device).toBeNull();
      expect(weather.asked).toMatchObject([DEVICE, CLUJ]);
      weather.answer(LIVE_READING);
      expect(store.weatherNow()).toMatchObject({ source: 'live', city: 'cluj' });
    });

    it('follows a device that travels', async () => {
      const { store, weather } = visit(
        { world: 'ro0' },
        true,
        {},
        { permission: 'granted', place: DEVICE },
      );
      await settled();
      weather.answer(LIVE_READING);
      weather.place = { lat: 46.8, lon: 23.6 };
      at(NOON + 15 * MINUTE);
      store.tick();
      await settled();
      expect(store.weather().device).toEqual({ lat: 46.8, lon: 23.6 });
      expect(weather.asked).toMatchObject([DEVICE, { lat: 46.8, lon: 23.6 }]);
    });

    it('does not ask again in a visit when the learner gave no position', async () => {
      const { store, weather } = visit({ world: 'ro0' }, true, {}, { permission: 'prompt' });
      await settled();
      // the address opened the map itself: asked at once
      expect(weather.located).toBe(1);
      weather.answer(LIVE_READING);
      await settled();
      expect(store.weatherNow().city).toBe('cluj');
      store.showWorlds();
      store.enterWorld('ro0');
      at(NOON + 15 * MINUTE);
      store.tick();
      await settled();
      expect(weather.located).toBe(1);
      expect(store.weather().device).toBeNull();
    });

    it('asks the network and the device for nothing with live weather off, until it is turned on', async () => {
      const { store, weather } = visit(
        { world: 'ro0', live: 'off' },
        true,
        {},
        { permission: 'granted', place: DEVICE },
      );
      await settled();
      at(NOON + 20 * MINUTE);
      store.tick();
      store.refreshWeather();
      await settled();
      expect(weather.asked).toEqual([]);
      expect(weather.located).toBe(0);
      expect(store.weather()).toMatchObject({ liveOptIn: false, status: 'simulated' });
      store.toggleLiveWeather();
      await settled();
      expect(weather.asked).toMatchObject([DEVICE]);
      weather.answer(LIVE_READING);
      expect(store.weather().status).toBe('live');
      // off again: the reading is let go of
      store.toggleLiveWeather();
      expect(store.weather()).toMatchObject({ liveOptIn: false, status: 'simulated', live: null });
      expect(store.weatherNow().source).toBe('simulated');
    });

    it('ignores a reading that arrives after live weather was turned off', async () => {
      const { store, weather } = visit({ world: 'ro0' });
      await settled();
      store.toggleLiveWeather();
      weather.answer(LIVE_READING);
      expect(store.weather()).toMatchObject({ status: 'simulated', live: null });
    });

    it('reads nothing while the weather is chosen by hand, and reads it when it is automatic again', async () => {
      const { store, weather } = visit({ world: 'ro0', wx: 'rain' });
      await settled();
      expect(weather.asked).toEqual([]);
      expect(store.weatherNow()).toMatchObject({ condition: 'rain', source: 'manual' });
      store.setWeatherMode('auto');
      await settled();
      expect(weather.asked).toMatchObject([CLUJ]);
      weather.answer(LIVE_READING);
      expect(store.weatherNow()).toMatchObject({ condition: 'cloudy', source: 'live' });
      // a season chosen in the Design Lab still dresses the real weather
      store.setSeason('summer');
      expect(store.weatherNow()).toMatchObject({ season: 'summer', source: 'live' });
    });

    it('reads the weather of another city when one is chosen, in place of the device’s too', async () => {
      const { store, weather } = visit({}, true, {}, { permission: 'granted', place: DEVICE });
      await settled();
      weather.answer(LIVE_READING);
      store.setCity('oradea');
      await settled();
      expect(store.weather()).toMatchObject({ cityId: 'oradea', useDevice: false });
      expect(weather.asked).toMatchObject([DEVICE, ORADEA]);
      // until Oradea's arrives the last reading stays, and the device is not asked where it is
      expect(store.weather().status).toBe('live');
      expect(weather.located).toBe(1);
      weather.answer({ ...LIVE_READING, code: 45 });
      expect(store.weatherNow()).toMatchObject({ condition: 'fog', city: 'oradea' });
      // the same city again asks nothing
      store.setCity('oradea');
      await settled();
      expect(weather.asked).toHaveLength(2);
      // back to the device's own place
      store.setCity('device');
      await settled();
      expect(store.weather().useDevice).toBe(true);
      expect(weather.asked).toMatchObject([DEVICE, ORADEA, DEVICE]);
    });

    it('drops the reading of another place when the new place’s cannot be read', async () => {
      const { store, weather } = visit({ world: 'ro0' });
      await settled();
      weather.answer(LIVE_READING);
      store.setCity('brasov');
      await settled();
      weather.fail();
      expect(store.weather()).toMatchObject({ status: 'fallback', live: null });
    });
  });

  describe('Design Lab', () => {
    it('sets the time of day, or back to the sun', () => {
      vi.useFakeTimers({ now: new Date(2026, 3, 15, 10, 30), toFake: ['Date'] });
      const { store } = visit({ world: 'ro0' });
      store.setTime('night');
      expect(store.time()).toBe('night');
      expect(store.timeNow()).toBe('night');
      store.setTime('noon');
      expect(store.time()).toBe('night');
      store.setTime('auto');
      expect(store.timeNow()).toBe(store.weatherNow().phase);
      vi.useRealTimers();
    });

    it('chooses the weather, season, city and live weather', () => {
      const { store } = visit({ world: 'ro0' });
      store.setCondition('snow');
      store.setSeason('winter');
      expect(store.weather().mode).toBe('manual');
      expect(store.weatherNow()).toMatchObject({ condition: 'snow', season: 'winter' });
      store.setWeatherMode('auto');
      expect(store.weatherNow().source).toBe('simulated');
      store.setCity('oradea');
      expect(store.weather().cityId).toBe('oradea');
      // As in the prototype, an unknown city is the first one.
      store.setCity('atlantis');
      expect(store.weather().cityId).toBe('cluj');
      // live weather is on from the start; off, the map shows its estimate
      expect(store.weather().liveOptIn).toBe(true);
      store.toggleLiveWeather();
      expect(store.weather()).toMatchObject({ liveOptIn: false, status: 'simulated' });
      store.toggleLiveWeather();
      expect(store.weather().liveOptIn).toBe(true);
    });

    it('sets the festive decorations and the detail level, saving the detail', () => {
      const { store } = visit({ world: 'ro0' });
      store.setFestive('on');
      expect(store.festive()).toBe('on');
      store.setFestive('maybe');
      expect(store.festive()).toBe('on');
      store.setDetail('lite');
      expect(store.detail()).toBe('lite');
      expect(localStorage.getItem(DETAIL_KEY)).toBe('lite');
      store.setDetail('ultra');
      expect(store.detail()).toBe('rich');
    });

    describe('the graphics quality (D-066)', () => {
      it('is Automatic with the full detail on a device that saved nothing', () => {
        const { store } = visit({ world: 'ro0' });
        expect([store.quality(), store.detail()]).toEqual(['auto', 'rich']);
      });

      it('is Low on a device that had saved the lighter detail before the setting existed', () => {
        localStorage.setItem(DETAIL_KEY, 'lite');
        const { store } = visit({ world: 'ro0' });
        expect([store.quality(), store.detail()]).toEqual(['low', 'lite']);
      });

      it('sets the detail with a choice, keeps both on the device and says so', () => {
        const { store } = visit({ world: 'ro0', lang: 'ro' });
        store.openAudio('sound-btn');
        const draw = store.overlay()?.draw;
        expect(store.setQuality('low')).toBe(true);
        expect([store.quality(), store.detail()]).toEqual(['low', 'lite']);
        expect(localStorage.getItem(MAP_QUALITY_KEY)).toBe('low');
        expect(localStorage.getItem(DETAIL_KEY)).toBe('lite');
        expect(store.toast()?.text).toBe('Calitate grafică: Scăzută');
        // The sheet is drawn again, and the page once more when it closes.
        expect(store.overlay()?.draw).not.toBe(draw);
        expect(store.setQuality('high')).toBe(true);
        expect([store.quality(), store.detail()]).toEqual(['high', 'rich']);
        expect(store.setQuality('auto')).toBe(true);
        expect([store.quality(), store.detail()]).toEqual(['auto', 'rich']);
        expect(store.setQuality('ultra')).toBe(false);
        expect(store.quality()).toBe('auto');
        expect(store.overlayRedraws()).toBe(true);
      });

      it('switches the accessibility options, keeps them on the device and says each change (D-069)', () => {
        const { store } = visit({ world: 'ro0', lang: 'ro' });
        expect(store.access()).toEqual(DEFAULT_ACCESS);
        store.openAudio('sound-btn');
        const draw = store.overlay()?.draw;
        expect(store.setAccess('largeText')?.largeText).toBe(true);
        expect(store.toast()?.text).toBe('Text mai mare: pornit');
        // The sheet is drawn again with the switch on.
        expect(store.overlay()?.draw).not.toBe(draw);
        expect(store.setAccess('highContrast')?.highContrast).toBe(true);
        expect(store.setAccess('soundFree')?.soundFree).toBe(true);
        expect(store.toast()?.text).toBe('Mod fără sunet: pornit');
        expect(store.setAccess('hand', 'left')?.hand).toBe('left');
        expect(store.toast()?.text).toBe('Mod cu o singură mână: Mâna stângă');
        expect(store.access()).toEqual({
          largeText: true,
          highContrast: true,
          soundFree: true,
          hand: 'left',
        });
        expect(JSON.parse(localStorage.getItem(MAP_ACCESS_KEY) ?? 'null')).toEqual(store.access());
        // A switch again turns it off; what is not an option changes nothing.
        expect(store.setAccess('largeText')?.largeText).toBe(false);
        expect(store.toast()?.text).toBe('Text mai mare: oprit');
        expect(store.setAccess('hand', 'both')?.hand).toBe('both');
        expect(store.setAccess('hand', 'up')).toBeNull();
        expect(store.setAccess('hand')).toBeNull();
        expect(store.setAccess('dyslexia')).toBeNull();
        expect(store.access()).toEqual({ ...DEFAULT_ACCESS, highContrast: true, soundFree: true });
      });

      it('opens with the accessibility options saved on the device', () => {
        localStorage.setItem(MAP_ACCESS_KEY, '{"highContrast":true,"hand":"right"}');
        const { store } = visit({ world: 'ro0' });
        expect(store.access()).toEqual({ ...DEFAULT_ACCESS, highContrast: true, hand: 'right' });
      });

      it('lowers the detail once under Automatic, keeps it on the device and says so', () => {
        const { store } = visit({ world: 'ro0' });
        expect(store.lowerDetail()).toBe(true);
        expect([store.quality(), store.detail()]).toEqual(['auto', 'lite']);
        expect(localStorage.getItem(DETAIL_KEY)).toBe('lite');
        expect(localStorage.getItem(MAP_QUALITY_KEY)).toBeNull();
        expect(store.toast()?.text).toBe('A térkép most egyszerűbb, hogy simán fusson.');
        expect(store.lowerDetail()).toBe(false);
      });

      it('never lowers the detail the learner set to High', () => {
        const { store } = visit({ world: 'ro0' });
        store.setQuality('high');
        expect(store.lowerDetail()).toBe(false);
        expect(store.detail()).toBe('rich');
      });

      it('follows the detail set directly: the Design Lab, and Rich animations', () => {
        const { store } = visit({ world: 'ro0' });
        store.setDetail('lite');
        expect(store.quality()).toBe('low');
        store.setMotionMode('rich');
        expect([store.quality(), store.detail()]).toEqual(['high', 'rich']);
      });
    });

    it('previews a point of progress, with Podi at its form and no milestone cinematic', () => {
      const { store } = visit({ world: 'ro0' });
      expect(store.takeQuietMilestone()).toBe(false);
      store.previewStage('town');
      expect(store.labStage()).toBe('town');
      expect(store.progress()).toMatchObject({ xp: 520, tier: 'silver', streak: 9 });
      expect(store.podiStage()).toBe(5);
      expect(store.takeQuietMilestone()).toBe(true);
      expect(store.takeQuietMilestone()).toBe(false);
      store.previewStage('later');
      expect(store.labStage()).toBe('town');
    });
  });

  describe("Podi's greeting (D-054)", () => {
    const FIRST = { greeted: false } as const;
    afterEach(() => {
      vi.useRealTimers();
    });

    it("opens on the day's first entry, by the device's own date, and records the day", () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date(2026, 11, 28, 23, 50));
      const { store } = visit({ world: 'ro0' }, true, FIRST);
      expect(store.greet()).toBe(true);
      expect(store.overlay()).toEqual({
        overlay: { type: 'hello' },
        enter: true,
        cheer: false,
        draw: 1,
      });
      expect(store.overlayKind()).toBe('hello');
      expect(localStorage.getItem(MAP_GREETED_KEY)).toBe('2026-12-28');
      // closing it redraws nothing and hands focus to no control: it opened by itself
      expect(store.overlayRedraws()).toBe(false);
      expect(store.closeOverlay()).toEqual({
        focus: null,
        completed: false,
        cine: false,
        talk: false,
      });
      // once in a visit, even after midnight
      vi.setSystemTime(new Date(2026, 11, 29, 0, 5));
      expect(store.greet()).toBe(false);

      // the same day, another visit: no greeting; the day after, one
      TestBed.resetTestingModule();
      vi.setSystemTime(new Date(2026, 11, 28, 23, 59));
      expect(visit({ world: 'ro0' }, true, FIRST).store.greet()).toBe(false);
      TestBed.resetTestingModule();
      vi.setSystemTime(new Date(2026, 11, 29, 0, 1));
      expect(visit({ world: 'ro0' }, true, FIRST).store.greet()).toBe(true);
      expect(localStorage.getItem(MAP_GREETED_KEY)).toBe('2026-12-29');
    });

    it('greets on the world only: the world selection asks again once the world is entered', () => {
      const { store } = visit({}, true, FIRST);
      expect(store.greet()).toBe(false);
      expect(localStorage.getItem(MAP_GREETED_KEY)).toBeNull();
      store.enterWorld('ro0');
      expect(store.greet()).toBe(true);
    });

    it('leaves the greeting for the next entry when something else opened the visit', () => {
      // another tab
      const tab = visit({ world: 'ro0' }, true, FIRST).store;
      tab.setTab('social');
      expect(tab.greet()).toBe(false);
      // a sheet already open
      TestBed.resetTestingModule();
      const sheet = visit({ world: 'ro0' }, true, FIRST).store;
      sheet.openSheet('l4', 'node-l4');
      expect(sheet.greet()).toBe(false);
      expect(sheet.overlay()?.overlay.type).not.toBe('hello');
      // the roleplay's address
      TestBed.resetTestingModule();
      expect(visit({ world: 'ro0', rp: 'mama-manu' }, true, FIRST).store.greet()).toBe(false);
      expect(localStorage.getItem(MAP_GREETED_KEY)).toBeNull();
    });

    it('greets even where the day cannot be kept (private mode), once a visit', () => {
      const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('denied');
      });
      try {
        const { store } = visit({ world: 'ro0' }, true, { ...FIRST, locale: null });
        expect(store.greet()).toBe(true);
        store.closeOverlay();
        expect(store.greet()).toBe(false);
      } finally {
        setItem.mockRestore();
      }
    });

    it('names the next place on the map for "Start the lesson"', () => {
      const classic = visit({ world: 'ro0', path: 'classic' }).store;
      expect(classic.nextTarget()).toEqual({ kind: 'lesson', key: 'l4', test: false });
      TestBed.resetTestingModule();
      const test = visit({ world: 'ro0', path: 'classic', done: '6' }).store;
      expect(test.nextTarget()).toEqual({ kind: 'lesson', key: 'p1', test: true });
      TestBed.resetTestingModule();
      const end = visit({ world: 'ro0', path: 'classic', done: '9' }).store;
      expect(end.nextTarget()).toBeNull();
      // the learning path's next place: map-store.path.spec.ts
    });
  });

  it("counts the presses on Podi and gives Podi's line", () => {
    const { store } = visit({ world: 'ro0' });
    // Lesson l4 is the next one: Podi's own line for it.
    expect(store.podiLine()).toBe('Ma a színek jönnek. Nagyjából három perc.');
    store.pokePodi();
    store.pokePodi();
    expect(store.poke()).toBe(2);
    TestBed.resetTestingModule();
    const mid = visit({ world: 'ro0', done: '5' }).store;
    expect(mid.podiLine()).toBe(mid.t('podiNext', mid.currentLesson()?.title.hu ?? ''));
    TestBed.resetTestingModule();
    const end = visit({ world: 'ro0', done: '9' }).store;
    expect(end.podiLine()).toBe(end.t('podiAllDone'));
    expect(end.cleared()).toBe(9);
  });

  it('reports a failed load and loads again on retry', () => {
    const { store, lessons, requests } = visit({}, false);
    expect(store.load()).toBe('loading');
    lessons.error(new Error('offline'));
    expect(store.load()).toBe('failed');
    store.retry();
    expect(requests.count).toBe(2);
  });
  describe("scrolling today's checkpoint into view", () => {
    it('asks once on entering the world, and again after a tab change or a preview', () => {
      const { store } = visit({ world: 'ro0' });
      expect(store.takeScroll()).toBe(true);
      expect(store.takeScroll()).toBe(false);
      store.setTab('practice');
      expect(store.takeScroll()).toBe(true);
      store.previewStage('bridge');
      expect(store.takeScroll()).toBe(true);
      store.showWorlds();
      store.enterWorld('ro0');
      expect(store.takeScroll()).toBe(true);
      expect(store.takeScroll()).toBe(false);
    });

    it('counts each ask, so the page can answer it after drawing', () => {
      const { store } = visit({ world: 'ro0' });
      const asks = store.scrollAsks();
      store.setTab('learn');
      store.previewStage('town');
      expect(store.scrollAsks()).toBe(asks + 2);
    });

    it('never scrolls with ?noscroll, and an unknown tab asks nothing', () => {
      const { store } = visit({ world: 'ro0', noscroll: '' });
      expect(store.takeScroll()).toBe(false);
      const asks = store.scrollAsks();
      store.setTab('settings');
      expect(store.scrollAsks()).toBe(asks);
      store.setTab('opps');
      expect(store.takeScroll()).toBe(false);
    });
  });
  describe('the lesson flow', () => {
    function answer(store: MapStore) {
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

    it('opens a sheet, refuses to start a locked lesson, starts an open one', () => {
      const { store } = visit({ world: 'ro0' });
      store.openSheet('l6', 'node-l6');
      expect(store.overlay()).toEqual({
        overlay: { type: 'sheet', id: 'l6' },
        enter: true,
        cheer: false,
        draw: 1,
      });
      expect(store.startLesson('l6')).toBe(false);
      expect(store.overlay()?.overlay.type).toBe('sheet');
      expect(store.startLesson('l4')).toBe(true);
      expect(store.overlayKind()).toBe('lesson');
      expect(store.session()?.key).toBe('l4');
    });

    it('lets Podi encourage after a first miss, until the overlay is drawn again', () => {
      const { store } = visit({ world: 'ro0' });
      store.startLesson('l4');
      store.pickOption('galben');
      expect(store.overlay()?.enter).toBe(false);
      expect(store.checkAnswer()).toBe('retry');
      expect(store.overlay()?.cheer).toBe(true);
      store.pickOption('roșu');
      expect(store.overlay()?.cheer).toBe(false);
    });

    it('shows the new progress on the reward screen, and on the page once it closes', () => {
      const { store } = visit({ world: 'ro0' });
      store.openSheet('l4', 'node-l4');
      store.startLesson('l4');
      answer(store);
      expect(store.session()?.done).toBe(true);
      expect(store.overlay()?.enter).toBe(true);
      expect(store.overlayProgress().xp).toBe(370);
      expect(store.progress().xp).toBe(340);
      expect(store.overlayPodiLine()).toBe('Szép munka. Következik: Tárgyak.');
      expect(store.closeOverlay()).toEqual({
        focus: 'node-l4',
        completed: true,
        cine: false,
        talk: false,
      });
      expect(store.progress().xp).toBe(370);
      expect(store.currentLesson()?.key).toBe('l5');
      expect(store.markerFrom()).toBe(3);
      expect(store.overlay()).toBeNull();
      expect(store.overlayKind()).toBe('lesson');
      // The next redraw draws the marker where it stands.
      store.settleMarker();
      expect(store.markerFrom()).toBeNull();
    });

    it('drops an unfinished lesson on close', () => {
      const { store } = visit({ world: 'ro0' });
      store.openSheet('l4', 'node-l4');
      store.startLesson('l4');
      expect(store.closeOverlay()).toEqual({
        focus: 'node-l4',
        completed: false,
        cine: false,
        talk: false,
      });
      expect(store.session()).toBeNull();
      expect(store.progress().xp).toBe(340);
      expect(store.markerFrom()).toBeNull();
    });
  });
  describe('the treasures', () => {
    it('finds a treasure, shows it on the page once its sheet closes, and opens its chest then', () => {
      const { store } = visit({ world: 'ro0' });
      expect(store.discover('bakery', 'spot-bakery')).toBe(true);
      expect(store.overlay()?.overlay).toEqual({ type: 'spot', id: 'bakery' });
      expect(store.found().has('bakery')).toBe(false);
      expect(store.camera()).toEqual({ zx: '90.5%', zy: '87.6%', peek: true });
      expect(store.overlayRedraws()).toBe(true);
      expect(store.closeOverlay()).toEqual({
        focus: 'spot-bakery',
        completed: false,
        cine: false,
        talk: false,
      });
      expect(store.found().has('bakery')).toBe(true);
      expect(store.opening()).toBe('bakery');
      expect(store.camera()?.peek).toBe(false);
      // The next redraw: the chest is a keepsake, the camera leaves no trace.
      store.settleMarker();
      expect(store.opening()).toBeNull();
      expect(store.camera()).toBeNull();
      // A found treasure opens its sheet again, but its chest does not open again.
      store.discover('bakery', 'spot-bakery');
      store.closeOverlay();
      expect(store.opening()).toBeNull();
    });

    it('refuses an unknown treasure, and does not move the camera in calm mode', () => {
      const { store } = visit({ world: 'ro0', calm: '' });
      expect(store.discover('nope', null)).toBe(false);
      expect(store.overlay()).toBeNull();
      store.discover('hives', 'spot-hives');
      expect(store.camera()).toBeNull();
    });

    it('gives a cosmetic treasure’s item, and wears it on request', () => {
      const { store } = visit({ world: 'ro0' });
      store.discover('crow', 'spot-crow');
      expect(store.owned().has('strawhat')).toBe(true);
      expect(store.avatar().hat).not.toBe('strawhat');
      expect(store.wear('crow')).toBe(true);
      expect(store.avatar().hat).toBe('strawhat');
      expect(store.overlay()).toBeNull();
      expect(store.toast()?.text).toBe('Feloldva: Szalmakalap');
      expect(store.wear('bakery')).toBe(false);
    });
  });
  describe("Podi's growth", () => {
    function finish(store: MapStore, key: string) {
      store.openSheet(key, `node-${key}`);
      store.startLesson(key);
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

    it('grows first, then walks in the new form, after a lesson that makes Podi grow', () => {
      const { store } = visit({ world: 'ro0', done: '4' });
      expect(store.podiStage()).toBe(3);
      finish(store, 'l5');
      store.settleMarker();
      store.closeOverlay();
      store.afterRedraw();
      // The marker stays on the lesson finished; the evolution is due.
      expect(store.markerFrom()).toBe(4);
      expect(store.walkHeld()).toBe(true);
      expect(store.evolution()).toEqual({ from: 3, to: 4 });
      expect(store.takeEvolutionDue()).toBe(true);
      expect(store.takeEvolutionDue()).toBe(false);
      expect(store.openEvolution()).toBe(true);
      expect(store.overlay()?.overlay).toEqual({ type: 'evo' });
      expect(store.overlayRedraws()).toBe(true);
      expect(store.podiStage()).toBe(3);
      // Closing it: the new form, and the walk from the lesson finished.
      store.settleMarker();
      expect(store.closeOverlay().focus).toBeNull();
      expect(store.podiStage()).toBe(4);
      expect(store.evolved()).toBe(true);
      expect(store.markerFrom()).toBe(4);
      expect(store.walkHeld()).toBe(false);
      expect(store.evolution()).toBeNull();
    });

    it('walks at once when the lesson completes the bridge (its milestone plays first)', () => {
      const { store } = visit({ world: 'ro0', done: '6' });
      finish(store, 'p1');
      store.settleMarker();
      store.closeOverlay();
      expect(store.walkHeld()).toBe(false);
      expect(store.markerFrom()).toBe(6);
      expect(store.evolution()).toEqual({ from: 4, to: 5 });
      // The evolution waits on its own for a later drawing.
      expect(store.evolutionWaiting()).toBe(true);
    });

    it('replays an evolution in the Design Lab without changing Podi', () => {
      const { store } = visit({ world: 'ro0' });
      expect(store.previewEvolution('5')).toBe(true);
      expect(store.evolution()).toEqual({ from: 4, to: 5, preview: true });
      expect(store.overlayRedraws()).toBe(false);
      expect(store.previewEvolution('4')).toBe(false);
      store.closeOverlay();
      expect(store.podiStage()).toBe(3);
      expect(store.evolution()).toBeNull();
      expect(store.previewEvolution('9')).toBe(false);
    });

    it('jumps to any form in the Design Lab, with the progress where it first appears', () => {
      const { store } = visit({ world: 'ro0' });
      store.previewPodiStage('5');
      expect(store.podiStage()).toBe(5);
      expect(store.cleared()).toBe(7);
      expect(store.labStage()).toBeNull();
      store.previewPodiStage('0');
      expect(store.podiStage()).toBe(0);
      expect(store.cleared()).toBe(0);
    });
  });
  describe('the bridge cinematic', () => {
    it('opens on the world only, without another overlay, and closes with the camera returning', () => {
      const { store } = visit({ world: 'ro0' });
      store.zoomTo('37.5%', '69.1%');
      expect(store.camera()).toEqual({ zx: '37.5%', zy: '69.1%', peek: false, zoom: true });
      expect(store.openCinematic()).toBe(true);
      expect(store.overlay()?.overlay).toEqual({ type: 'cine', id: 'bridge' });
      expect(store.cinematic()).toEqual({ id: 'bridge', shot: 'a', end: false });
      expect(store.travelPaused()).toBe(true);
      expect(store.openCinematic()).toBe(false);
      store.cineShot('b');
      store.cineEnd();
      expect(store.cinematic()).toEqual({ id: 'bridge', shot: 'b', end: true });
      expect(store.overlayRedraws()).toBe(false);
      expect(store.closeOverlay()).toEqual({
        focus: null,
        completed: false,
        cine: true,
        talk: false,
      });
      expect(store.camera()?.zoom).toBe(false);
      expect(store.travelPaused()).toBe(false);
    });

    it('shows the final frame at once with reduced motion, and never on the world selection', () => {
      const calm = visit({ world: 'ro0', calm: '' }).store;
      calm.openCinematic();
      expect(calm.cinematic()).toEqual({ id: 'bridge', shot: 'b', end: true });
      TestBed.resetTestingModule();
      const { store } = visit();
      expect(store.openCinematic()).toBe(false);
    });
  });

  describe('the avatar studio', () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it('opens on the look tab, once, and keeps its tab between openings', () => {
      const { store } = visit({ world: 'ro0' });
      expect(store.openStudio('studio-open-2')).toBe(true);
      expect(store.overlay()?.overlay).toEqual({ type: 'studio' });
      expect(store.overlay()?.enter).toBe(true);
      expect(store.openStudio('studio-open-2')).toBe(false);
      expect(store.studioTab()).toBe('look');
      expect(store.setStudioTab('extras')).toBe(true);
      expect(store.setStudioTab('pockets')).toBe(false);
      expect(store.overlay()?.enter).toBe(false);
      expect(store.closeOverlay().focus).toBe('studio-open-2');
      store.openStudio('studio-open-2');
      expect(store.studioTab()).toBe('extras');
    });

    it('draws the page again on close only after a choice', () => {
      const { store } = visit({ world: 'ro0' });
      store.openStudio('studio-open-2');
      store.typeName('Ana');
      expect(store.overlayRedraws()).toBe(false);
      store.chooseLook('hair', 'curly');
      expect(store.overlayRedraws()).toBe(true);
      store.closeOverlay();
      store.openStudio('studio-open-2');
      expect(store.overlayRedraws()).toBe(false);
    });

    it('puts on a look, a colour by its index, and whitelists the rest', () => {
      const { store } = visit({ world: 'ro0' });
      store.openStudio('studio-open-2');
      const draw = store.overlay()?.draw ?? 0;
      expect(store.chooseLook('hair', 'braids')).toBe(true);
      expect(store.chooseLook('topC', '3')).toBe(true);
      expect(store.avatar().hair).toBe('braids');
      expect(store.avatar().topC).toBe(3);
      expect(store.overlay()?.draw).toBe(draw + 2);
      store.chooseLook('skin', '99');
      store.chooseLook('hat', 'crown');
      expect(store.avatar().skin).toBe(2);
      expect(store.avatar().hat).toBe('none');
    });

    it('refuses a cosmetic still to be found, saying so, and allows it once found', () => {
      vi.useFakeTimers();
      const { store } = visit({ world: 'ro0' });
      store.openStudio('studio-open-2');
      const draw = store.overlay()?.draw;
      expect(store.lookLocked('strawhat')).toBe(true);
      expect(store.chooseLook('hat', 'strawhat')).toBe(false);
      expect(store.avatar().hat).toBe('none');
      expect(store.overlay()?.draw).toBe(draw);
      expect(store.overlayRedraws()).toBe(false);
      expect(store.toast()?.text).toBe(store.t('lockedFind'));
      store.closeOverlay();
      store.discover('crow', 'spot-crow');
      store.closeOverlay();
      store.openStudio('studio-open-2');
      expect(store.lookLocked('strawhat')).toBe(false);
      expect(store.chooseLook('hat', 'strawhat')).toBe(true);
      expect(store.avatar().hat).toBe('strawhat');
    });

    it('shuffles to a look the learner may wear', () => {
      const { store } = visit({ world: 'ro0' });
      store.openStudio('studio-open-2');
      // the last value of each list: the shuffle never picks a hat or an extra still to be found
      store.shuffleLook(() => 0.999);
      expect(store.avatar()).toEqual({
        skin: 5,
        hair: 'buzz',
        hairC: 5,
        top: 'jacket',
        topC: 6,
        bottom: 'skirt',
        bottomC: 5,
        hat: 'headphones',
        eyes: 'shades',
        extra: 'scarf',
      });
    });

    it('keeps the name typed, tidied, and shows it on the page from its next drawing', () => {
      const { store } = visit({ world: 'ro0' });
      store.openStudio('studio-open-2');
      expect(store.typeName('  Ana   Maria  ')).toBe('Ana Maria');
      expect(store.typeName('Kristóf-Benedek Alexandra')).toBe('Kristóf-Benedek');
      expect(store.learnerName()).toBe('Kristóf-Benedek');
      expect(store.name()).toBe('Bence');
      store.afterRedraw();
      expect(store.name()).toBe('Kristóf-Benedek');
      expect(store.typeName('   ')).toBe('Bence');
    });
  });

  describe('the sound and animation settings', () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it('open from the button pressed, are drawn again on a sound change, and close back to it', () => {
      const { store } = visit({ world: 'ro0' });
      expect(store.redrawAudio()).toBe(false);
      store.openAudio('sound-btn');
      expect(store.overlay()).toEqual({
        overlay: { type: 'audio' },
        enter: true,
        cheer: false,
        draw: 1,
      });
      expect(store.overlayKind()).toBe('audio');
      expect(store.redrawAudio()).toBe(true);
      expect(store.overlay()?.draw).toBe(2);
      expect(store.overlay()?.enter).toBe(false);
      // a sound change alone leaves the page as it is when the sheet closes
      expect(store.overlayRedraws()).toBe(false);
      expect(store.closeOverlay().focus).toBe('sound-btn');
    });

    it('choose Automatic, Rich or Calm, save the choice and say so', () => {
      vi.useFakeTimers();
      const { store } = visit({ world: 'ro0' });
      store.openAudio('sound-btn');
      expect(store.motionMode()).toBe('auto');
      expect(store.setMotionMode('calm')).toBe(true);
      expect([store.motionMode(), store.calm(), store.reduced()]).toEqual(['calm', true, true]);
      expect(localStorage.getItem(MOTION_KEY)).toBe('calm');
      expect(store.toast()?.text).toBe('Animációk: Nyugodt');
      // the page is drawn again when the sheet closes
      expect(store.overlayRedraws()).toBe(true);
      store.setDeviceReduce(true);
      expect(store.setMotionMode('auto')).toBe(true);
      expect([store.motionMode(), store.reduced()]).toEqual(['auto', true]);
      expect(localStorage.getItem(MOTION_KEY)).toBe('auto');
      expect(store.setMotionMode('rich')).toBe(true);
      expect([store.motionMode(), store.motionOn(), store.reduced()]).toEqual([
        'rich',
        true,
        false,
      ]);
      expect(localStorage.getItem(MOTION_KEY)).toBe('on');
      expect(store.setMotionMode('wild')).toBe(false);
      store.closeOverlay();
      expect(store.overlayRedraws()).toBe(false);
    });

    it('turn Rich animations on with the full map detail', () => {
      localStorage.setItem(DETAIL_KEY, 'lite');
      const { store } = visit({ world: 'ro0', lang: 'ro' });
      expect(store.detail()).toBe('lite');
      store.openAudio('audio-lab');
      store.setMotionMode('rich');
      expect(store.detail()).toBe('rich');
      expect(localStorage.getItem(DETAIL_KEY)).toBe('rich');
      expect(store.toast()?.text).toBe('Animații: Bogat');
    });
  });
});
