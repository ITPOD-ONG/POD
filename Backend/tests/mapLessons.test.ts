import { readFile } from 'node:fs/promises';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { readContentSources } from '../scripts/import-content.ts';
import { runMigrations } from '../scripts/migrate.ts';
import { createApp } from '../src/app.ts';
import type { Pool } from '../src/db.ts';
import { AUTH_REQUIRED_MESSAGE } from '../src/middleware/requireAuth.ts';
import { MapLessonRepository } from '../src/repositories/MapLessonRepository.ts';
import {
  MAP_LESSONS_UNAVAILABLE_MESSAGE,
  MapLessonImportService,
  MapLessonService,
  toMapLessonsPayload,
  type MapLessonsPayload,
} from '../src/services/MapLessonService.ts';
import { HttpError } from '../src/utils/httpError.ts';
import { silentLogger } from '../src/utils/logger.ts';
import { ContentValidationError } from '../src/validators/content.validator.ts';
import { parseMapLessons } from '../src/validators/mapLessons.validator.ts';
import { offlineConfig, signedIn, TEST_PASSWORD_COST, testPool } from './helpers.ts';

// The prototype's LESSONS array exactly as shared/core.js declared it, and the payload /map must receive.
type FormerLesson = {
  id: string;
  n: number;
  ro: string;
  hu: string;
  min: number;
  kind?: string;
  words?: [string, string][];
  swatch?: Record<string, string>;
};
const fixture = JSON.parse(
  await readFile(new URL('fixtures/former-map-lessons.json', import.meta.url), 'utf8'),
) as { former: FormerLesson[]; payload: MapLessonsPayload };

const { mapLessons } = await readContentSources();
const content = () => JSON.parse(mapLessons) as { lessons: Record<string, unknown>[] };
const withLessons = (edit: (lessons: Record<string, unknown>[]) => void): string => {
  const value = content();
  edit(value.lessons);
  return JSON.stringify(value);
};
const issuesOf = (json: string): readonly string[] => {
  try {
    parseMapLessons(json);
  } catch (error) {
    if (error instanceof ContentValidationError) return error.issues;
    throw error;
  }
  return [];
};

describe('map-lessons.json', () => {
  it('holds every lesson the prototype hard-coded, field for field', () => {
    const { lessons } = parseMapLessons(mapLessons);
    const asFormer = lessons.map((lesson) => {
      const swatches = lesson.words.filter((word) => word.swatch);
      return {
        id: lesson.key,
        n: lesson.number,
        ro: lesson.title.ro,
        hu: lesson.title.hu,
        min: lesson.minutes,
        ...(lesson.kind === 'podium' ? { kind: 'podium' } : {}),
        ...(lesson.words.length ? { words: lesson.words.map(({ ro, hu }) => [ro, hu]) } : {}),
        ...(swatches.length
          ? { swatch: Object.fromEntries(swatches.map(({ ro, swatch }) => [ro, swatch])) }
          : {}),
      };
    });
    expect(asFormer).toEqual(fixture.former);
  });

  it('rejects a lesson that teaches fewer than four words', () => {
    const json = withLessons((lessons) => {
      (lessons[0] as { words: unknown[] }).words.splice(3);
    });
    expect(issuesOf(json)).toEqual([
      'map-lessons.json: lessons.0.words: a lesson needs at least 4 words',
    ]);
  });

  it('rejects words on the level test, duplicate keys, bad colours and unknown fields', () => {
    const json = withLessons((lessons) => {
      const podium = lessons.find((lesson) => lesson['kind'] === 'podium');
      if (podium) podium['words'] = [{ ro: 'a', hu: 'b' }];
      lessons[1] = { ...lessons[1], key: lessons[0]?.['key'], extra: true };
      (lessons[3] as { words: { swatch?: string }[] }).words[0] = {
        ...(lessons[3] as { words: object[] }).words[0],
        swatch: 'red',
      };
    });
    const issues = issuesOf(json);
    expect(issues).toEqual(
      expect.arrayContaining([
        expect.stringContaining('the level test has no words'),
        expect.stringContaining('duplicate key l1'),
        expect.stringContaining('must be a colour'),
        expect.stringContaining('lessons.1: Unrecognized key'),
      ]),
    );
  });

  it('rejects a file that is not JSON', () => {
    expect(issuesOf('{')).toHaveLength(1);
  });
});

describe('MapLessonService', () => {
  it('answers 404 when nothing has been imported', async () => {
    const service = new MapLessonService({ findAll: () => Promise.resolve([]) });
    await expect(service.list()).rejects.toEqual(
      new HttpError(404, MAP_LESSONS_UNAVAILABLE_MESSAGE),
    );
  });

  it('leaves the swatch out of words that have none', () => {
    const payload = toMapLessonsPayload([
      {
        key: 'l4',
        number: 4,
        kind: 'lesson',
        titleRo: 'Culori',
        titleHu: 'Színek',
        minutes: 4,
        words: [
          { ro: 'roșu', hu: 'piros', swatch: '#B3412F' },
          { ro: 'alb', hu: 'fehér', swatch: null },
        ],
      },
    ]);
    expect(payload.lessons[0]?.words).toEqual([
      { ro: 'roșu', hu: 'piros', swatch: '#B3412F' },
      { ro: 'alb', hu: 'fehér' },
    ]);
  });
});

describe('GET /api/v1/map/lessons', () => {
  const schema = `map_test_${String(process.pid)}`;
  let admin: Pool;
  let pool: Pool;
  let importer: MapLessonImportService;

  beforeAll(async () => {
    admin = testPool();
    await admin.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    await admin.query(`CREATE SCHEMA ${schema}`);
    pool = testPool({ searchPath: schema });
    await runMigrations(pool, undefined, silentLogger);
    importer = new MapLessonImportService(pool, new MapLessonRepository(pool));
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
  /** A signed-in learner: the content is served only to accounts. */
  const learner = async () => (await signedIn(app())).agent;
  const ids = async () =>
    (await pool.query<{ key: string; id: string }>('SELECT key, id FROM map_lessons ORDER BY key'))
      .rows;

  it('answers 401 without a session', async () => {
    const response = await request(app()).get('/api/v1/map/lessons');
    expect(response.status).toBe(401);
    expect(response.body).toEqual({ success: false, message: AUTH_REQUIRED_MESSAGE });
  });

  it('rejects with 404 before the lessons are imported', async () => {
    const response = await (await learner()).get('/api/v1/map/lessons');
    expect(response.status).toBe(404);
    expect(response.body).toEqual({ success: false, message: MAP_LESSONS_UNAVAILABLE_MESSAGE });
  });

  it('returns the lessons in map order, as the prototype had them', async () => {
    expect(await importer.import(mapLessons)).toEqual({ lessons: 9, words: 32, removed: 0 });
    const response = await (await learner()).get('/api/v1/map/lessons');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ success: true, payload: fixture.payload });
  });

  it('keeps ids on a re-import and removes lessons that left the file', async () => {
    const before = await ids();
    expect(await importer.import(mapLessons)).toMatchObject({ removed: 0 });
    expect(await ids()).toEqual(before);

    const report = await importer.import(withLessons((lessons) => lessons.splice(7, 1)));
    expect(report).toEqual({ lessons: 8, words: 28, removed: 1 });
    expect((await ids()).map(({ key }) => key)).not.toContain('l7');
    await importer.import(mapLessons);
  });

  it('changes nothing when the file is invalid', async () => {
    const before = await ids();
    const broken = withLessons((lessons) => {
      (lessons[0] as { words: unknown[] }).words = [];
    });
    await expect(importer.import(broken)).rejects.toBeInstanceOf(ContentValidationError);
    expect(await ids()).toEqual(before);
  });

  it('does not accept writes', async () => {
    const response = await (await learner()).post('/api/v1/map/lessons').send({});
    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({ success: false });
  });
});
