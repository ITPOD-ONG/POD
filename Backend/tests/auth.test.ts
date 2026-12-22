import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runMigrations } from '../scripts/migrate.ts';
import { createApp } from '../src/app.ts';
import type { Pool } from '../src/db.ts';
import { AUTH_REQUIRED_MESSAGE } from '../src/middleware/requireAuth.ts';
import { CROSS_SITE_MESSAGE } from '../src/middleware/sameOrigin.ts';
import type { ActiveSession } from '../src/repositories/SessionRepository.ts';
import type { NewUser, UserRecord, UserWithPassword } from '../src/repositories/UserRepository.ts';
import {
  AuthService,
  EMAIL_TAKEN_MESSAGE,
  INVALID_CREDENTIALS_MESSAGE,
} from '../src/services/AuthService.ts';
import { PasswordService } from '../src/services/PasswordService.ts';
import { HttpError } from '../src/utils/httpError.ts';
import { silentLogger } from '../src/utils/logger.ts';
import { hashSessionToken, SESSION_COOKIE } from '../src/utils/sessionCookie.ts';
import {
  newAccount,
  offlineConfig,
  signedIn,
  TEST_PASSWORD,
  TEST_PASSWORD_COST,
  testPool,
} from './helpers.ts';

const DAY_MS = 24 * 60 * 60_000;

const publicUser = ({
  id,
  email,
  firstName,
  lastName,
  phone,
  locale,
}: UserWithPassword): UserRecord => ({ id, email, firstName, lastName, phone, locale });

/** The repositories, in memory, and a clock the test moves. */
function inMemory() {
  const users = new Map<string, UserWithPassword>();
  const sessions = new Map<string, { userId: string; expiresAt: Date }>();
  const clock = { now: new Date('2026-12-20T10:00:00Z') };
  const service = new AuthService(
    {
      insert: (user: NewUser) => {
        if (users.has(user.email))
          return Promise.reject(Object.assign(new Error('duplicate'), { code: '23505' }));
        const created = { ...user, id: `user-${String(users.size + 1)}` };
        users.set(user.email, created);
        return Promise.resolve(publicUser(created));
      },
      findByEmail: (email) => Promise.resolve(users.get(email) ?? null),
      delete: (id) => {
        for (const [email, user] of users) if (user.id === id) users.delete(email);
        for (const [hash, session] of sessions) if (session.userId === id) sessions.delete(hash);
        return Promise.resolve(true);
      },
    },
    {
      insert: (userId, tokenHash, expiresAt) => {
        sessions.set(tokenHash, { userId, expiresAt });
        return Promise.resolve();
      },
      findActive: (tokenHash): Promise<ActiveSession | null> => {
        const session = sessions.get(tokenHash);
        const user = [...users.values()].find(({ id }) => id === session?.userId);
        if (!session || !user || session.expiresAt <= clock.now) return Promise.resolve(null);
        return Promise.resolve({ user: publicUser(user), expiresAt: session.expiresAt });
      },
      extend: (tokenHash, expiresAt) => {
        const session = sessions.get(tokenHash);
        if (session) session.expiresAt = expiresAt;
        return Promise.resolve();
      },
      delete: (tokenHash) => {
        sessions.delete(tokenHash);
        return Promise.resolve();
      },
      deleteExpired: (userId) => {
        for (const [hash, session] of sessions)
          if (session.userId === userId && session.expiresAt <= clock.now) sessions.delete(hash);
        return Promise.resolve();
      },
    },
    new PasswordService(TEST_PASSWORD_COST),
    30,
    () => clock.now,
  );
  return { service, users, sessions, clock };
}

const input = { email: 'anna@pod.test', password: TEST_PASSWORD };
const registration = {
  ...input,
  firstName: 'Anna',
  lastName: 'Nagy',
  phone: null,
  locale: 'ro' as const,
};

describe('AuthService', () => {
  it('registers an account with a hashed password and signs it in for 30 days', async () => {
    const { service, users, sessions, clock } = inMemory();
    const grant = await service.register(registration);
    expect(grant.user).toEqual({
      id: 'user-1',
      firstName: 'Anna',
      lastName: 'Nagy',
      email: 'anna@pod.test',
      phone: null,
      locale: 'ro',
    });
    expect(users.get('anna@pod.test')?.passwordHash).toMatch(/^scrypt\$/);
    expect(grant.expiresAt.getTime() - clock.now.getTime()).toBe(30 * DAY_MS);
    // The database holds the token's hash, not the token.
    expect([...sessions.keys()]).toEqual([hashSessionToken(grant.token)]);
  });

  it('refuses a second account with the same email', async () => {
    const { service } = inMemory();
    await service.register(registration);
    await expect(service.register(registration)).rejects.toEqual(
      new HttpError(409, EMAIL_TAKEN_MESSAGE),
    );
  });

  it('signs in with the right password and gives each sign-in its own session', async () => {
    const { service, sessions } = inMemory();
    const first = await service.register(registration);
    const second = await service.login(input);
    expect(second.user).toEqual(first.user);
    expect(second.user).not.toHaveProperty('passwordHash');
    expect(second.token).not.toBe(first.token);
    expect(sessions.size).toBe(2);
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const { service } = inMemory();
    await service.register(registration);
    const denied = new HttpError(401, INVALID_CREDENTIALS_MESSAGE);
    await expect(service.login({ ...input, password: 'wrong password' })).rejects.toEqual(denied);
    await expect(service.login({ ...input, email: 'nobody@pod.test' })).rejects.toEqual(denied);
  });

  it('knows a session by its token until it expires', async () => {
    const { service, clock } = inMemory();
    const { token, user } = await service.register(registration);
    expect(await service.authenticate(token)).toEqual({ user, renewedUntil: null });
    expect(await service.authenticate('a'.repeat(43))).toBeNull();
    clock.now = new Date(clock.now.getTime() + 30 * DAY_MS);
    expect(await service.authenticate(token)).toBeNull();
  });

  it('renews a session that is used after its first day', async () => {
    const { service, clock } = inMemory();
    const { token } = await service.register(registration);
    clock.now = new Date(clock.now.getTime() + 2 * DAY_MS);
    const renewed = await service.authenticate(token);
    expect(renewed?.renewedUntil?.getTime()).toBe(clock.now.getTime() + 30 * DAY_MS);
    // 29 days later the first expiry has passed; the renewed session still stands.
    clock.now = new Date(clock.now.getTime() + 29 * DAY_MS);
    expect(await service.authenticate(token)).not.toBeNull();
  });

  it('removes expired sessions at the next sign-in', async () => {
    const { service, sessions, clock } = inMemory();
    await service.register(registration);
    clock.now = new Date(clock.now.getTime() + 31 * DAY_MS);
    await service.login(input);
    expect(sessions.size).toBe(1);
  });

  it('ends a session at sign-out and every session when the account is deleted', async () => {
    const { service, users } = inMemory();
    const first = await service.register(registration);
    const second = await service.login(input);
    await service.logout(first.token);
    expect(await service.authenticate(first.token)).toBeNull();
    expect(await service.authenticate(second.token)).not.toBeNull();
    await service.deleteAccount(first.user.id);
    expect(await service.authenticate(second.token)).toBeNull();
    expect(users.size).toBe(0);
  });
});

// Against the pod_test database, in a schema of its own.
describe('authentication routes', () => {
  const schema = `auth_test_${String(process.pid)}`;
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

  const app = (authLimit?: { windowMs: number; limit: number }) =>
    createApp({
      config: offlineConfig,
      db: pool,
      logger: silentLogger,
      passwordCost: TEST_PASSWORD_COST,
      ...(authLimit ? { authLimit } : {}),
    });
  const cookieOf = (response: request.Response): string =>
    (response.headers['set-cookie'] as unknown as string[] | undefined)?.[0] ?? '';
  const SET = new RegExp(`^${SESSION_COOKIE}=[\\w-]{43}; `);
  const CLEARED = new RegExp(`^${SESSION_COOKIE}=;`);

  it('registers an account, signs it in with a protected cookie and never returns the password', async () => {
    const account = newAccount({
      email: '  Uj.Tanulo@POD.test ',
      phone: '0740 123 456',
      locale: 'ro',
    });
    const response = await request(app()).post('/api/v1/auth/register').send(account);
    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      success: true,
      payload: {
        user: {
          id: expect.stringMatching(/^[0-9a-f-]{36}$/) as string,
          firstName: 'Elek',
          lastName: 'Teszt',
          email: 'uj.tanulo@pod.test',
          phone: '+40740123456',
          locale: 'ro',
        },
      },
    });
    expect(JSON.stringify(response.body)).not.toContain('scrypt');
    const cookie = cookieOf(response);
    expect(cookie).toMatch(SET);
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Strict');
    expect(cookie).toContain('Path=/api');
    expect(cookie).toContain('Expires=');
    // Not Secure outside production, so it works on http://localhost.
    expect(cookie).not.toContain('Secure');

    const stored = await pool.query<{ password_hash: string; token_hash: string }>(
      `SELECT u.password_hash, s.token_hash FROM users u JOIN user_sessions s ON s.user_id = u.id
       WHERE u.email = 'uj.tanulo@pod.test'`,
    );
    expect(stored.rows[0]?.password_hash).toMatch(/^scrypt\$/);
    const token = /=([\w-]{43});/.exec(cookie)?.[1] ?? '';
    expect(stored.rows[0]?.token_hash).toBe(hashSessionToken(token));
  });

  it('marks the cookie Secure in production', async () => {
    const production = createApp({
      config: { ...offlineConfig, env: 'production' },
      db: pool,
      logger: silentLogger,
      passwordCost: TEST_PASSWORD_COST,
    });
    const response = await request(production).post('/api/v1/auth/register').send(newAccount());
    expect(cookieOf(response)).toContain('Secure');
  });

  it('rejects an invalid registration with one error per field', async () => {
    const response = await request(app())
      .post('/api/v1/auth/register')
      .send({ firstName: ' ', email: 'nope', password: 'long but plain', phone: '12' });
    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ success: false, message: 'Validation failed' });
    expect(
      (response.body as { errors: { path: string }[] }).errors.map(({ path }) => path),
    ).toEqual(['body.firstName', 'body.lastName', 'body.email', 'body.password', 'body.phone']);
    expect(cookieOf(response)).toBe('');
  });

  it('answers 409 when the email already has an account, whatever its capitals', async () => {
    const { account } = await signedIn(app());
    const response = await request(app())
      .post('/api/v1/auth/register')
      .send({ ...account, email: account.email.toUpperCase() });
    expect(response.status).toBe(409);
    expect(response.body).toEqual({ success: false, message: EMAIL_TAKEN_MESSAGE });
  });

  it('signs in, shows the account, signs out and then knows it no more', async () => {
    const { account, user } = await signedIn(app());
    const agent = request.agent(app());
    const login = await agent
      .post('/api/v1/auth/login')
      .send({ email: account.email, password: account.password });
    expect(login.status).toBe(200);
    expect(login.body).toEqual({ success: true, payload: { user } });

    const me = await agent.get('/api/v1/auth/me');
    expect(me.status).toBe(200);
    expect(me.body).toEqual({ success: true, payload: { user } });

    const logout = await agent.post('/api/v1/auth/logout');
    expect(logout.status).toBe(200);
    expect(cookieOf(logout)).toMatch(CLEARED);
    expect((await agent.get('/api/v1/auth/me')).status).toBe(401);
    // Signing out twice is not an error.
    expect((await agent.post('/api/v1/auth/logout')).status).toBe(200);
  });

  it('answers 401 with one message for a wrong password and an unknown email', async () => {
    const { account } = await signedIn(app());
    const wrong = await request(app())
      .post('/api/v1/auth/login')
      .send({ email: account.email, password: 'not the password' });
    const unknown = await request(app())
      .post('/api/v1/auth/login')
      .send({ email: 'nobody@pod.test', password: account.password });
    for (const response of [wrong, unknown]) {
      expect(response.status).toBe(401);
      expect(response.body).toEqual({ success: false, message: INVALID_CREDENTIALS_MESSAGE });
      expect(cookieOf(response)).toBe('');
    }
  });

  it('answers 401 without a session, with a made-up one and with an expired one', async () => {
    const none = await request(app()).get('/api/v1/auth/me');
    expect(none.status).toBe(401);
    expect(none.body).toEqual({ success: false, message: AUTH_REQUIRED_MESSAGE });

    const forged = await request(app())
      .get('/api/v1/auth/me')
      .set('Cookie', `${SESSION_COOKIE}=${'A'.repeat(43)}`);
    expect(forged.status).toBe(401);
    // A cookie that names no session is cleared.
    expect(cookieOf(forged)).toMatch(CLEARED);

    const { agent, user } = await signedIn(app());
    await pool.query(
      "UPDATE user_sessions SET expires_at = now() - interval '1 minute' WHERE user_id = $1",
      [user.id],
    );
    expect((await agent.get('/api/v1/auth/me')).status).toBe(401);
  });

  it('renews an older session and sends the cookie again', async () => {
    const { agent, user } = await signedIn(app());
    await pool.query(
      "UPDATE user_sessions SET expires_at = now() + interval '10 days' WHERE user_id = $1",
      [user.id],
    );
    const response = await agent.get('/api/v1/auth/me');
    expect(response.status).toBe(200);
    expect(cookieOf(response)).toMatch(SET);
    const { rows } = await pool.query<{ days: number }>(
      `SELECT round(extract(epoch FROM expires_at - now()) / 86400)::int AS days
       FROM user_sessions WHERE user_id = $1`,
      [user.id],
    );
    expect(rows[0]?.days).toBe(30);
  });

  it('deletes the account with its sessions and its progress, and only that account', async () => {
    const { agent, user, account } = await signedIn(app());
    const other = await signedIn(app());
    await agent.put('/api/v1/progress/map').send({ state: { v: 1 } });
    await other.agent.put('/api/v1/progress/map').send({ state: { v: 1 } });

    expect((await request(app()).delete('/api/v1/auth/account')).status).toBe(401);
    const response = await agent.delete('/api/v1/auth/account');
    expect(response.status).toBe(200);
    expect(cookieOf(response)).toMatch(CLEARED);

    const left = await pool.query<{ users: number; sessions: number; progress: number }>(
      `SELECT (SELECT count(*)::int FROM users WHERE id = $1) AS users,
              (SELECT count(*)::int FROM user_sessions WHERE user_id = $1) AS sessions,
              (SELECT count(*)::int FROM user_progress WHERE user_id = $1) AS progress`,
      [user.id],
    );
    expect(left.rows[0]).toEqual({ users: 0, sessions: 0, progress: 0 });
    expect((await agent.get('/api/v1/auth/me')).status).toBe(401);
    const again = await request(app())
      .post('/api/v1/auth/login')
      .send({ email: account.email, password: account.password });
    expect(again.status).toBe(401);
    expect((await other.agent.get('/api/v1/progress/map')).body).toEqual({
      success: true,
      payload: { state: { v: 1 }, revision: 1 },
    });
  });

  it('limits registration and sign-in attempts together', async () => {
    const limited = app({ windowMs: 60_000, limit: 2 });
    const attempt = () =>
      request(limited).post('/api/v1/auth/login').send({ email: 'x@pod.test', password: 'x' });
    expect((await attempt()).status).toBe(401);
    expect((await attempt()).status).toBe(401);
    expect((await attempt()).status).toBe(429);
    expect((await request(limited).post('/api/v1/auth/register').send(newAccount())).status).toBe(
      429,
    );
    // Other routes keep the general budget.
    expect((await request(limited).get('/api/v1/health')).status).toBe(200);
  });

  it('refuses changes that another site started, and accepts the app and configured origins', async () => {
    const login = (origin: string) =>
      request(app())
        .post('/api/v1/auth/login')
        .set('Host', 'pod.test')
        .set('Origin', origin)
        .send({ email: 'x@pod.test', password: 'x' });
    const cross = await login('https://evil.example');
    expect(cross.status).toBe(403);
    expect(cross.body).toEqual({ success: false, message: CROSS_SITE_MESSAGE });
    expect((await login('null')).status).toBe(403);
    // The app's own origin (the dev server and the production host serve the API under their own host).
    expect((await login('http://pod.test')).status).toBe(401);
    // An origin from CORS_ORIGINS.
    expect((await login('http://localhost:4200')).status).toBe(401);
    // Reading is never blocked by the origin.
    const read = await request(app()).get('/api/v1/health').set('Origin', 'https://evil.example');
    expect(read.status).toBe(200);
  });
});
