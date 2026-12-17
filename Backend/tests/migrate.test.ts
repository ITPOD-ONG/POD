import { cp, mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { checksumOf, MigrationError, readMigrations, runMigrations } from '../scripts/migrate.ts';
import type { Pool } from '../src/db.ts';
import { silentLogger } from '../src/utils/logger.ts';
import { testPool } from './helpers.ts';

const fixtures = fileURLToPath(new URL('./fixtures/migrations/', import.meta.url));
const valid = path.join(fixtures, 'valid');
const broken = path.join(fixtures, 'broken');

describe('readMigrations', () => {
  it('orders numbered files and ignores seed files', async () => {
    const files = await readMigrations(valid);
    expect(files.map(({ name }) => name)).toEqual([
      '001_create_widgets.sql',
      '002_add_widget_size.sql',
    ]);
  });

  it('gives the same checksum for CRLF and LF line endings', () => {
    expect(checksumOf('a\r\nb\r\n')).toBe(checksumOf('a\nb\n'));
  });
});

// Each test runs in its own schema of pod_test, so schema_migrations starts empty.
describe('runMigrations', () => {
  const schema = `migrate_test_${process.pid}`;
  let admin: Pool;
  let pool: Pool;

  beforeEach(async () => {
    admin = testPool();
    await admin.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    await admin.query(`CREATE SCHEMA ${schema}`);
    pool = testPool({ searchPath: schema });
  });

  afterEach(async () => {
    await pool.end();
    await admin.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    await admin.end();
  });

  it('applies pending migrations once and records them', async () => {
    const first = await runMigrations(pool, valid, silentLogger);
    expect(first.applied).toEqual(['001_create_widgets.sql', '002_add_widget_size.sql']);
    const second = await runMigrations(pool, valid, silentLogger);
    expect(second).toEqual({ applied: [], alreadyApplied: first.applied });
    const { rows } = await pool.query<{ version: string }>(
      'SELECT version FROM schema_migrations ORDER BY version',
    );
    expect(rows.map(({ version }) => version)).toEqual(['001', '002']);
    await pool.query("INSERT INTO widgets (name, size) VALUES ('a', 2)");
  });

  it('rolls back a failing migration and keeps the earlier ones', async () => {
    await expect(runMigrations(pool, broken, silentLogger)).rejects.toThrow(
      /002_fails\.sql failed/,
    );
    const tables = await pool.query<{ table_name: string }>(
      'SELECT table_name FROM information_schema.tables WHERE table_schema = $1 ORDER BY table_name',
      [schema],
    );
    expect(tables.rows.map(({ table_name }) => table_name)).toEqual([
      'schema_migrations',
      'widgets',
    ]);
  });

  it('refuses to run when an applied migration was edited', async () => {
    const directory = await mkdtemp(path.join(os.tmpdir(), 'pod-migrations-'));
    try {
      await cp(valid, directory, { recursive: true });
      await runMigrations(pool, directory, silentLogger);
      await writeFile(
        path.join(directory, '001_create_widgets.sql'),
        'CREATE TABLE widgets (id INT);\n',
      );
      await expect(runMigrations(pool, directory, silentLogger)).rejects.toThrow(MigrationError);
      await expect(runMigrations(pool, directory, silentLogger)).rejects.toThrow(/was changed/);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
});
