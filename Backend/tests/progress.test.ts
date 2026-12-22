import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runMigrations } from '../scripts/migrate.ts';
import { createApp } from '../src/app.ts';
import type { Pool } from '../src/db.ts';
import {
  ProgressService,
  STALE_PROGRESS_MESSAGE,
  UNKNOWN_FORMAT_MESSAGE,
} from '../src/services/ProgressService.ts';
import type { SavedProgress } from '../src/types/progress.ts';
import { HttpError } from '../src/utils/httpError.ts';
import { silentLogger } from '../src/utils/logger.ts';
import { offlineConfig, signedIn, TEST_PASSWORD_COST, testPool } from './helpers.ts';

describe('ProgressService', () => {
  function inMemory() {
    const saved = new Map<string, SavedProgress>();
    const service = new ProgressService({
      find: (userId, scope) => Promise.resolve(saved.get(`${userId}/${scope}`) ?? null),
      save: (userId, scope, state, baseRevision) => {
        const key = `${userId}/${scope}`;
        const current = saved.get(key)?.revision ?? 0;
        if (typeof baseRevision === 'number' && baseRevision !== current)
          return Promise.resolve(null);
        saved.set(key, { state, revision: current + 1 });
        return Promise.resolve(current + 1);
      },
    });
    return { service, saved };
  }

  it('returns null at revision 0 until something is saved, then the last save and its revision', async () => {
    const { service } = inMemory();
    expect(await service.load('u1', 'map')).toEqual({ state: null, revision: 0 });
    expect(await service.save('u1', 'map', { v: 1, xp: 10 })).toEqual({ revision: 1 });
    expect(await service.save('u1', 'map', { v: 1, xp: 20 })).toEqual({ revision: 2 });
    expect(await service.load('u1', 'map')).toEqual({ state: { v: 1, xp: 20 }, revision: 2 });
  });

  it('keeps accounts and scopes apart', async () => {
    const { service } = inMemory();
    await service.save('u1', 'map', { v: 1, owner: 'u1' });
    await service.save('u1', 'lesson', { schemaVersion: 3 });
    expect(await service.load('u2', 'map')).toEqual({ state: null, revision: 0 });
    expect(await service.load('u1', 'roleplay')).toEqual({ state: null, revision: 0 });
    expect(await service.load('u1', 'lesson')).toEqual({
      state: { schemaVersion: 3 },
      revision: 1,
    });
  });

  it('refuses a document without the version marker of its scope', async () => {
    const { service, saved } = inMemory();
    await expect(service.save('u1', 'lesson', { v: 1 })).rejects.toEqual(
      new HttpError(400, UNKNOWN_FORMAT_MESSAGE),
    );
    expect(saved.size).toBe(0);
  });

  it('refuses a save based on an older revision and keeps what the account has', async () => {
    const { service } = inMemory();
    await service.save('u1', 'map', { v: 1, xp: 10 }, 0);
    await service.save('u1', 'map', { v: 1, xp: 20 }, 1);
    await expect(service.save('u1', 'map', { v: 1, xp: 5 }, 1)).rejects.toEqual(
      new HttpError(409, STALE_PROGRESS_MESSAGE),
    );
    await expect(service.save('u1', 'map', { v: 1, xp: 5 }, 0)).rejects.toEqual(
      new HttpError(409, STALE_PROGRESS_MESSAGE),
    );
    expect(await service.load('u1', 'map')).toEqual({ state: { v: 1, xp: 20 }, revision: 2 });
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
      payload: { state: null, revision: 0 },
    });
    const saved = await agent.put('/api/v1/progress/map').send({ state: map });
    expect(saved.status).toBe(200);
    expect(saved.body).toEqual({ success: true, payload: { revision: 1 } });

    const otherDevice = request.agent(app());
    await otherDevice
      .post('/api/v1/auth/login')
      .send({ email: account.email, password: account.password });
    expect((await otherDevice.get('/api/v1/progress/map')).body).toEqual({
      success: true,
      payload: { state: map, revision: 1 },
    });
  });

  it('replaces the document on the next save and keeps the scopes apart', async () => {
    const { agent } = await signedIn(app());
    await agent.put('/api/v1/progress/map').send({ state: map });
    await agent.put('/api/v1/progress/map').send({ state: { v: 1, name: 'Zsófi' } });
    await agent.put('/api/v1/progress/roleplay').send({ state: { v: 1, done: {} } });
    expect((await agent.get('/api/v1/progress/map')).body).toEqual({
      success: true,
      payload: { state: { v: 1, name: 'Zsófi' }, revision: 2 },
    });
    expect((await agent.get('/api/v1/progress/lesson')).body).toEqual({
      success: true,
      payload: { state: null, revision: 0 },
    });
  });

  it('refuses the save of a device whose copy is older than what another device saved', async () => {
    const { agent: phone, account } = await signedIn(app());
    const laptop = request.agent(app());
    await laptop
      .post('/api/v1/auth/login')
      .send({ email: account.email, password: account.password });
    const url = '/api/v1/progress/map';

    // Both devices read the account while it had saved nothing.
    expect((await phone.get(url)).body.payload).toEqual({ state: null, revision: 0 });
    expect((await laptop.get(url)).body.payload).toEqual({ state: null, revision: 0 });
    const first = await laptop.put(url).send({ state: { v: 1, xp: 30 }, baseRevision: 0 });
    expect(first.body).toEqual({ success: true, payload: { revision: 1 } });
    const second = await laptop.put(url).send({ state: { v: 1, xp: 60 }, baseRevision: 1 });
    expect(second.body).toEqual({ success: true, payload: { revision: 2 } });

    // The phone still holds the empty account: it may not replace the laptop's two lessons.
    const stale = await phone.put(url).send({ state: { v: 1, xp: 10 }, baseRevision: 0 });
    expect(stale.status).toBe(409);
    expect(stale.body).toEqual({ success: false, message: STALE_PROGRESS_MESSAGE });
    expect((await phone.get(url)).body.payload).toEqual({ state: { v: 1, xp: 60 }, revision: 2 });

    // Having read it again, the phone saves on top of it.
    const caughtUp = await phone.put(url).send({ state: { v: 1, xp: 90 }, baseRevision: 2 });
    expect(caughtUp.body).toEqual({ success: true, payload: { revision: 3 } });
  });

  it('lets only one of two saves made at the same moment from the same revision through', async () => {
    const { agent } = await signedIn(app());
    const url = '/api/v1/progress/roleplay';
    await agent.put(url).send({ state: { v: 1, done: {} }, baseRevision: 0 });
    const answers = await Promise.all(
      ['a', 'b', 'c', 'd'].map((id) =>
        agent.put(url).send({ state: { v: 1, done: { [id]: { n: 1, at: '' } } }, baseRevision: 1 }),
      ),
    );
    expect(answers.map(({ status }) => status).sort()).toEqual([200, 409, 409, 409]);
    expect((await agent.get(url)).body.payload.revision).toBe(2);
  });

  it('never shows one account the progress of another', async () => {
    const first = await signedIn(app());
    const second = await signedIn(app());
    await first.agent.put('/api/v1/progress/lesson').send({ state: { schemaVersion: 3, xp: 5 } });
    expect((await second.agent.get('/api/v1/progress/lesson')).body).toEqual({
      success: true,
      payload: { state: null, revision: 0 },
    });
  });

  it('rejects an unknown scope, a body that is not a document and an unknown format', async () => {
    const { agent } = await signedIn(app());
    expect((await agent.get('/api/v1/progress/users')).status).toBe(400);
    expect((await agent.put('/api/v1/progress/map').send({ state: [1, 2] })).status).toBe(400);
    expect((await agent.put('/api/v1/progress/map').send({})).status).toBe(400);
    for (const baseRevision of [-1, 1.5, '1'])
      expect(
        (await agent.put('/api/v1/progress/map').send({ state: map, baseRevision })).status,
      ).toBe(400);
    const unknown = await agent.put('/api/v1/progress/map').send({ state: { v: 7 } });
    expect(unknown.status).toBe(400);
    expect(unknown.body).toEqual({ success: false, message: UNKNOWN_FORMAT_MESSAGE });
  });
});
