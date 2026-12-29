import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';
import { silentLogger } from '../src/utils/logger.ts';
import { fakeDb, offlineConfig } from './helpers.ts';

describe('general rate limit', () => {
  it('answers 429 in the API failure format once the budget is spent', async () => {
    const db = fakeDb(() => Promise.resolve({ rows: [{ ok: 1 }] }) as never);
    const app = createApp({
      config: offlineConfig,
      db,
      logger: silentLogger,
      generalLimit: { windowMs: 60_000, limit: 2 },
    });
    expect((await request(app).get('/api/v1/health')).status).toBe(200);
    expect((await request(app).get('/api/v1/health')).status).toBe(200);
    const limited = await request(app).get('/api/v1/health');
    expect(limited.status).toBe(429);
    expect(limited.body).toEqual({
      success: false,
      message: 'Too many requests, please try again later',
    });
    expect(limited.headers['retry-after']).toBeDefined();
  });

  it('has the size the configuration gives it (API_RATE_LIMIT)', async () => {
    const db = fakeDb(() => Promise.resolve({ rows: [{ ok: 1 }] }) as never);
    const app = createApp({
      config: { ...offlineConfig, apiRateLimit: 1 },
      db,
      logger: silentLogger,
    });
    expect((await request(app).get('/api/v1/health')).status).toBe(200);
    expect((await request(app).get('/api/v1/health')).status).toBe(429);
  });
});
