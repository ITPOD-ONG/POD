import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';
import { parseConfig } from '../src/config.ts';
import {
  EDGE_CLIENT_IP_HEADER,
  EDGE_ONLY_MESSAGE,
  EDGE_SECRET_HEADER,
} from '../src/middleware/edgeOnly.ts';
import { silentLogger } from '../src/utils/logger.ts';
import { fakeDb, offlineConfig } from './helpers.ts';

const SECRET = 'a-synthetic-edge-secret-of-forty-characters';
const behindEdge = parseConfig({
  NODE_ENV: 'test',
  DATABASE_URL: 'postgres://pod:a-long-test-password@127.0.0.1:1/unused',
  CORS_ORIGINS: 'http://localhost:4200',
  ORIGIN_SECRET: SECRET,
});
// The health check's query answers; every other query finds nothing (no session).
const db = fakeDb(() => Promise.resolve({ rows: [{ ok: 1 }] }) as never);
const HEALTH = '/api/v1/health';
const ACCOUNT = '/api/v1/auth/me';

describe('behind the edge (ORIGIN_SECRET set)', () => {
  const app = () => createApp({ config: behindEdge, db, logger: silentLogger });

  it('refuses a request that did not come through the edge', async () => {
    const direct = await request(app()).get(ACCOUNT);
    expect(direct.status).toBe(403);
    expect(direct.body).toEqual({ success: false, message: EDGE_ONLY_MESSAGE });

    const guessed = await request(app()).get(ACCOUNT).set(EDGE_SECRET_HEADER, `${SECRET}x`);
    expect(guessed.status).toBe(403);
    const posted = await request(app()).post('/api/v1/auth/login').send({});
    expect(posted.status).toBe(403);
  });

  it('passes a request that carries the secret on to the API', async () => {
    const response = await request(app()).get(ACCOUNT).set(EDGE_SECRET_HEADER, SECRET);
    // Past the edge check: refused only because nobody is signed in.
    expect(response.status).toBe(401);
  });

  it('keeps the health check open to the platform, for reading only', async () => {
    expect((await request(app()).get(HEALTH)).status).toBe(200);
    expect((await request(app()).post(HEALTH)).status).toBe(403);
  });

  it('counts each browser the edge reports on its own', async () => {
    const limited = createApp({
      config: behindEdge,
      db,
      logger: silentLogger,
      generalLimit: { windowMs: 60_000, limit: 2 },
    });
    const from = (ip: string) =>
      request(limited).get(HEALTH).set(EDGE_SECRET_HEADER, SECRET).set(EDGE_CLIENT_IP_HEADER, ip);

    expect((await from('203.0.113.7')).status).toBe(200);
    expect((await from('203.0.113.7')).status).toBe(200);
    expect((await from('203.0.113.7')).status).toBe(429);
    // Another learner is not held back by the first one's requests.
    expect((await from('203.0.113.8')).status).toBe(200);
    expect((await from('2001:db8::8')).status).toBe(200);
  });

  it('falls back to the connection when the reported address is not an address', async () => {
    const limited = createApp({
      config: behindEdge,
      db,
      logger: silentLogger,
      generalLimit: { windowMs: 60_000, limit: 1 },
    });
    const from = (ip: string) =>
      request(limited).get(HEALTH).set(EDGE_SECRET_HEADER, SECRET).set(EDGE_CLIENT_IP_HEADER, ip);

    expect((await from('not-an-address')).status).toBe(200);
    expect((await from('still-not-an-address')).status).toBe(429);
  });
});

describe('reached directly (no ORIGIN_SECRET)', () => {
  it('answers without the secret and never believes a reported address', async () => {
    const app = createApp({
      config: offlineConfig,
      db,
      logger: silentLogger,
      generalLimit: { windowMs: 60_000, limit: 2 },
    });
    const from = (ip: string) => request(app).get(HEALTH).set(EDGE_CLIENT_IP_HEADER, ip);

    expect((await from('203.0.113.7')).status).toBe(200);
    expect((await from('203.0.113.8')).status).toBe(200);
    // A client that names a new address each time is still one client.
    expect((await from('203.0.113.9')).status).toBe(429);
  });
});
