import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runMigrations } from '../scripts/migrate.ts';
import { createApp } from '../src/app.ts';
import type { Pool } from '../src/db.ts';
import {
  WEATHER_TIMEOUT_MS,
  WeatherRepository,
  type Fetch,
  type WeatherReading,
} from '../src/repositories/WeatherRepository.ts';
import {
  coarse,
  WEATHER_CACHE_CELLS,
  WEATHER_CACHE_MS,
  WEATHER_STALE_MS,
  WEATHER_UNAVAILABLE_MESSAGE,
  WeatherService,
} from '../src/services/WeatherService.ts';
import { HttpError } from '../src/utils/httpError.ts';
import { silentLogger, type LogFields } from '../src/utils/logger.ts';
import { offlineConfig, signedIn, TEST_PASSWORD_COST, testPool } from './helpers.ts';

// The weather source's answer for a cloudy winter afternoon near Cluj-Napoca (its documented shape, with the units
// the repository asks for). No test here leaves the machine: each gives the app its own fetch.
const SOURCE_ANSWER = {
  latitude: 46.809105,
  longitude: 23.655073,
  utc_offset_seconds: 7200,
  timezone: 'Europe/Bucharest',
  current: {
    time: 1797938100,
    interval: 900,
    temperature_2m: 8.4,
    weather_code: 3,
    wind_speed_10m: 6.1,
    wind_gusts_10m: 13.3,
  },
  daily: { time: [1797897600], sunrise: [1797919673], sunset: [1797950402] },
};
const READING: WeatherReading = {
  code: 3,
  tempC: 8.4,
  windKmh: 6.1,
  gustKmh: 13.3,
  sunrise: 1797919673,
  sunset: 1797950402,
  observedAt: 1797938100,
};

/** A fetch that answers with `body` and records what it was asked. */
function fakeFetch(body: unknown, status = 200) {
  const asked: { url: URL; init: RequestInit | undefined }[] = [];
  const fetcher: Fetch = (input, init) => {
    asked.push({ url: new URL(input instanceof Request ? input.url : input), init });
    return Promise.resolve(Response.json(body, { status }));
  };
  return { fetcher, asked };
}

describe('WeatherRepository', () => {
  const url = 'https://weather.test/v1/forecast';

  it('asks the source for the place only, and reads the conditions and the sun times', async () => {
    const { fetcher, asked } = fakeFetch(SOURCE_ANSWER);
    expect(await new WeatherRepository(url, fetcher).current(46.8, 23.6)).toEqual(READING);
    expect(asked).toHaveLength(1);
    const sent = asked[0]?.url;
    expect(`${sent?.origin ?? ''}${sent?.pathname ?? ''}`).toBe(url);
    expect(Object.fromEntries(sent?.searchParams ?? [])).toEqual({
      latitude: '46.8',
      longitude: '23.6',
      current: 'temperature_2m,weather_code,wind_speed_10m,wind_gusts_10m',
      daily: 'sunrise,sunset',
      wind_speed_unit: 'kmh',
      timeformat: 'unixtime',
      timezone: 'auto',
      forecast_days: '1',
    });
    // No cookie, no credentials, nothing of the caller: only the accepted format and a time limit.
    expect(asked[0]?.init?.headers).toEqual({ accept: 'application/json' });
    expect(asked[0]?.init?.signal).toBeInstanceOf(AbortSignal);
    expect(WEATHER_TIMEOUT_MS).toBeLessThanOrEqual(10_000);
  });

  it('fails when the source refuses or sends something else', async () => {
    const read = (body: unknown, status = 200) =>
      new WeatherRepository(url, fakeFetch(body, status).fetcher).current(46.8, 23.6);
    await expect(read({ error: true, reason: 'busy' }, 429)).rejects.toThrow('answered 429');
    await expect(read({ current: {} })).rejects.toThrow('unexpected answer');
    await expect(
      read({ ...SOURCE_ANSWER, current: { ...SOURCE_ANSWER.current, weather_code: 'rain' } }),
    ).rejects.toThrow('unexpected answer');
    await expect(read({ ...SOURCE_ANSWER, daily: { sunrise: [], sunset: [] } })).rejects.toThrow(
      'unexpected answer',
    );
  });

  it('names no place in its failures', async () => {
    const failing: Fetch = () => Promise.resolve(Response.json({}, { status: 500 }));
    const error = await new WeatherRepository(url, failing).current(46.77, 23.6).catch(String);
    expect(error).not.toMatch(/46|23/);
  });
});

describe('WeatherService', () => {
  function service(options: { fail?: () => boolean } = {}) {
    const clock = { now: 1_000_000 };
    const asked: [number, number][] = [];
    const warnings: { event: string; fields: LogFields | undefined }[] = [];
    const weather = new WeatherService(
      {
        current: (lat, lon) => {
          asked.push([lat, lon]);
          return options.fail?.()
            ? Promise.reject(new Error('The weather source answered 500'))
            : Promise.resolve({ ...READING, tempC: asked.length });
        },
      },
      {
        ...silentLogger,
        warn: (event, fields) => {
          warnings.push({ event, fields });
        },
      },
      () => clock.now,
    );
    return { weather, clock, asked, warnings };
  }

  it('rounds a position to a tenth of a degree', () => {
    expect(coarse(46.7712)).toBe(46.8);
    expect(coarse(23.5899)).toBe(23.6);
    expect(coarse(-33.86)).toBe(-33.9);
    expect(Object.is(coarse(-0.04), 0)).toBe(true);
  });

  it('reads the weather of the cell, never of the exact position', async () => {
    const { weather, asked } = service();
    expect(await weather.read(46.7712, 23.5899)).toEqual({
      ...READING,
      tempC: 1,
      lat: 46.8,
      lon: 23.6,
    });
    expect(asked).toEqual([[46.8, 23.6]]);
  });

  it('answers a cell from memory for ten minutes, then reads it again', async () => {
    const { weather, clock, asked } = service();
    await weather.read(46.8, 23.6);
    // someone else in the same cell
    clock.now += WEATHER_CACHE_MS - 1;
    expect((await weather.read(46.83, 23.57)).tempC).toBe(1);
    expect(asked).toHaveLength(1);
    clock.now += 1;
    expect((await weather.read(46.8, 23.6)).tempC).toBe(2);
    // another cell has its own reading
    expect((await weather.read(47.1, 21.9)).tempC).toBe(3);
    expect(asked).toEqual([
      [46.8, 23.6],
      [46.8, 23.6],
      [47.1, 21.9],
    ]);
  });

  it('asks the source once for those who ask at the same moment', async () => {
    const { weather, asked } = service();
    const [a, b] = await Promise.all([weather.read(46.8, 23.6), weather.read(46.8, 23.6)]);
    expect(a).toEqual(b);
    expect(asked).toHaveLength(1);
  });

  it('gives a reading up to an hour old when the source fails, then 503', async () => {
    let down = false;
    const { weather, clock, warnings } = service({ fail: () => down });
    await weather.read(46.8, 23.6);
    down = true;
    clock.now += WEATHER_STALE_MS - 1;
    expect((await weather.read(46.8, 23.6)).tempC).toBe(1);
    clock.now += 1;
    await expect(weather.read(46.8, 23.6)).rejects.toEqual(
      new HttpError(503, WEATHER_UNAVAILABLE_MESSAGE),
    );
    // a cell never read has nothing to give
    await expect(weather.read(10, 10)).rejects.toEqual(
      new HttpError(503, WEATHER_UNAVAILABLE_MESSAGE),
    );
    // the failure is logged without the place
    expect(warnings.map((w) => w.event)).toEqual(Array(3).fill('weather.unavailable'));
    expect(JSON.stringify(warnings)).not.toMatch(/46\.8|23\.6/);
    // and it is tried again once the source is back
    down = false;
    expect((await weather.read(46.8, 23.6)).tempC).toBe(5);
  });

  it('keeps a bounded number of cells', async () => {
    const { weather, asked } = service();
    for (let i = 0; i <= WEATHER_CACHE_CELLS; i++) await weather.read(0, i / 10);
    const before = asked.length;
    // the newest is still kept, the oldest was dropped
    await weather.read(0, WEATHER_CACHE_CELLS / 10);
    expect(asked.length).toBe(before);
    await weather.read(0, 0);
    expect(asked.length).toBe(before + 1);
  });
});

describe('weather route', () => {
  const schema = `weather_test_${String(process.pid)}`;
  let admin: Pool;
  let pool: Pool;

  beforeAll(async () => {
    admin = testPool();
    await admin.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    await admin.query(`CREATE SCHEMA ${schema}`);
    pool = testPool({ searchPath: schema });
    await runMigrations(pool, undefined, silentLogger);
  });

  afterAll(async () => {
    await pool.end();
    await admin.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    await admin.end();
  });

  const app = (fetcher: Fetch) =>
    createApp({
      config: offlineConfig,
      db: pool,
      logger: silentLogger,
      passwordCost: TEST_PASSWORD_COST,
      fetch: fetcher,
    });

  it('needs a session, and asks the source nothing without one', async () => {
    const { fetcher, asked } = fakeFetch(SOURCE_ANSWER);
    const response = await request(app(fetcher)).get('/api/v1/weather?lat=46.8&lon=23.6');
    expect(response.status).toBe(401);
    expect(asked).toHaveLength(0);
  });

  it('gives the signed-in learner the weather of the cell around the place', async () => {
    const { fetcher, asked } = fakeFetch(SOURCE_ANSWER);
    const { agent } = await signedIn(app(fetcher));
    const response = await agent.get('/api/v1/weather?lat=46.7712&lon=23.5899');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      payload: { ...READING, lat: 46.8, lon: 23.6 },
    });
    expect(response.headers['cache-control']).toBe('private, no-store');
    // the source saw the cell, and nothing of the session
    expect(asked).toHaveLength(1);
    expect(asked[0]?.url.searchParams.get('latitude')).toBe('46.8');
    expect(asked[0]?.url.searchParams.get('longitude')).toBe('23.6');
    expect(JSON.stringify(asked[0]?.init?.headers)).not.toMatch(/cookie|pod_session/i);
  });

  it('refuses a place that is missing, not a number or not on Earth', async () => {
    const { fetcher, asked } = fakeFetch(SOURCE_ANSWER);
    const { agent } = await signedIn(app(fetcher));
    for (const query of [
      '',
      '?lat=46.8',
      '?lat=north&lon=23.6',
      '?lat=91&lon=23.6',
      '?lat=46.8&lon=-180.1',
      '?lat=46.8&lon=23.6&lon=24',
      '?lat=1e2&lon=23.6',
    ]) {
      const response = await agent.get(`/api/v1/weather${query}`);
      expect(response.status, query).toBe(400);
      expect(response.body.success, query).toBe(false);
    }
    expect(asked).toHaveLength(0);
  });

  it('answers 503 in the envelope when the source cannot be reached', async () => {
    const failing: Fetch = () => Promise.reject(new TypeError('fetch failed'));
    const { agent } = await signedIn(app(failing));
    const response = await agent.get('/api/v1/weather?lat=46.8&lon=23.6');
    expect(response.status).toBe(503);
    expect(response.body).toEqual({ success: false, message: WEATHER_UNAVAILABLE_MESSAGE });
  });
});
