import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';
import { createPool } from '../src/db.ts';
import { HealthService } from '../src/services/HealthService.ts';
import { HttpError } from '../src/utils/httpError.ts';
import { silentLogger } from '../src/utils/logger.ts';
import { offlineConfig, testPool } from './helpers.ts';

describe('HealthService', () => {
  it('reports ok when the database answers', async () => {
    const service = new HealthService({ ping: () => Promise.resolve(true) }, silentLogger);
    await expect(service.check()).resolves.toEqual({ status: 'ok', database: 'up' });
  });

  it('throws 503 when the database is unreachable', async () => {
    const service = new HealthService(
      { ping: () => Promise.reject(new Error('ECONNREFUSED')) },
      silentLogger,
    );
    await expect(service.check()).rejects.toEqual(
      new HttpError(503, 'The service is temporarily unavailable'),
    );
  });
});

describe('GET /api/v1/health', () => {
  const pool = testPool();
  afterAll(() => pool.end());

  it('returns 200 with the real test database', async () => {
    const app = createApp({ config: offlineConfig, db: pool, logger: silentLogger });
    const response = await request(app).get('/api/v1/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ success: true, payload: { status: 'ok', database: 'up' } });
  });

  it('returns 503 when PostgreSQL cannot be reached', async () => {
    const unreachable = createPool(
      { databaseUrl: 'postgres://pod:unused-password@127.0.0.1:1/none' },
      silentLogger,
      1,
    );
    const app = createApp({ config: offlineConfig, db: unreachable, logger: silentLogger });
    const response = await request(app).get('/api/v1/health');
    await unreachable.end();
    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      success: false,
      message: 'The service is temporarily unavailable',
    });
  });
});
