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

export function fakeDb(query: Queryable['query']): Queryable {
  return { query };
}
