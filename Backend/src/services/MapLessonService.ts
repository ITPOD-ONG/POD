import { randomUUID } from 'node:crypto';
import { withTransaction, type Pool, type Queryable } from '../db.ts';
import type { MapLessonRecord, MapLessonRepository } from '../repositories/MapLessonRepository.ts';
import { HttpError } from '../utils/httpError.ts';
import { parseMapLessons, type MapLessonsContent } from '../validators/mapLessons.validator.ts';

export const MAP_LESSONS_UNAVAILABLE_MESSAGE = 'The map lessons are not available';

export type MapWord = { ro: string; hu: string; swatch?: string };
export type MapLesson = {
  key: string;
  number: number;
  kind: 'lesson' | 'podium';
  title: { ro: string; hu: string };
  minutes: number;
  words: MapWord[];
};
export type MapLessonsPayload = { lessons: MapLesson[] };

export function toMapLesson(record: MapLessonRecord): MapLesson {
  return {
    key: record.key,
    number: record.number,
    kind: record.kind,
    title: { ro: record.titleRo, hu: record.titleHu },
    minutes: record.minutes,
    words: record.words.map(({ ro, hu, swatch }) => (swatch ? { ro, hu, swatch } : { ro, hu })),
  };
}

/** The payload, or 404 when no map lessons have been imported. */
export function toMapLessonsPayload(records: readonly MapLessonRecord[]): MapLessonsPayload {
  if (records.length === 0) throw new HttpError(404, MAP_LESSONS_UNAVAILABLE_MESSAGE);
  return { lessons: records.map(toMapLesson) };
}

export class MapLessonService {
  readonly #repository: Pick<MapLessonRepository, 'findAll'>;

  constructor(repository: Pick<MapLessonRepository, 'findAll'>) {
    this.#repository = repository;
  }

  async list(): Promise<MapLessonsPayload> {
    return toMapLessonsPayload(await this.#repository.findAll());
  }
}

export type MapLessonImportReport = Readonly<{ lessons: number; words: number; removed: number }>;

/**
 * Loads content/map-lessons.json. The file is validated before the database is touched and written in one
 * transaction; re-running it keeps every lesson's id, and lessons that left the file are removed.
 */
export class MapLessonImportService {
  readonly #pool: Pool;
  readonly #repository: MapLessonRepository;

  constructor(pool: Pool, repository: MapLessonRepository) {
    this.#pool = pool;
    this.#repository = repository;
  }

  static validate(json: string): MapLessonsContent {
    return parseMapLessons(json);
  }

  async import(json: string): Promise<MapLessonImportReport> {
    const content = MapLessonImportService.validate(json);
    return withTransaction(this.#pool, (client) => this.#write(content, client));
  }

  async #write({ lessons }: MapLessonsContent, client: Queryable): Promise<MapLessonImportReport> {
    const repo = this.#repository;
    const keys = lessons.map((lesson) => lesson.key);
    const existing = await repo.idsByKey(keys, client);
    const ids = new Map(keys.map((key) => [key, existing.get(key) ?? randomUUID()]));
    const idOf = (key: string): string => ids.get(key) ?? '';

    await repo.upsertLessons(
      lessons.map((lesson, sortOrder) => ({
        id: idOf(lesson.key),
        key: lesson.key,
        number: lesson.number,
        kind: lesson.kind,
        titleRo: lesson.title.ro,
        titleHu: lesson.title.hu,
        minutes: lesson.minutes,
        sortOrder,
      })),
      client,
    );
    const words = lessons.flatMap((lesson) =>
      lesson.words.map(({ ro, hu, swatch }, position) => ({
        lessonId: idOf(lesson.key),
        position,
        ro,
        hu,
        swatch: swatch ?? null,
      })),
    );
    await repo.replaceWords(words, client);
    const removed = await repo.deleteMissing(keys, client);
    return { lessons: lessons.length, words: words.length, removed };
  }
}
