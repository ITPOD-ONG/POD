import { readFile } from 'node:fs/promises';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { readContentSources } from '../scripts/import-content.ts';
import { runMigrations } from '../scripts/migrate.ts';
import { createApp } from '../src/app.ts';
import type { Pool } from '../src/db.ts';
import { ContentRepository } from '../src/repositories/ContentRepository.ts';
import type { ExerciseRecord } from '../src/repositories/LessonRepository.ts';
import { ContentImportService } from '../src/services/ContentImportService.ts';
import {
  LESSON_UNAVAILABLE_MESSAGE,
  toDevelopmentContent,
  toExercise,
} from '../src/services/DevelopmentLessonService.ts';
import { HttpError } from '../src/utils/httpError.ts';
import { silentLogger } from '../src/utils/logger.ts';
import { offlineConfig, signedIn, TEST_PASSWORD_COST, testPool } from './helpers.ts';

const record = (overrides: Partial<ExerciseRecord>): ExerciseRecord => ({
  key: 'exercise',
  type: 'single_choice',
  instructionRo: ' Alege ',
  instructionHu: 'Válassz',
  promptRo: 'Salut',
  promptHu: 'Köszönés',
  feedbackCorrectRo: 'Corect',
  feedbackCorrectHu: 'Helyes',
  feedbackIncorrectRo: 'Nu',
  feedbackIncorrectHu: 'Nem',
  difficulty: null,
  caseSensitive: false,
  punctuation: 'ignore_terminal',
  answerGroupKey: null,
  audioKey: null,
  choices: [
    { key: 'a', textRo: 'Da', textHu: 'Igen' },
    { key: 'b', textRo: 'Nu', textHu: 'Nem' },
  ],
  right: [],
  correctKeys: ['a'],
  vocabularyKeys: [],
  answers: [],
  ...overrides,
});
const options = [
  { id: 'a', text: { ro: 'Da', hu: 'Igen' } },
  { id: 'b', text: { ro: 'Nu', hu: 'Nem' } },
];

describe('development lesson payload (the former importer shapes)', () => {
  it('builds a choice exercise, trims text like the former schema and omits a blank difficulty', () => {
    expect(toExercise(record({ vocabularyKeys: ['w', 'w'] }), 'lesson')).toEqual({
      id: 'exercise',
      lessonId: 'lesson',
      type: 'single_choice',
      instruction: { ro: 'Alege', hu: 'Válassz' },
      prompt: { ro: 'Salut', hu: 'Köszönés' },
      feedbackCorrect: { ro: 'Corect', hu: 'Helyes' },
      feedbackIncorrect: { ro: 'Nu', hu: 'Nem' },
      vocabularyIds: ['w', 'w'],
      options,
      correctChoiceIds: ['a'],
    });
    expect(toExercise(record({ difficulty: 'challenge' }), 'lesson')).toMatchObject({
      difficulty: 'challenge',
    });
  });

  it('keeps only answers of the group in the answer locale, in file order', () => {
    const answers = [
      { groupKey: 'g', locale: 'ro', text: 'Bună ziua ' },
      { groupKey: 'other', locale: 'ro', text: 'Salut' },
      { groupKey: 'g', locale: 'hu', text: 'Jó napot' },
      { groupKey: 'g', locale: 'ro', text: 'Buna ziua' },
    ] as const;
    const typed = toExercise(
      record({ type: 'typed_answer', answerGroupKey: 'g', answers, caseSensitive: true }),
      'lesson',
    );
    expect(typed).toMatchObject({
      acceptedAnswerGroupId: 'g',
      acceptedAnswers: ['Bună ziua', 'Buna ziua'],
      normalizationRule: 'unicode_casefold_trim_punctuation',
      answerPolicy: { caseSensitive: true, punctuation: 'ignore_terminal' },
    });
    expect(typed).not.toHaveProperty('options');
    expect(
      toExercise(record({ type: 'translation_ro_hu', answerGroupKey: 'g', answers }), 'lesson'),
    ).toMatchObject({ acceptedAnswers: ['Jó napot'] });
  });

  it('builds ordering, matching and listening exercises', () => {
    expect(
      toExercise(record({ type: 'ordering', correctKeys: ['b', 'a'] }), 'lesson'),
    ).toMatchObject({ tokens: options, correctOrder: ['b', 'a'] });
    const right = [
      { key: 'x', textRo: 'X', textHu: 'X' },
      { key: 'y', textRo: 'Y', textHu: 'Y' },
    ];
    expect(
      toExercise(record({ type: 'matching', right, correctKeys: ['y', 'x'] }), 'lesson'),
    ).toMatchObject({
      left: options,
      right: [
        { id: 'x', text: { ro: 'X', hu: 'X' } },
        { id: 'y', text: { ro: 'Y', hu: 'Y' } },
      ],
      pairs: [
        { leftId: 'a', rightId: 'y' },
        { leftId: 'b', rightId: 'x' },
      ],
    });
    expect(
      toExercise(record({ type: 'listening_comprehension', audioKey: 'recording' }), 'lesson'),
    ).toMatchObject({ options, correctChoiceIds: ['a'], audioAssetId: 'recording' });
    expect(toExercise(record({ audioKey: 'recording' }), 'lesson')).not.toHaveProperty(
      'audioAssetId',
    );
  });

  it('rejects with 404 when no development lesson or placement is stored', () => {
    const unavailable = new HttpError(404, LESSON_UNAVAILABLE_MESSAGE);
    expect(() => toDevelopmentContent({ lesson: null, worlds: [] })).toThrow(unavailable);
    expect(() =>
      toDevelopmentContent({
        lesson: {
          key: 'lesson',
          contentVersion: '1.0.0',
          titleRo: 'T',
          titleHu: 'T',
          summaryRo: 'S',
          summaryHu: 'S',
          placement: null,
          prerequisiteKeys: [],
          exercises: [],
        },
        worlds: [],
      }),
    ).toThrow(unavailable);
  });
});

describe('GET /api/v1/development-lesson', () => {
  const schema = `lesson_test_${String(process.pid)}`;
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
  /** A signed-in learner: the content is served only to accounts. */
  const learner = async () => (await signedIn(app())).agent;

  it('answers 401 without a session', async () => {
    const response = await request(app()).get('/api/v1/development-lesson');
    expect(response.status).toBe(401);
    expect(response.body).toMatchObject({ success: false });
  });

  it('rejects with 404 before any content is imported', async () => {
    const response = await (await learner()).get('/api/v1/development-lesson');
    expect(response.status).toBe(404);
    expect(response.body).toEqual({ success: false, message: LESSON_UNAVAILABLE_MESSAGE });
  });

  it('returns exactly the lesson and worlds the former app gave its lesson page', async () => {
    const { sources, worldStructure } = await readContentSources();
    await new ContentImportService(pool, new ContentRepository(pool)).import(
      sources,
      worldStructure,
    );
    const former: unknown = JSON.parse(
      await readFile(new URL('fixtures/former-development-lesson.json', import.meta.url), 'utf8'),
    );
    const response = await (await learner()).get('/api/v1/development-lesson');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ success: true, payload: former });
  });

  it('does not accept writes', async () => {
    const response = await (await learner()).post('/api/v1/development-lesson').send({});
    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({ success: false });
  });
});
