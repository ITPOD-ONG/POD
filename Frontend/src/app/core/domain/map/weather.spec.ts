import {
  CITIES,
  cityById,
  coarse,
  forgetDevice,
  coarsePlace,
  conditionOf,
  current,
  DEVICE_PLACE,
  initialWeather,
  LIVE_KEEP_MS,
  liveFailed,
  liveSnapshot,
  phaseOf,
  placeKey,
  placeOf,
  refresh,
  sameWeather,
  seasonAt,
  seasonOf,
  setCity,
  setCondition,
  setDevice,
  setLiveOptIn,
  setMode,
  setSeason,
  simulate,
  sourceKey,
  sunTimes,
  wantsLive,
  withLive,
  type LiveReading,
} from './weather';
import golden from './testing/weather.golden.json';

// weather.golden.json: the prototype's simulated weather (shared/weather.js, window.PODWEATHER) for every city, month
// and four times of day, captured in the time zone it names. Sunrise, sunset and the 3-hour block are local times.
type Captured = Readonly<{
  input: Readonly<{ city: string; at: readonly number[] }>;
  out: Readonly<{ sim: Record<string, unknown>; season: string }>;
}>;
const file = golden as unknown as { timeZone: string; cases: Captured[] };
const at = (a: readonly number[]) =>
  new Date(a[0] ?? 0, a[1] ?? 0, a[2] ?? 1, a[3] ?? 0, a[4] ?? 0);

describe('simulated weather (prototype golden)', () => {
  beforeAll(() => {
    vi.stubEnv('TZ', file.timeZone);
  });
  afterAll(() => {
    vi.unstubAllEnvs();
  });

  it('runs in the captured time zone', () => {
    // Bucharest: UTC+2 in January, UTC+3 in July.
    expect(new Date(2026, 0, 15).getTimezoneOffset()).toBe(-120);
    expect(new Date(2026, 6, 15).getTimezoneOffset()).toBe(-180);
  });

  it.each(file.cases.map((c) => [`${c.input.city} ${c.input.at.join('-')}`, c] as const))(
    '%s',
    (_n, c) => {
      const now = at(c.input.at);
      const { source, ...sim } = simulate(cityById(c.input.city), now);
      expect(source).toBe('simulated');
      expect(sim).toEqual(c.out.sim);
      expect(seasonOf(now)).toBe(c.out.season);
    },
  );
});

describe('weather service rules', () => {
  const now = new Date(2026, 3, 15, 10, 30);

  it('starts with the estimate for the first city, and live weather wanted', () => {
    const st = initialWeather(now);
    expect(st).toMatchObject({
      mode: 'auto',
      liveOptIn: true,
      cityId: CITIES[0]?.id,
      device: null,
      useDevice: true,
      live: null,
      status: 'simulated',
      lastError: null,
    });
    expect(wantsLive(st)).toBe(true);
    expect(initialWeather(now, false)).toMatchObject({ liveOptIn: false, status: 'simulated' });
    expect(sourceKey(st)).toBe('simulated');
    expect(current(st, now).source).toBe('simulated');
  });

  it('applies a chosen condition and season on top of the simulation', () => {
    const st = setSeason(setCondition(initialWeather(now), 'snow', now), 'winter', now);
    expect(st.mode).toBe('manual');
    expect(sourceKey(st)).toBe('manual');
    expect(current(st, now)).toMatchObject({
      condition: 'snow',
      season: 'winter',
      source: 'manual',
    });
    expect(current(setSeason(st, 'nonsense', now), now).season).toBe('spring');
  });

  it('ignores an unknown condition and an unknown city', () => {
    const st = initialWeather(now);
    expect(setCondition(st, 'hail', now).mode).toBe('auto');
    expect(setCity(st, 'atlantis', now).cityId).toBe(CITIES[0]?.id);
  });

  it('names the estimate as the fallback when the real weather cannot be read', () => {
    const st = liveFailed(initialWeather(now), now);
    expect(st).toMatchObject({ status: 'fallback', lastError: 'unavailable', live: null });
    expect(sourceKey(st)).toBe('fallback');
    expect(current(st, now).source).toBe('simulated');
    // A manual choice does not want live weather.
    expect(setMode(st, 'manual', now).status).toBe('manual');
    expect(wantsLive(setMode(st, 'manual', now))).toBe(false);
    // Off, nothing failed and nothing is wanted.
    const off = setLiveOptIn(st, false, now);
    expect(off).toMatchObject({ status: 'simulated', lastError: null });
    expect(wantsLive(off)).toBe(false);
    expect(liveFailed(off, now)).toBe(off);
  });

  it('names the time of day from the sun times', () => {
    const sun = { sunrise: 360, sunset: 1200 };
    const t = (h: number, m: number) => phaseOf(sun, new Date(2026, 3, 15, h, m));
    expect(t(5, 19)).toBe('night');
    expect(t(5, 20)).toBe('dawn');
    expect(t(6, 50)).toBe('day');
    expect(t(19, 10)).toBe('dusk');
    expect(t(20, 40)).toBe('night');
  });
});

describe('real weather (D-044)', () => {
  // Overcast, 8.4 °C, a light wind; the sun up from 06:07:53 to 14:40:02 UTC on 22 December 2026.
  const READING: LiveReading = {
    code: 3,
    tempC: 8.4,
    windKmh: 6.1,
    gustKmh: 13.3,
    sunrise: 1797919673,
    sunset: 1797950402,
    observedAt: 1797938100,
  };
  /** The middle of that day, as an instant. */
  const now = new Date((READING.sunrise + READING.sunset) * 500);
  const later = (ms: number) => new Date(now.getTime() + ms);
  const minutes = (seconds: number) => {
    const d = new Date(seconds * 1000);
    return d.getHours() * 60 + d.getMinutes();
  };
  const CLUJ = cityById('cluj');

  it('rounds a position to a tenth of a degree, and keeps no more of it', () => {
    expect(coarse(46.7712)).toBe(46.8);
    expect(coarse(-33.8651)).toBe(-33.9);
    expect(Object.is(coarse(-0.04), 0)).toBe(true);
    expect(coarsePlace({ lat: 47.4979, lon: 19.0402 })).toEqual({ lat: 47.5, lon: 19 });
    const st = setDevice(initialWeather(now), { lat: 47.4979, lon: 19.0402 }, now);
    expect(st.device).toEqual({ lat: 47.5, lon: 19 });
    expect(JSON.stringify(st)).not.toMatch(/4979|0402/);
  });

  it('names the map’s condition for every weather code', () => {
    const calm = (code: number) => conditionOf(code, 5, 10);
    expect([0, 1].map(calm)).toEqual(['sunny', 'sunny']);
    expect([2, 3].map(calm)).toEqual(['cloudy', 'cloudy']);
    expect([45, 48].map(calm)).toEqual(['fog', 'fog']);
    for (const code of [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82])
      expect(calm(code), String(code)).toBe('rain');
    for (const code of [71, 73, 75, 77, 85, 86]) expect(calm(code), String(code)).toBe('snow');
    for (const code of [95, 96, 99]) expect(calm(code), String(code)).toBe('storm');
  });

  it('shows wind under a dry sky only, from a strong breeze or strong gusts', () => {
    expect(conditionOf(3, 38.9, 59.9)).toBe('cloudy');
    expect(conditionOf(3, 39, 0)).toBe('wind');
    expect(conditionOf(0, 10, 60)).toBe('wind');
    // rain, snow, fog and a storm are named first
    expect(conditionOf(61, 70, 90)).toBe('rain');
    expect(conditionOf(71, 70, 90)).toBe('snow');
    expect(conditionOf(45, 70, 90)).toBe('fog');
    expect(conditionOf(95, 70, 90)).toBe('storm');
  });

  it('turns the seasons round south of the equator', () => {
    const july = new Date(2026, 6, 10),
      january = new Date(2026, 0, 10);
    expect(seasonAt(july, 46.8)).toBe('summer');
    expect(seasonAt(july, -33.9)).toBe('winter');
    expect(seasonAt(january, -33.9)).toBe('summer');
    expect(seasonAt(new Date(2026, 3, 10), -33.9)).toBe('autumn');
    expect(seasonAt(new Date(2026, 9, 10), -33.9)).toBe('spring');
    expect(seasonAt(july, 0)).toBe(seasonOf(july));
  });

  it('shows a reading as it is: whole degrees, the sun times on the device’s clock', () => {
    const snap = liveSnapshot(READING, CLUJ, CLUJ.id, now);
    expect(snap).toEqual({
      condition: 'cloudy',
      season: 'winter',
      tempC: 8,
      windKmh: 6,
      sunrise: minutes(READING.sunrise),
      sunset: minutes(READING.sunset),
      city: 'cluj',
      source: 'live',
    });
    expect(Object.is(liveSnapshot({ ...READING, tempC: -0.3 }, CLUJ, CLUJ.id, now).tempC, 0)).toBe(
      true,
    );
    // where the sun does not rise today the source sends one instant twice: the estimate's times stand in
    const polar = liveSnapshot(
      { ...READING, sunrise: READING.sunrise, sunset: READING.sunrise },
      CLUJ,
      CLUJ.id,
      now,
    );
    expect(polar).toMatchObject(sunTimes(CLUJ, now));
    // and where the device's clock puts the sunset before the sunrise (a clock set for the other side of the world):
    // a sun that rises at 23:00 on the device's clock and sets at 02:00
    const late = Math.floor(new Date(2026, 11, 22, 23, 0).getTime() / 1000);
    const turned = liveSnapshot(
      { ...READING, sunrise: late, sunset: late + 3 * 3600 },
      CLUJ,
      CLUJ.id,
      now,
    );
    expect(turned).toMatchObject(sunTimes(CLUJ, now));
  });

  it('shows the real weather once a reading is known, and the time of day from its sun times', () => {
    const st = withLive(initialWeather(now), READING, now);
    expect(st).toMatchObject({ status: 'live', lastError: null });
    expect(st.live).toMatchObject({ place: placeKey(st), at: now.getTime() });
    expect(sourceKey(st)).toBe('live');
    expect(current(st, now)).toMatchObject({ condition: 'cloudy', tempC: 8, source: 'live' });
    expect(current(st, now).phase).toBe('day');
    expect(current(st, new Date(READING.sunrise * 1000)).phase).toBe('dawn');
    expect(current(st, new Date(READING.sunset * 1000)).phase).toBe('dusk');
    expect(current(st, new Date((READING.sunset + 3 * 3600) * 1000)).phase).toBe('night');
  });

  it('lets a chosen condition or season stand over the real weather, and gives it back', () => {
    const live = withLive(initialWeather(now), READING, now);
    const manual = setCondition(live, 'storm', now);
    expect(manual.status).toBe('manual');
    expect(current(manual, now)).toMatchObject({ condition: 'storm', source: 'manual' });
    expect(current(setMode(manual, 'auto', now), now)).toMatchObject({
      condition: 'cloudy',
      source: 'live',
    });
    expect(current(setSeason(live, 'summer', now), now)).toMatchObject({
      season: 'summer',
      condition: 'cloudy',
    });
  });

  it('keeps a reading for an hour, then goes back to the estimate', () => {
    const st = withLive(initialWeather(now), READING, now);
    expect(refresh(st, later(LIVE_KEEP_MS - 1)).status).toBe('live');
    const old = refresh(st, later(LIVE_KEEP_MS));
    expect(old).toMatchObject({ status: 'simulated', live: null });
    // a reading that failed leaves a recent one of the same place, named live
    const failed = liveFailed(st, later(60_000));
    expect(failed).toMatchObject({ status: 'live', lastError: 'unavailable' });
    expect(refresh(failed, later(LIVE_KEEP_MS)).status).toBe('fallback');
  });

  it('lets go of the reading when live weather is turned off, and takes none while it is off', () => {
    const st = withLive(initialWeather(now), READING, now);
    const off = setLiveOptIn(st, false, now);
    expect(off).toMatchObject({ liveOptIn: false, live: null, status: 'simulated' });
    expect(current(off, now).source).toBe('simulated');
    expect(withLive(off, READING, now)).toBe(off);
    expect(setLiveOptIn(off, true, now)).toMatchObject({ liveOptIn: true, status: 'simulated' });
  });

  it('reads the weather for the device’s place once it is known, unless a city is chosen', () => {
    const start = initialWeather(now);
    expect(placeOf(start)).toEqual(CLUJ);
    // a city chosen before the device answered does not turn the device away
    const picked = setCity(start, 'oradea', now);
    expect(picked).toMatchObject({ cityId: 'oradea', useDevice: true });
    const found = setDevice(picked, { lat: 47.52, lon: 19.04 }, now);
    expect(placeOf(found)).toEqual({ id: DEVICE_PLACE, name: '', lat: 47.5, lon: 19 });
    expect(placeKey(found)).toBe('device:47.5,19');
    expect(found.sim.city).toBe(DEVICE_PLACE);
    // a city chosen now stands in for the device, until the device is chosen again
    const city = setCity(found, 'brasov', now);
    expect(city).toMatchObject({
      cityId: 'brasov',
      useDevice: false,
      device: { lat: 47.5, lon: 19 },
    });
    expect(placeOf(city).id).toBe('brasov');
    expect(placeKey(city)).toBe('brasov:45.65,25.61');
    const back = setCity(city, DEVICE_PLACE, now);
    expect(back).toMatchObject({ cityId: 'brasov', useDevice: true });
    expect(placeOf(back).id).toBe(DEVICE_PLACE);
    // the browser no longer gives the position: the city is the place again
    const gone = forgetDevice(back, now);
    expect(gone.device).toBeNull();
    expect(placeOf(gone).id).toBe('brasov');
    expect(forgetDevice(gone, now)).toBe(gone);
  });

  it('keeps the last reading while another place is read, and drops it if that fails', () => {
    const st = withLive(initialWeather(now), READING, now);
    const moved = setCity(st, 'oradea', now);
    expect(moved.status).toBe('live');
    expect(current(moved, now).city).toBe('cluj');
    expect(liveFailed(moved, now)).toMatchObject({ status: 'fallback', live: null });
    const arrived = withLive(moved, { ...READING, code: 71 }, now);
    expect(current(arrived, now)).toMatchObject({ condition: 'snow', city: 'oradea' });
  });

  it('tells whether two weather values are the same', () => {
    const st = initialWeather(now);
    expect(sameWeather(st, refresh(st, now))).toBe(true);
    expect(sameWeather(current(st, now), current(st, later(1000)))).toBe(true);
    expect(sameWeather(st, withLive(st, READING, now))).toBe(false);
  });
});
