import pg from 'pg';
import type { AppConfig } from './config.ts';
import { describeError, type Logger } from './utils/logger.ts';

export type Pool = pg.Pool;
export type PoolClient = pg.PoolClient;
/** A pool or a transaction client: repositories accept either. */
export type Queryable = Pick<pg.Pool, 'query'> | Pick<pg.PoolClient, 'query'>;

export function createPool(
  config: Pick<AppConfig, 'databaseUrl'>,
  logger: Logger,
  max = 10,
): pg.Pool {
  const pool = new pg.Pool({
    connectionString: config.databaseUrl,
    max,
    connectionTimeoutMillis: 5_000,
    idleTimeoutMillis: 30_000,
  });
  // An idle client can lose its connection (database restart); without a listener this would crash the process.
  pool.on('error', (error) => {
    logger.error('db.idle_client_error', describeError(error));
  });
  return pool;
}

/**
 * Runs `work` inside one transaction on a dedicated client. Commits when it resolves, rolls back when it rejects,
 * and always releases the client. Services own transaction boundaries; repositories receive the client.
 */
export async function withTransaction<T>(
  pool: pg.Pool,
  work: (client: pg.PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}
