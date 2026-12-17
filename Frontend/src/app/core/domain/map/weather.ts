/*
 * The map's weather (prototype shared/weather.js), ported verbatim as pure functions over an immutable state.
 *
 * Weather is decoration only: it never blocks learning, never changes XP and never gates content. It is simulated
 * from the chosen city, the date and the 3-hour block, weighted by season. The prototype also prepared a live provider
 * that it constructs with the network disabled, so an opt-in always fails before any request is made and the map falls
 * back to the simulation; only that refusal is ported. Privacy: no geolocation, only a manually chosen city id.
 */
import { nth } from './geometry';
export const CONDITIONS = ['sunny', 'cloudy', 'rain', 'snow', 'wind', 'fog', 'storm'] as const;
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
export type Condition = (typeof CONDITIONS)[number];
export type Season = (typeof SEASONS)[number];
export type Phase = 'dawn' | 'day' | 'dusk' | 'night';

export const isCondition = (v: unknown): v is Condition => CONDITIONS.includes(v as Condition);
export const isSeason = (v: unknown): v is Season => SEASONS.includes(v as Season);

export type City = Readonly<{ id: string; name: string; lat: number; lon: number }>;
/** Manually selectable cities (public city-centre coordinates, 2 decimals). Never the learner's position. */
export const CITIES: readonly City[] = [
  { id: 'cluj', name: 'Cluj-Napoca', lat: 46.77, lon: 23.6 },
  { id: 'targu-mures', name: 'Târgu Mureș', lat: 46.54, lon: 24.56 },
  { id: 'miercurea-ciuc', name: 'Miercurea Ciuc', lat: 46.36, lon: 25.8 },
  { id: 'sfantu-gheorghe', name: 'Sfântu Gheorghe', lat: 45.86, lon: 25.79 },
  { id: 'oradea', name: 'Oradea', lat: 47.07, lon: 21.92 },
  { id: 'satu-mare', name: 'Satu Mare', lat: 47.79, lon: 22.89 },
  { id: 'brasov', name: 'Brașov', lat: 45.65, lon: 25.61 },
  { id: 'bucuresti', name: 'București', lat: 44.43, lon: 26.1 },
];
const FIRST_CITY = nth(CITIES, 0);
export const cityById = (id: string): City => CITIES.find((c) => c.id === id) ?? FIRST_CITY;

export const seasonOf = (d: Date): Season => {
  const m = d.getMonth();
  return m >= 2 && m <= 4
    ? 'spring'
    : m >= 5 && m <= 7
      ? 'summer'
      : m >= 8 && m <= 10
        ? 'autumn'
        : 'winter';
};

/** Approximate sunrise / sunset (minutes after local midnight), ±15 min — good enough for atmosphere. */
export function sunTimes(city: City, d: Date): { sunrise: number; sunset: number } {
  const start = new Date(d.getFullYear(), 0, 0),
    n = Math.floor((d.getTime() - start.getTime()) / 864e5);
  const rad = Math.PI / 180,
    decl = 23.44 * Math.sin((2 * Math.PI * (284 + n)) / 365) * rad,
    lat = city.lat * rad;
  const cosH = Math.max(
    -1,
    Math.min(
      1,
      (Math.sin(-0.833 * rad) - Math.sin(lat) * Math.sin(decl)) / (Math.cos(lat) * Math.cos(decl)),
    ),
  );
  const half = (Math.acos(cosH) / rad / 15) * 60;
  const tz = -d.getTimezoneOffset();
  const noon = 720 - 4 * city.lon + tz - 0;
  return { sunrise: Math.round(noon - half), sunset: Math.round(noon + half) };
}

/** dawn / day / dusk / night from the sun times. */
export function phaseOf(snap: Readonly<{ sunrise: number; sunset: number }>, d: Date): Phase {
  const m = d.getHours() * 60 + d.getMinutes();
  if (m >= snap.sunrise - 40 && m < snap.sunrise + 50) return 'dawn';
  if (m >= snap.sunset - 50 && m < snap.sunset + 40) return 'dusk';
  return m >= snap.sunrise + 50 && m < snap.sunset - 50 ? 'day' : 'night';
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export type WeatherSource = 'simulated' | 'manual';
export type WeatherSnapshot = Readonly<{
  condition: Condition;
  season: Season;
  tempC: number;
  windKmh: number;
  sunrise: number;
  sunset: number;
  city: string;
  source: WeatherSource;
}>;
export type WeatherNow = WeatherSnapshot & Readonly<{ phase: Phase }>;

const BAG: Readonly<Record<Season, readonly Condition[]>> = {
  winter: ['snow', 'snow', 'cloudy', 'fog', 'sunny', 'wind'],
  spring: ['rain', 'sunny', 'cloudy', 'sunny', 'wind', 'storm'],
  summer: ['sunny', 'sunny', 'sunny', 'cloudy', 'storm', 'rain'],
  autumn: ['rain', 'fog', 'wind', 'cloudy', 'sunny', 'rain'],
};
const TEMP: Readonly<Record<Season, number>> = { winter: -2, spring: 12, summer: 25, autumn: 10 };

/** Deterministic simulated weather: varies by city, date and 3-hour block, weighted by season. */
export function simulate(city: City, now: Date): WeatherSnapshot {
  const season = seasonOf(now),
    h = hash(`${city.id}:${now.toDateString()}:${String(Math.floor(now.getHours() / 3))}`);
  const bag = BAG[season];
  const condition = nth(bag, h % bag.length);
  const s = sunTimes(city, now);
  return {
    condition,
    season,
    tempC: TEMP[season] + (h % 9) - 4 - (condition === 'rain' || condition === 'storm' ? 3 : 0),
    windKmh: condition === 'wind' || condition === 'storm' ? 40 + (h % 20) : 5 + (h % 15),
    sunrise: s.sunrise,
    sunset: s.sunset,
    city: city.id,
    source: 'simulated',
  };
}

export type WeatherMode = 'auto' | 'manual';
export type WeatherStatus = 'simulated' | 'manual' | 'fallback';
export type WeatherState = Readonly<{
  mode: WeatherMode;
  manual: Readonly<{ condition: Condition; season: Season | 'auto' }>;
  liveOptIn: boolean;
  cityId: string;
  sim: WeatherSnapshot;
  status: WeatherStatus;
  /** Why live weather was not used: always 'disabled' here, because the prototype never enabled the network. */
  lastError: 'disabled' | null;
}>;

/** Recomputes the simulation for `now`; an opt-in to live weather falls back to it. */
export function refresh(
  st: Omit<WeatherState, 'sim'> & { sim?: WeatherSnapshot },
  now: Date,
): WeatherState {
  const sim = simulate(cityById(st.cityId), now);
  if (st.liveOptIn && st.mode === 'auto')
    return { ...st, sim, status: 'fallback', lastError: 'disabled' };
  return {
    ...st,
    sim,
    status: st.mode === 'manual' ? 'manual' : 'simulated',
    lastError: st.lastError,
  };
}

export function initialWeather(now: Date): WeatherState {
  return refresh(
    {
      mode: 'auto',
      manual: { condition: 'sunny', season: 'auto' },
      liveOptIn: false,
      cityId: FIRST_CITY.id,
      status: 'simulated',
      lastError: null,
    },
    now,
  );
}

/** The weather now: the simulation, with the manual condition and season when chosen, and the time of day. */
export function current(st: WeatherState, now: Date): WeatherNow {
  const snap = { ...st.sim };
  if (st.mode === 'manual') {
    snap.condition = st.manual.condition;
    snap.source = 'manual';
  }
  if (st.manual.season !== 'auto') snap.season = st.manual.season;
  return { ...snap, phase: phaseOf(snap, now) };
}

export const setMode = (st: WeatherState, m: string, now: Date): WeatherState =>
  refresh({ ...st, mode: m === 'manual' ? 'manual' : 'auto' }, now);
export const setCondition = (st: WeatherState, c: string, now: Date): WeatherState =>
  refresh(
    isCondition(c) ? { ...st, manual: { ...st.manual, condition: c }, mode: 'manual' } : st,
    now,
  );
export const setSeason = (st: WeatherState, s: string, now: Date): WeatherState =>
  refresh({ ...st, manual: { ...st.manual, season: isSeason(s) ? s : 'auto' } }, now);
export const setCity = (st: WeatherState, id: string, now: Date): WeatherState =>
  refresh({ ...st, cityId: cityById(id).id }, now);
export const setLiveOptIn = (st: WeatherState, on: boolean, now: Date): WeatherState =>
  refresh({ ...st, liveOptIn: on }, now);

/** Which source the interface names: fallback (live failed), manual, or simulated. */
export const sourceKey = (st: WeatherState): 'fallback' | 'manual' | 'simulated' =>
  st.status === 'fallback' ? 'fallback' : st.mode === 'manual' ? 'manual' : 'simulated';
