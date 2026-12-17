import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { ConfigError, readConfig } from '../src/config.ts';
import { createPool } from '../src/db.ts';
import { ContentRepository } from '../src/repositories/ContentRepository.ts';
import { MapLessonRepository } from '../src/repositories/MapLessonRepository.ts';
import { ContentImportService } from '../src/services/ContentImportService.ts';
import { MapLessonImportService } from '../src/services/MapLessonService.ts';
import {
  ContentValidationError,
  TEMPLATE_NAMES,
  type TemplateSources,
} from '../src/validators/content.validator.ts';
import { describeError, logger } from '../src/utils/logger.ts';

// Imports content/templates/*.csv, content/world-structure.json and content/map-lessons.json into the configured
// database.
//   npm run content:check          validate the files only; no database is contacted
//   npm run content:import         validate, then write in one transaction (.env)
//   npm run content:import:test    the same against pod_test (.env.test)
// It refuses to run with NODE_ENV=production: content is loaded into local copies only.

export const DEFAULT_CONTENT_DIR = fileURLToPath(new URL('../../content/', import.meta.url));

export async function readContentSources(
  contentDir: string = DEFAULT_CONTENT_DIR,
): Promise<{ sources: TemplateSources; worldStructure: string; mapLessons: string }> {
  const entries = await Promise.all(
    TEMPLATE_NAMES.map(
      async (name) =>
        [name, await readFile(path.join(contentDir, 'templates', `${name}.csv`), 'utf8')] as const,
    ),
  );
  const worldStructure = await readFile(path.join(contentDir, 'world-structure.json'), 'utf8');
  const mapLessons = await readFile(path.join(contentDir, 'map-lessons.json'), 'utf8');
  return { sources: Object.fromEntries(entries) as TemplateSources, worldStructure, mapLessons };
}

async function main(): Promise<void> {
  const { values } = parseArgs({ options: { check: { type: 'boolean', default: false } } });
  const { sources, worldStructure, mapLessons } = await readContentSources();

  if (values.check) {
    const { bundle, warnings } = ContentImportService.validate(sources, worldStructure);
    for (const warning of warnings) logger.warn('content.warning', { detail: warning });
    logger.info('content.valid', {
      lessons: bundle.lessons.length,
      exercises: bundle.exercises.length,
      conversations: bundle.conversations.length,
      steps: bundle.steps.length,
      developmentLesson: bundle.developmentLessonKey,
    });
    logger.info('map_lessons.valid', {
      lessons: MapLessonImportService.validate(mapLessons).lessons.length,
    });
    return;
  }

  const config = readConfig();
  if (config.env === 'production') {
    throw new Error('The content import does not run against production; use a local copy');
  }
  const pool = createPool(config, logger, 1);
  try {
    const report = await new ContentImportService(pool, new ContentRepository(pool)).import(
      sources,
      worldStructure,
    );
    for (const warning of report.warnings) logger.warn('content.warning', { detail: warning });
    logger.info('content.imported', {
      ...report.counts,
      removed: report.removed,
      developmentLesson: report.developmentLessonKey,
    });
    const mapReport = await new MapLessonImportService(pool, new MapLessonRepository(pool)).import(
      mapLessons,
    );
    logger.info('map_lessons.imported', mapReport);
  } finally {
    await pool.end();
  }
}

if (import.meta.main) {
  try {
    await main();
  } catch (error) {
    if (error instanceof ContentValidationError) {
      for (const issue of error.issues) logger.error('content.invalid', { detail: issue });
    } else if (error instanceof ConfigError) {
      logger.error('config.invalid', { detail: error.problems.join('; ') });
    } else {
      logger.error('content.import_failed', describeError(error));
    }
    process.exitCode = 1;
  }
}
