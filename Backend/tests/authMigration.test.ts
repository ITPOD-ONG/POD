import { cp, mkdtemp, readdir, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readContentSources } from '../scripts/import-content.ts';
import { DEFAULT_MIGRATIONS_DIR, runMigrations } from '../scripts/migrate.ts';
import type { Pool } from '../src/db.ts';
import { ContentRepository } from '../src/repositories/ContentRepository.ts';
import { MapLessonRepository } from '../src/repositories/MapLessonRepository.ts';
import { ContentImportService } from '../src/services/ContentImportService.ts';
import { MapLessonImportService } from '../src/services/MapLessonService.ts';
import { silentLogger } from '../src/utils/logger.ts';
import { testPool } from './helpers.ts';

const ACCOUNTS = '005_users_and_sessions.sql';
const NAMES = '006_user_names_and_english.sql';
const REVISIONS = '007_user_progress_revision.sql';

// The account migrations (005: accounts, sessions, saved progress; 006: separate names, English), each test in its
// own schema of pod_test.
describe('account migrations', () => {
  const schema = `auth_migration_test_${String(process.pid)}`;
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

  /** Applies the migrations before `first`, as the database was before it. */
  async function migrateBefore(first: string): Promise<void> {
    const earlier = await mkdtemp(path.join(os.tmpdir(), 'pod-earlier-migrations-'));
    try {
      for (const file of await readdir(DEFAULT_MIGRATIONS_DIR))
        if (file < first)
          await cp(path.join(DEFAULT_MIGRATIONS_DIR, file), path.join(earlier, file));
      await runMigrations(pool, earlier, silentLogger);
    } finally {
      await rm(earlier, { recursive: true, force: true });
    }
  }

  const tables = async () =>
    (
      await pool.query<{ table_name: string }>(
        `SELECT table_name FROM information_schema.tables
         WHERE table_schema = $1 AND table_name LIKE 'user%' ORDER BY table_name`,
        [schema],
      )
    ).rows.map(({ table_name }) => table_name);
  const insertUser = (email: string, phone: string | null = null, locale?: string) =>
    pool.query<{ id: string; locale: string }>(
      `INSERT INTO users (email, password_hash, first_name, last_name, phone, locale)
       VALUES ($1, 'scrypt$x', 'Elek', 'Teszt', $2, COALESCE($3, 'en'))
       RETURNING id, locale`,
      [email, phone, locale ?? null],
    );

  it('apply to an empty database', async () => {
    const result = await runMigrations(pool, undefined, silentLogger);
    expect(result.applied).toContain(ACCOUNTS);
    expect(result.applied).toContain(NAMES);
    expect(result.applied).toContain(REVISIONS);
    expect(await tables()).toEqual(['user_progress', 'user_sessions', 'users']);
  });

  it('apply to a database that already holds content, and leave the content as it was', async () => {
    await migrateBefore(ACCOUNTS);
    const { sources, worldStructure, mapLessons } = await readContentSources();
    await new ContentImportService(pool, new ContentRepository(pool)).import(
      sources,
      worldStructure,
    );
    await new MapLessonImportService(pool, new MapLessonRepository(pool)).import(mapLessons);
    const content = async () =>
      (
        await pool.query<Record<string, number>>(
          `SELECT (SELECT count(*)::int FROM lessons) AS lessons,
                  (SELECT count(*)::int FROM map_lessons) AS map_lessons,
                  (SELECT count(*)::int FROM map_lesson_words) AS map_words`,
        )
      ).rows[0];
    const counted = await content();
    expect(counted?.['map_lessons']).toBe(9);
    expect(await tables()).toEqual([]);

    const result = await runMigrations(pool, undefined, silentLogger);
    expect(result.applied).toEqual([ACCOUNTS, NAMES, REVISIONS]);
    expect(await tables()).toEqual(['user_progress', 'user_sessions', 'users']);
    expect(await content()).toEqual(counted);
  });

  it('006 splits the name of existing accounts and keeps everything else about them', async () => {
    // The database as it was with accounts that had one name.
    await migrateBefore(NAMES);
    const before = (name: string, email: string, locale: string) =>
      pool.query(
        `INSERT INTO users (email, password_hash, name, phone, locale)
         VALUES ($1, 'scrypt$kept', $2, '+40740123456', $3)`,
        [email, name, locale],
      );
    await before('Ágnes Mária Kovács', 'three@pod.test', 'ro');
    await before('Anna   Nagy', 'two@pod.test', 'hu');
    await before('Bence', 'one@pod.test', 'hu');

    const result = await runMigrations(pool, undefined, silentLogger);
    expect(result.applied).toEqual([NAMES, REVISIONS]);
    const { rows } = await pool.query(
      `SELECT email, first_name, last_name, locale, phone, password_hash FROM users ORDER BY email`,
    );
    expect(rows).toEqual(
      [
        // A name of one word is used for both, so neither column is blank.
        { email: 'one@pod.test', first_name: 'Bence', last_name: 'Bence', locale: 'hu' },
        { email: 'three@pod.test', first_name: 'Ágnes Mária', last_name: 'Kovács', locale: 'ro' },
        { email: 'two@pod.test', first_name: 'Anna', last_name: 'Nagy', locale: 'hu' },
      ].map((row) => ({ ...row, phone: '+40740123456', password_hash: 'scrypt$kept' })),
    );
    const columns = await pool.query<{ column_name: string }>(
      `SELECT column_name FROM information_schema.columns
       WHERE table_schema = $1 AND table_name = 'users' AND column_name LIKE '%name%'
       ORDER BY column_name`,
      [schema],
    );
    expect(columns.rows.map(({ column_name }) => column_name)).toEqual(['first_name', 'last_name']);
  });

  it('007 puts the progress saved before it at revision 1 and keeps the documents', async () => {
    await migrateBefore(REVISIONS);
    const { rows: users } = await insertUser('saved@pod.test');
    const id = users[0]?.id;
    await pool.query(
      `INSERT INTO user_progress (user_id, scope, state) VALUES ($1, 'map', '{"v":1,"xp":340}')`,
      [id],
    );

    const result = await runMigrations(pool, undefined, silentLogger);
    expect(result.applied).toEqual([REVISIONS]);
    const { rows } = await pool.query('SELECT scope, state, revision FROM user_progress');
    expect(rows).toEqual([{ scope: 'map', state: { v: 1, xp: 340 }, revision: 1 }]);
    await expect(
      pool.query(`UPDATE user_progress SET revision = 0 WHERE user_id = $1`, [id]),
    ).rejects.toMatchObject({ code: '23514' });
  });

  it('keeps one account per email, lowercase, with a valid optional phone number', async () => {
    await runMigrations(pool, undefined, silentLogger);
    await insertUser('anna@pod.test', '+40740123456');
    await expect(insertUser('anna@pod.test')).rejects.toMatchObject({ code: '23505' });
    await expect(insertUser('Anna2@pod.test')).rejects.toMatchObject({ code: '23514' });
    await expect(insertUser('bela@pod.test', '0740123456')).rejects.toMatchObject({
      code: '23514',
    });
    await expect(
      pool.query(
        `INSERT INTO users (email, password_hash, first_name, last_name)
         VALUES ('c@pod.test', 'plain text', 'C', 'D')`,
      ),
    ).rejects.toMatchObject({ code: '23514' });
  });

  it('needs both names, and accepts English, Hungarian and Romanian accounts', async () => {
    await runMigrations(pool, undefined, silentLogger);
    const named = (first: string | null, last: string | null) =>
      pool.query(
        `INSERT INTO users (email, password_hash, first_name, last_name)
         VALUES ('names@pod.test', 'scrypt$x', $1, $2) RETURNING locale`,
        [first, last],
      );
    await expect(named(null, 'Teszt')).rejects.toMatchObject({ code: '23502' });
    await expect(named('Elek', '  ')).rejects.toMatchObject({ code: '23514' });
    await expect(named('x'.repeat(61), 'Teszt')).rejects.toMatchObject({ code: '23514' });
    // English unless the account says otherwise.
    expect((await named('Elek', 'Teszt')).rows[0]).toEqual({ locale: 'en' });
    expect((await insertUser('hu@pod.test', null, 'hu')).rows[0]?.locale).toBe('hu');
    expect((await insertUser('ro@pod.test', null, 'ro')).rows[0]?.locale).toBe('ro');
    await expect(insertUser('de@pod.test', null, 'de')).rejects.toMatchObject({ code: '23514' });
  });

  it('accepts only known scopes and JSON objects as progress, one document per scope', async () => {
    await runMigrations(pool, undefined, silentLogger);
    const id = (await insertUser('dora@pod.test')).rows[0]?.id;
    const save = (scope: string, state: string) =>
      pool.query('INSERT INTO user_progress (user_id, scope, state) VALUES ($1, $2, $3::jsonb)', [
        id,
        scope,
        state,
      ]);
    await save('map', '{"v":1}');
    await expect(save('map', '{"v":1}')).rejects.toMatchObject({ code: '23505' });
    await expect(save('admin', '{}')).rejects.toMatchObject({ code: '23514' });
    await expect(save('lesson', '[1]')).rejects.toMatchObject({ code: '23514' });
  });

  it('removes the sessions and the progress of a deleted account', async () => {
    await runMigrations(pool, undefined, silentLogger);
    const id = (await insertUser('emma@pod.test')).rows[0]?.id;
    await pool.query(
      "INSERT INTO user_sessions (user_id, token_hash, expires_at) VALUES ($1, $2, now() + interval '1 day')",
      [id, 'a'.repeat(64)],
    );
    await pool.query(
      `INSERT INTO user_progress (user_id, scope, state) VALUES ($1, 'map', '{"v":1}')`,
      [id],
    );
    await pool.query('DELETE FROM users WHERE id = $1', [id]);
    const left = await pool.query(
      `SELECT (SELECT count(*)::int FROM user_sessions) AS sessions,
              (SELECT count(*)::int FROM user_progress) AS progress`,
    );
    expect(left.rows[0]).toEqual({ sessions: 0, progress: 0 });
  });
});
