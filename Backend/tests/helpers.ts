import { randomUUID } from 'node:crypto';
import type { Express } from 'express';
import request from 'supertest';
import { parseConfig, readConfig, type AppConfig } from '../src/config.ts';
import { createPool, type Pool, type Queryable } from '../src/db.ts';
import { silentLogger } from '../src/utils/logger.ts';

/** A valid configuration that needs no environment (no database is contacted). */
export const offlineConfig: AppConfig = parseConfig({
  NODE_ENV: 'test',
  DATABASE_URL: 'postgres://pod:a-long-test-password@127.0.0.1:1/unused',
  CORS_ORIGINS: 'http://localhost:4200',
});

/** The pod_test database from .env.test. */
export function testPool(options?: { searchPath?: string }): Pool {
  const config = readConfig();
  if (config.env !== 'test' || !new URL(config.databaseUrl).pathname.endsWith('_test')) {
    throw new Error('Integration tests need NODE_ENV=test and a *_test database (.env.test)');
  }
  const url = new URL(config.databaseUrl);
  if (options?.searchPath) url.searchParams.set('options', `-c search_path=${options.searchPath}`);
  return createPool({ databaseUrl: url.toString() }, silentLogger, 2);
}

/** A small scrypt cost, so tests that hash passwords stay fast. */
export const TEST_PASSWORD_COST = 10;
/** Passes the rules of a new password: 8 characters or more, an uppercase letter, a special character. */
export const TEST_PASSWORD = 'Correct horse battery!';

/** A synthetic account that no other test uses. */
export function newAccount(overrides: Record<string, unknown> = {}) {
  return {
    firstName: 'Elek',
    lastName: 'Teszt',
    email: `learner-${randomUUID()}@pod.test`,
    password: TEST_PASSWORD,
    ...overrides,
  };
}

/** Registers a synthetic account and returns an agent that carries its session cookie. */
export async function signedIn(app: Express, overrides: Record<string, unknown> = {}) {
  const account = newAccount(overrides);
  const agent = request.agent(app);
  const response = await agent.post('/api/v1/auth/register').send(account);
  if (response.status !== 201)
    throw new Error(`Registration failed with ${String(response.status)}`);
  return { agent, account, user: response.body.payload.user as { id: string; email: string } };
}

export function fakeDb(query: Queryable['query']): Queryable {
  return { query };
}
