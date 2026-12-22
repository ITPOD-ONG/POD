/*
 * The map's weather (prototype shared/weather.js) as pure functions over an immutable state, and since D-044 the real
 * weather on top of it.
 *
 * Weather is decoration only: it never blocks learning, never changes XP and never gates content.
 *
 * - Live (the default): the real conditions and sun times at the device's own position when the learner shares it
 *   with the browser, else at the chosen city. Only a position rounded to a tenth of a degree ever leaves this
 *   module's callers (coarse()); the exact one is never kept.
 * - The estimate: the prototype's weather, unchanged (the city, the date and the 3-hour block, weighted by season).
 *   It is what the map shows until the first real reading arrives, when the real weather cannot be read (no network),
 *   and when the learner turns live weather off.
 * - Manual: the condition and season chosen in the Design Lab or in the address, for a visit.
 */
import { nth } from './geometry';
export const CONDITIONS = ['sunny', 'cloudy', 'rain', 'snow', 'wind', 'fog', 'storm'] as const;
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
export type Condition = (typeof CONDITIONS)[number];
export type Season = (typeof SEASONS)[number];
export type Phase = 'dawn' | 'day' | 'dusk' | 'night';

export const isCondition = (v: unknown): v is Condition => CONDITIONS.includes(v as Condition);
export const isSeason = (v: unknown): v is Season => SEASONS.includes(v as Season);

/** A position on Earth, in degrees. */
export type Place = Readonly<{ lat: number; lon: number }>;
/**
 * A coordinate rounded to a tenth of a degree (about 8 to 11 km): as fine as the weather needs, and as fine as the
 * device's position is ever kept or sent (D-044).
 */
export const coarse = (degrees: number): number => Math.round(degrees * 10) / 10 + 0;
export const coarsePlace = (p: Place): Place => ({ lat: coarse(p.lat), lon: coarse(p.lon) });
/** The place id of the device's own position, where a city has its own id. */
export const DEVICE_PLACE = 'device';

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

const FLIPPED: Readonly<Record<Season, Season>> = {
  spring: 'autumn',
  summer: 'winter',
  autumn: 'spring',
  winter: 'summer',
};
/** The season of the date at a latitude: south of the equator the year is the other way round. */
export const seasonAt = (d: Date, lat: number): Season =>
  lat < 0 ? FLIPPED[seasonOf(d)] : seasonOf(d);

/**
 * Approximate sunrise / sunset (minutes after local midnight), ±15 min: the estimate's, used while the real sun times
 * are not known.
 */
export function sunTimes(city: Place, d: Date): { sunrise: number; sunset: number } {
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

export type WeatherSource = 'live' | 'simulated' | 'manual';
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

/** The estimate: deterministic weather that varies by city, date and 3-hour block, weighted by season. */
export function simulate(city: City, now: Date): WeatherSnapshot {
  const season = seasonAt(now, city.lat),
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

/**
 * The real weather at a place, as the API gives it: a WMO weather code (the standard table the weather services
 * share), °C, km/h, and today's sunrise and sunset and the time of the observation in epoch seconds.
 */
export type LiveReading = Readonly<{
  code: number;
  tempC: number;
  windKmh: number;
  gustKmh: number;
  sunrise: number;
  sunset: number;
  observedAt: number;
}>;

/** Under a dry sky the map shows wind from a strong breeze (Beaufort 6), or from gusts that bend the trees. */
export const WINDY_KMH = 39;
export const GUSTY_KMH = 60;

/**
 * The map's condition for a WMO weather code: thunder is a storm; snow, snow grains and snow showers are snow;
 * drizzle, rain, freezing rain and showers are rain; fog and rime fog are fog. A dry sky is windy when the wind says
 * so, else sunny when clear or mainly clear (the map draws a moon at night), else cloudy.
 */
export function conditionOf(code: number, windKmh: number, gustKmh: number): Condition {
  if (code >= 95) return 'storm';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if (code === 45 || code === 48) return 'fog';
  if (windKmh >= WINDY_KMH || gustKmh >= GUSTY_KMH) return 'wind';
  return code <= 1 ? 'sunny' : 'cloudy';
}

const minuteOfDay = (d: Date): number => d.getHours() * 60 + d.getMinutes();

/**
 * A real reading as the map shows it. The sun times become minutes after the device's local midnight, like the
 * estimate's. The estimate's are used where the reading has no usable pair: the sun does not rise or set there
 * today (the source then sends the same instant twice), or the device's clock is in another part of the world than
 * the place.
 */
export function liveSnapshot(
  reading: LiveReading,
  at: Place,
  placeId: string,
  now: Date,
): WeatherSnapshot {
  const sunrise = minuteOfDay(new Date(reading.sunrise * 1000)),
    sunset = minuteOfDay(new Date(reading.sunset * 1000));
  const sun =
    reading.sunset > reading.sunrise && sunset > sunrise ? { sunrise, sunset } : sunTimes(at, now);
  return {
    condition: conditionOf(reading.code, reading.windKmh, reading.gustKmh),
    season: seasonAt(now, at.lat),
    tempC: Math.round(reading.tempC) + 0,
    windKmh: Math.round(reading.windKmh),
    sunrise: sun.sunrise,
    sunset: sun.sunset,
    city: placeId,
    source: 'live',
  };
}

/** The real weather is read again this often (the weather source renews its own every 15 minutes). */
export const LIVE_REFRESH_MS = 15 * 60_000;
/** After a reading that failed, the next one is tried this soon. */
export const LIVE_RETRY_MS = 2 * 60_000;
/** A real reading is shown this long after it was read, when a newer one cannot be had. */
export const LIVE_KEEP_MS = 60 * 60_000;

export type WeatherMode = 'auto' | 'manual';
export type WeatherStatus = 'live' | 'simulated' | 'manual' | 'fallback';
export type WeatherState = Readonly<{
  mode: WeatherMode;
  manual: Readonly<{ condition: Condition; season: Season | 'auto' }>;
  /** Live weather is wanted (the default). Off, the map shows the estimate and asks the network for nothing. */
  liveOptIn: boolean;
  cityId: string;
  /** The device's own position, rounded (coarse()), once the learner shared it with the browser. */
  device: Place | null;
  /** The device's position is used when it is known; false once the learner chose a city in its place. */
  useDevice: boolean;
  /** The estimate for the place and the clock. */
  sim: WeatherSnapshot;
  /** The last real reading: what the map shows of it, the place it was read for and when (ms). */
  live: Readonly<{ snap: WeatherSnapshot; place: string; at: number }> | null;
  status: WeatherStatus;
  /** Why the real weather is not shown: it could not be read. */
  lastError: 'unavailable' | null;
}>;

/** The place the weather is for: the device's position when it is known and used, else the chosen city. */
export function placeOf(st: Pick<WeatherState, 'cityId' | 'device' | 'useDevice'>): City {
  return st.device && st.useDevice
    ? { id: DEVICE_PLACE, name: '', lat: st.device.lat, lon: st.device.lon }
    : cityById(st.cityId);
}
/** Names the place, to tell a reading for it from one for another. */
export const placeKey = (st: Pick<WeatherState, 'cityId' | 'device' | 'useDevice'>): string => {
  const place = placeOf(st);
  return `${place.id}:${String(place.lat)},${String(place.lon)}`;
};
/** Whether the real weather is to be read and shown: live weather is on and no weather was chosen by hand. */
export const wantsLive = (st: Pick<WeatherState, 'liveOptIn' | 'mode'>): boolean =>
  st.liveOptIn && st.mode === 'auto';

/** Recomputes the estimate for `now`, lets go of a real reading that is too old, and names the source. */
export function refresh(
  st: Omit<WeatherState, 'sim' | 'status'> & { sim?: WeatherSnapshot; status?: WeatherStatus },
  now: Date,
): WeatherState {
  const sim = simulate(placeOf(st), now);
  const live =
    st.liveOptIn && st.live && now.getTime() - st.live.at < LIVE_KEEP_MS ? st.live : null;
  const lastError = st.liveOptIn ? st.lastError : null;
  const status: WeatherStatus =
    st.mode === 'manual'
      ? 'manual'
      : !st.liveOptIn
        ? 'simulated'
        : live
          ? 'live'
          : lastError
            ? 'fallback'
            : 'simulated';
  return { ...st, sim, live, lastError, status };
}

/** The weather a visit starts with: the estimate, and live weather wanted unless `live` says no. */
export function initialWeather(now: Date, live = true): WeatherState {
  return refresh(
    {
      mode: 'auto',
      manual: { condition: 'sunny', season: 'auto' },
      liveOptIn: live,
      cityId: FIRST_CITY.id,
      device: null,
      useDevice: true,
      live: null,
      lastError: null,
    },
    now,
  );
}

/**
 * The weather now: the real reading while live weather is on and one is known, else the estimate; with the manual
 * condition and season when chosen, and the time of day.
 */
export function current(st: WeatherState, now: Date): WeatherNow {
  const snap = { ...(wantsLive(st) && st.live ? st.live.snap : st.sim) };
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
/**
 * The place chosen in the Design Lab: a city, which then stands in for a known device position, or DEVICE_PLACE to
 * follow the device again.
 */
export const setCity = (st: WeatherState, id: string, now: Date): WeatherState =>
  refresh(
    id === DEVICE_PLACE
      ? { ...st, useDevice: true }
      : { ...st, cityId: cityById(id).id, useDevice: st.device ? false : st.useDevice },
    now,
  );
/** Live weather on or off. Off, the real reading is let go of. */
export const setLiveOptIn = (st: WeatherState, on: boolean, now: Date): WeatherState =>
  refresh({ ...st, liveOptIn: on, live: on ? st.live : null, lastError: null }, now);
/** The device gave its position: it is kept rounded, and used unless the learner chose a city. */
export const setDevice = (st: WeatherState, place: Place, now: Date): WeatherState =>
  refresh({ ...st, device: coarsePlace(place) }, now);
/** The browser no longer gives the device's position: it is let go of, and the chosen city is the place again. */
export const forgetDevice = (st: WeatherState, now: Date): WeatherState =>
  st.device ? refresh({ ...st, device: null }, now) : st;
/** A real reading arrived for the state's place. */
export const withLive = (st: WeatherState, reading: LiveReading, now: Date): WeatherState => {
  if (!st.liveOptIn) return st;
  const place = placeOf(st);
  return refresh(
    {
      ...st,
      live: {
        snap: liveSnapshot(reading, place, place.id, now),
        place: placeKey(st),
        at: now.getTime(),
      },
      lastError: null,
    },
    now,
  );
};
/**
 * The real weather could not be read. A reading of this place that is still recent stays; one of another place goes,
 * and the map shows the estimate, named as the fallback.
 */
export const liveFailed = (st: WeatherState, now: Date): WeatherState =>
  st.liveOptIn
    ? refresh(
        {
          ...st,
          live: st.live?.place === placeKey(st) ? st.live : null,
          lastError: 'unavailable',
        },
        now,
      )
    : st;

/** Which source the interface names: live, fallback (live could not be read), manual, or simulated. */
export const sourceKey = (st: WeatherState): WeatherStatus => st.status;

/** Whether two weather values are the same in everything (they are small, plain values). */
export const sameWeather = (a: unknown, b: unknown): boolean =>
  a === b || JSON.stringify(a) === JSON.stringify(b);
