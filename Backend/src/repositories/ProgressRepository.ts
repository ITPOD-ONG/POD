import type { Queryable } from '../db.ts';
import type { ProgressDocument, ProgressScope } from '../types/progress.ts';

/** What a learner earned: one JSON document per account and area of the app. */
export class ProgressRepository {
  readonly #db: Queryable;

  constructor(db: Queryable) {
    this.#db = db;
  }

  async find(
    userId: string,
    scope: ProgressScope,
    client: Queryable = this.#db,
  ): Promise<ProgressDocument | null> {
    const result = await client.query<{ state: ProgressDocument }>(
      'SELECT state FROM user_progress WHERE user_id = $1 AND scope = $2',
      [userId, scope],
    );
    return result.rows[0]?.state ?? null;
  }

  async save(
    userId: string,
    scope: ProgressScope,
    state: ProgressDocument,
    client: Queryable = this.#db,
  ): Promise<void> {
    await client.query(
      `INSERT INTO user_progress (user_id, scope, state)
       VALUES ($1, $2, $3::jsonb)
       ON CONFLICT (user_id, scope) DO UPDATE SET state = EXCLUDED.state`,
      [userId, scope, JSON.stringify(state)],
    );
  }
}
