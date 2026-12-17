import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { readContentSources } from '../scripts/import-content.ts';
import { runMigrations } from '../scripts/migrate.ts';
import type { Pool } from '../src/db.ts';
import { ContentRepository } from '../src/repositories/ContentRepository.ts';
import { ContentImportService } from '../src/services/ContentImportService.ts';
import { silentLogger } from '../src/utils/logger.ts';
import {
  ContentValidationError,
  type TemplateSources,
} from '../src/validators/content.validator.ts';
import { permissiveEdits } from './contentFixtures.ts';
import { testPool } from './helpers.ts';

// The real schema (sql/) and the real content files, imported into a private schema of pod_test.

let sources: TemplateSources;
let worldStructure: string;

beforeAll(async () => {
  ({ sources, worldStructure } = await readContentSources());
});

describe('content import', () => {
  const schema = `content_test_${String(process.pid)}`;
  let admin: Pool;
  let pool: Pool;
  let service: ContentImportService;

  beforeEach(async () => {
    admin = testPool();
    await admin.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    await admin.query(`CREATE SCHEMA ${schema}`);
    pool = testPool({ searchPath: schema });
    await runMigrations(pool, undefined, silentLogger);
    service = new ContentImportService(pool, new ContentRepository(pool));
  });

  afterEach(async () => {
    await pool.end();
    await admin.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    await admin.end();
  });

  const lessonIds = async () =>
    (await pool.query<{ key: string; id: string }>('SELECT key, id FROM lessons ORDER BY key'))
      .rows;

  it('imports every table and keeps ids stable on a re-run', async () => {
    const first = await service.import(sources, worldStructure);
    expect(first.counts).toEqual({
      worlds: 3,
      regions: 4,
      audio_assets: 3,
      lessons: 2,
      vocabulary: 2,
      exercises: 2,
      conversations: 2,
      conversation_steps: 6,
      accepted_answers: 3,
      companion_journeys: 1,
    });
    const before = await lessonIds();
    const second = await service.import(sources, worldStructure);
    expect(second).toEqual({ ...first, removed: 0 });
    expect(await lessonIds()).toEqual(before);

    const { rows } = await pool.query<{ xp: number; bridge: number; region: string; text: string }>(
      `SELECT p.xp_reward AS xp, p.bridge_units AS bridge, r.key AS region, a.answer_text AS text
       FROM lesson_placements p
       JOIN regions r ON r.id = p.region_id
       JOIN exercises e ON e.lesson_id = p.lesson_id
       JOIN accepted_answers a ON a.exercise_id = e.id AND a.is_primary`,
    );
    expect(rows).toEqual([{ xp: 100, bridge: 1, region: 'ro_zero_village', text: 'Bună ziua' }]);
  });

  it('stores files the former importer accepted, including repeated sequence numbers and IDs', async () => {
    const report = await service.import(
      { ...sources, ...permissiveEdits(sources) },
      worldStructure,
    );
    expect(report.warnings).toHaveLength(1);
    const { rows } = await pool.query<{ key: string; position: number }>(
      `SELECT e.key, ev.position FROM exercise_vocabulary ev JOIN exercises e ON e.id = ev.exercise_id
       ORDER BY e.sequence_no, e.sort_order, ev.position`,
    );
    expect(rows).toEqual([
      { key: 'example_exercise_greeting_choice_001', position: 0 },
      { key: 'example_exercise_greeting_choice_001', position: 1 },
      { key: 'example_exercise_greeting_typed_002', position: 0 },
    ]);
  });

  it('removes content that left the files', async () => {
    await service.import(sources, worldStructure);
    const lessons = sources.lessons.split('\n').slice(0, 2).join('\n');
    const report = await service.import({ ...sources, lessons }, worldStructure);
    expect(report.counts.lessons).toBe(1);
    expect(report.removed).toBe(1);
    expect((await lessonIds()).map(({ key }) => key)).toEqual(['example_lesson_greetings_001']);
  });

  it('rejects invalid content before touching the database', async () => {
    await service.import(sources, worldStructure);
    const before = await lessonIds();
    const lessons = sources.lessons.replace(
      ',example_lesson_greetings_001,,draft',
      ',missing_lesson,,draft',
    );
    await expect(service.import({ ...sources, lessons }, worldStructure)).rejects.toBeInstanceOf(
      ContentValidationError,
    );
    expect(await lessonIds()).toEqual(before);
  });

  it('rolls the whole import back when a write fails', async () => {
    class FailingRepository extends ContentRepository {
      override upsertAcceptedAnswers(): Promise<void> {
        return Promise.reject(new Error('disk full'));
      }
    }
    const failing = new ContentImportService(pool, new FailingRepository(pool));
    await expect(failing.import(sources, worldStructure)).rejects.toThrow('disk full');
    const { rows } = await pool.query<{ count: number }>(
      'SELECT (SELECT count(*) FROM lessons)::int + (SELECT count(*) FROM worlds)::int AS count',
    );
    expect(rows[0]?.count).toBe(0);
  });

  it('enforces answer groups and audio ownership in the schema itself', async () => {
    await service.import(sources, worldStructure);
    // An accepted answer whose group is not its exercise's group.
    await expect(
      pool.query(
        `INSERT INTO accepted_answers (key, content_version, target_type, exercise_id, answer_group_key, locale,
           answer_text, normalization_rule, is_primary, review_status, is_example, sort_order)
         SELECT 'stray_answer', '1.0.0', 'exercise', id, 'other_group', 'ro', 'x',
           'unicode_casefold_trim_punctuation', false, 'draft', true, 9
         FROM exercises WHERE key = 'example_exercise_greeting_typed_002'`,
      ),
    ).rejects.toMatchObject({ code: '23503' });
    // Vocabulary pointing at audio recorded for another word.
    await expect(
      pool.query(
        `UPDATE vocabulary SET audio_asset_id = (SELECT id FROM audio_assets WHERE key = 'example_audio_buna_ziua_ro_001')
         WHERE key = 'example_vocab_multumesc_002'`,
      ),
    ).rejects.toMatchObject({ code: '23503' });
    // Approved illustrative content.
    await expect(
      pool.query(
        "UPDATE lessons SET review_status = 'approved' WHERE key = 'example_lesson_greetings_001'",
      ),
    ).rejects.toMatchObject({ code: '23514' });
  });
});
