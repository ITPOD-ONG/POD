import type { Queryable } from '../db.ts';

export type MapLessonKind = 'lesson' | 'podium';
export type MapWordRecord = { ro: string; hu: string; swatch: string | null };
export type MapLessonRecord = {
  key: string;
  number: number;
  kind: MapLessonKind;
  titleRo: string;
  titleHu: string;
  minutes: number;
  words: MapWordRecord[];
};
export type MapLessonWrite = Omit<MapLessonRecord, 'words'> & { id: string; sortOrder: number };
export type MapWordWrite = MapWordRecord & { lessonId: string; position: number };

const json = (records: readonly object[]) => JSON.stringify(records);

/** Reads and writes the learning map's lessons. Writes take the caller's transaction client. */
export class MapLessonRepository {
  readonly #db: Queryable;

  constructor(db: Queryable) {
    this.#db = db;
  }

  /** Every lesson in map order with its words, in one statement. */
  async findAll(client: Queryable = this.#db): Promise<MapLessonRecord[]> {
    const result = await client.query<MapLessonRecord>(
      `SELECT l.key, l.number, l.kind, l.title_ro AS "titleRo", l.title_hu AS "titleHu", l.minutes,
         COALESCE(
           (SELECT json_agg(json_build_object('ro', w.ro, 'hu', w.hu, 'swatch', w.swatch) ORDER BY w.position)
            FROM map_lesson_words w WHERE w.lesson_id = l.id),
           '[]'::json) AS words
       FROM map_lessons l
       ORDER BY l.sort_order`,
    );
    return result.rows;
  }

  /** Existing ids for the given keys, so a re-import keeps every lesson's UUID. */
  async idsByKey(
    keys: readonly string[],
    client: Queryable = this.#db,
  ): Promise<Map<string, string>> {
    const result = await client.query<{ id: string; key: string }>(
      'SELECT id, key FROM map_lessons WHERE key = ANY($1::text[])',
      [keys],
    );
    return new Map(result.rows.map((row) => [row.key, row.id]));
  }

  async upsertLessons(
    records: readonly MapLessonWrite[],
    client: Queryable = this.#db,
  ): Promise<void> {
    await client.query(
      `INSERT INTO map_lessons (id, key, number, kind, title_ro, title_hu, minutes, sort_order)
       SELECT r."id", r."key", r."number", r."kind", r."titleRo", r."titleHu", r."minutes", r."sortOrder"
       FROM jsonb_to_recordset($1::jsonb) AS r("id" uuid, "key" text, "number" int, "kind" text, "titleRo" text,
         "titleHu" text, "minutes" int, "sortOrder" int)
       ON CONFLICT (key) DO UPDATE SET
         number = EXCLUDED.number, kind = EXCLUDED.kind, title_ro = EXCLUDED.title_ro,
         title_hu = EXCLUDED.title_hu, minutes = EXCLUDED.minutes, sort_order = EXCLUDED.sort_order`,
      [json(records)],
    );
  }

  /** Replaces every lesson's words. */
  async replaceWords(
    records: readonly MapWordWrite[],
    client: Queryable = this.#db,
  ): Promise<void> {
    await client.query('DELETE FROM map_lesson_words');
    await client.query(
      `INSERT INTO map_lesson_words (lesson_id, position, ro, hu, swatch)
       SELECT r."lessonId", r."position", r."ro", r."hu", r."swatch"
       FROM jsonb_to_recordset($1::jsonb) AS r("lessonId" uuid, "position" int, "ro" text, "hu" text,
         "swatch" text)`,
      [json(records)],
    );
  }

  /** Deletes the lessons whose key is not in `keep` (their words go with them); returns how many. */
  async deleteMissing(keep: readonly string[], client: Queryable = this.#db): Promise<number> {
    const result = await client.query('DELETE FROM map_lessons WHERE NOT (key = ANY($1::text[]))', [
      keep,
    ]);
    return result.rowCount ?? 0;
  }
}
