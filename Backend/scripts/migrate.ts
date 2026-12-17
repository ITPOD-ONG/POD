import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ConfigError, readConfig } from '../src/config.ts';
import { createPool, type Pool } from '../src/db.ts';
import { describeError, logger as defaultLogger, type Logger } from '../src/utils/logger.ts';

// Forward-only migrations: sql/NNN_name.sql files, applied in order, each in its own transaction, and recorded in
// schema_migrations with a checksum. An applied file that changes or disappears stops the run: write a new migration.

export const MIGRATION_FILE = /^(\d{3})_[a-z0-9_]+\.sql$/;
export const DEFAULT_MIGRATIONS_DIR = fileURLToPath(new URL('../sql/', import.meta.url));
// Any constant works: it only has to be the same for every process that runs migrations.
const ADVISORY_LOCK_KEY = 7_303_101;

export type MigrationFile = Readonly<{
  version: string;
  name: string;
  sql: string;
  checksum: string;
}>;
export type MigrationResult = Readonly<{
  applied: readonly string[];
  alreadyApplied: readonly string[];
}>;

export class MigrationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MigrationError';
  }
}

/** Line endings are normalized so a Windows checkout and a Linux checkout give the same checksum. */
export function checksumOf(sql: string): string {
  return createHash('sha256').update(sql.replace(/\r\n/g, '\n')).digest('hex');
}

export async function readMigrations(directory: string): Promise<MigrationFile[]> {
  const names = (await readdir(directory)).filter((name) => name.endsWith('.sql')).sort();
  const migrations: MigrationFile[] = [];
  for (const name of names) {
    const match = MIGRATION_FILE.exec(name);
    if (!match) {
      if (/^\d/.test(name))
        throw new MigrationError(`${name}: expected the form NNN_lower_snake_name.sql`);
      continue; // seed and helper files are not migrations
    }
    const version = match[1] ?? '';
    if (migrations.some((migration) => migration.version === version)) {
      throw new MigrationError(`${name}: version ${version} is used twice`);
    }
    const sql = await readFile(path.join(directory, name), 'utf8');
    migrations.push({ version, name, sql, checksum: checksumOf(sql) });
  }
  return migrations;
}

export async function runMigrations(
  pool: Pool,
  directory: string = DEFAULT_MIGRATIONS_DIR,
  logger: Logger = defaultLogger,
): Promise<MigrationResult> {
  const migrations = await readMigrations(directory);
  const client = await pool.connect();
  try {
    await client.query('SELECT pg_advisory_lock($1)', [ADVISORY_LOCK_KEY]);
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version    TEXT        PRIMARY KEY CHECK (version ~ '^[0-9]{3}$'),
        name       TEXT        NOT NULL UNIQUE,
        checksum   TEXT        NOT NULL CHECK (checksum ~ '^[0-9a-f]{64}$'),
        applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`);
    const { rows } = await client.query<{ version: string; name: string; checksum: string }>(
      'SELECT version, name, checksum FROM schema_migrations ORDER BY version',
    );

    const byVersion = new Map(migrations.map((migration) => [migration.version, migration]));
    for (const row of rows) {
      const file = byVersion.get(row.version);
      if (!file)
        throw new MigrationError(`Applied migration ${row.name} is missing from ${directory}`);
      if (file.checksum !== row.checksum || file.name !== row.name) {
        throw new MigrationError(
          `Applied migration ${row.name} was changed. Never edit an applied migration; add a new one.`,
        );
      }
    }

    const appliedVersions = new Set(rows.map((row) => row.version));
    const latestApplied = rows.at(-1)?.version;
    const applied: string[] = [];
    for (const migration of migrations) {
      if (appliedVersions.has(migration.version)) continue;
      if (latestApplied && migration.version < latestApplied) {
        throw new MigrationError(
          `${migration.name} is older than the applied ${latestApplied}; renumber it after the latest`,
        );
      }
      try {
        await client.query('BEGIN');
        await client.query(migration.sql);
        await client.query(
          'INSERT INTO schema_migrations (version, name, checksum) VALUES ($1, $2, $3)',
          [migration.version, migration.name, migration.checksum],
        );
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK').catch(() => undefined);
        throw new MigrationError(
          `${migration.name} failed: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
      logger.info('migration.applied', { name: migration.name });
      applied.push(migration.name);
    }
    return { applied, alreadyApplied: rows.map((row) => row.name) };
  } finally {
    await client.query('SELECT pg_advisory_unlock($1)', [ADVISORY_LOCK_KEY]).catch(() => undefined);
    client.release();
  }
}

async function main(): Promise<void> {
  let config;
  try {
    config = readConfig();
  } catch (error) {
    if (error instanceof ConfigError) {
      defaultLogger.error('config.invalid', { detail: error.problems.join('; ') });
      process.exitCode = 1;
      return;
    }
    throw error;
  }
  const pool = createPool(config, defaultLogger, 1);
  try {
    const result = await runMigrations(pool);
    defaultLogger.info('migration.done', {
      applied: result.applied.length,
      alreadyApplied: result.alreadyApplied.length,
    });
  } catch (error) {
    defaultLogger.error('migration.failed', describeError(error));
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

if (import.meta.main) await main();
