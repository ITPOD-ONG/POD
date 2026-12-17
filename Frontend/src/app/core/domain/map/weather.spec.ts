import {
  CITIES,
  cityById,
  current,
  initialWeather,
  phaseOf,
  refresh,
  seasonOf,
  setCity,
  setCondition,
  setLiveOptIn,
  setMode,
  setSeason,
  simulate,
  sourceKey,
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

  it('starts simulated for the first city', () => {
    const st = initialWeather(now);
    expect(st).toMatchObject({
      mode: 'auto',
      cityId: CITIES[0]?.id,
      status: 'simulated',
      lastError: null,
    });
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

  it('refuses live weather and falls back to the simulation', () => {
    const st = setLiveOptIn(initialWeather(now), true, now);
    expect(st).toMatchObject({ status: 'fallback', lastError: 'disabled' });
    expect(sourceKey(st)).toBe('fallback');
    expect(current(st, now).source).toBe('simulated');
    // A manual choice does not try live weather.
    expect(setMode(st, 'manual', now).status).toBe('manual');
    expect(refresh(setLiveOptIn(st, false, now), now).status).toBe('simulated');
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
