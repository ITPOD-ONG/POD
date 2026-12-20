import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runMigrations } from '../scripts/migrate.ts';
import { createApp } from '../src/app.ts';
import type { Pool } from '../src/db.ts';
import { ProgressService, UNKNOWN_FORMAT_MESSAGE } from '../src/services/ProgressService.ts';
import type { ProgressDocument } from '../src/types/progress.ts';
import { HttpError } from '../src/utils/httpError.ts';
import { silentLogger } from '../src/utils/logger.ts';
import { offlineConfig, signedIn, TEST_PASSWORD_COST, testPool } from './helpers.ts';

describe('ProgressService', () => {
  function inMemory() {
    const saved = new Map<string, ProgressDocument>();
    const service = new ProgressService({
      find: (userId, scope) => Promise.resolve(saved.get(`${userId}/${scope}`) ?? null),
      save: (userId, scope, state) => {
        saved.set(`${userId}/${scope}`, state);
        return Promise.resolve();
      },
    });
    return { service, saved };
  }

  it('returns null until something is saved, then the last save', async () => {
    const { service } = inMemory();
    expect(await service.load('u1', 'map')).toEqual({ state: null });
    await service.save('u1', 'map', { v: 1, xp: 10 });
    await service.save('u1', 'map', { v: 1, xp: 20 });
    expect(await service.load('u1', 'map')).toEqual({ state: { v: 1, xp: 20 } });
  });

  it('keeps accounts and scopes apart', async () => {
    const { service } = inMemory();
    await service.save('u1', 'map', { v: 1, owner: 'u1' });
    await service.save('u1', 'lesson', { schemaVersion: 3 });
    expect(await service.load('u2', 'map')).toEqual({ state: null });
    expect(await service.load('u1', 'roleplay')).toEqual({ state: null });
    expect(await service.load('u1', 'lesson')).toEqual({ state: { schemaVersion: 3 } });
  });

  it('refuses a document without the version marker of its scope', async () => {
    const { service, saved } = inMemory();
    await expect(service.save('u1', 'lesson', { v: 1 })).rejects.toEqual(
      new HttpError(400, UNKNOWN_FORMAT_MESSAGE),
    );
    expect(saved.size).toBe(0);
  });
});

describe('progress routes', () => {
  const schema = `progress_test_${String(process.pid)}`;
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

  const app = () =>
    createApp({
      config: offlineConfig,
      db: pool,
      logger: silentLogger,
      passwordCost: TEST_PASSWORD_COST,
    });
  const map = { v: 1, progress: { xp: 370, status: { l1: 'done' } }, name: 'Zsófi' };

  it('needs a session to read and to write', async () => {
    expect((await request(app()).get('/api/v1/progress/map')).status).toBe(401);
    const write = await request(app()).put('/api/v1/progress/map').send({ state: map });
    expect(write.status).toBe(401);
  });

  it('saves a document and returns it to the same account on another device', async () => {
    const { agent, account } = await signedIn(app());
    expect((await agent.get('/api/v1/progress/map')).body).toEqual({
      success: true,
      payload: { state: null },
    });
    const saved = await agent.put('/api/v1/progress/map').send({ state: map });
    expect(saved.status).toBe(200);
    expect(saved.body).toEqual({ success: true, payload: {} });

    const otherDevice = request.agent(app());
    await otherDevice
      .post('/api/v1/auth/login')
      .send({ email: account.email, password: account.password });
    expect((await otherDevice.get('/api/v1/progress/map')).body).toEqual({
      success: true,
      payload: { state: map },
    });
  });

  it('replaces the document on the next save and keeps the scopes apart', async () => {
    const { agent } = await signedIn(app());
    await agent.put('/api/v1/progress/map').send({ state: map });
    await agent.put('/api/v1/progress/map').send({ state: { v: 1, name: 'Zsófi' } });
    await agent.put('/api/v1/progress/roleplay').send({ state: { v: 1, done: {} } });
    expect((await agent.get('/api/v1/progress/map')).body).toEqual({
      success: true,
      payload: { state: { v: 1, name: 'Zsófi' } },
    });
    expect((await agent.get('/api/v1/progress/lesson')).body).toEqual({
      success: true,
      payload: { state: null },
    });
  });

  it('never shows one account the progress of another', async () => {
    const first = await signedIn(app());
    const second = await signedIn(app());
    await first.agent.put('/api/v1/progress/lesson').send({ state: { schemaVersion: 3, xp: 5 } });
    expect((await second.agent.get('/api/v1/progress/lesson')).body).toEqual({
      success: true,
      payload: { state: null },
    });
  });

  it('rejects an unknown scope, a body that is not a document and an unknown format', async () => {
    const { agent } = await signedIn(app());
    expect((await agent.get('/api/v1/progress/users')).status).toBe(400);
    expect((await agent.put('/api/v1/progress/map').send({ state: [1, 2] })).status).toBe(400);
    expect((await agent.put('/api/v1/progress/map').send({})).status).toBe(400);
    const unknown = await agent.put('/api/v1/progress/map').send({ state: { v: 7 } });
    expect(unknown.status).toBe(400);
    expect(unknown.body).toEqual({ success: false, message: UNKNOWN_FORMAT_MESSAGE });
  });
});
