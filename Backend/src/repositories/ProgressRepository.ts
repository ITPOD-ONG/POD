import type { Queryable } from '../db.ts';
import type { ProgressDocument, ProgressScope, SavedProgress } from '../types/progress.ts';

/** What a learner earned: one JSON document per account and area of the app, with the count of its saves. */
export class ProgressRepository {
  readonly #db: Queryable;

  constructor(db: Queryable) {
    this.#db = db;
  }

  async find(
    userId: string,
    scope: ProgressScope,
    client: Queryable = this.#db,
  ): Promise<SavedProgress | null> {
    const result = await client.query<SavedProgress>(
      'SELECT state, revision FROM user_progress WHERE user_id = $1 AND scope = $2',
      [userId, scope],
    );
    return result.rows[0] ?? null;
  }

  /**
   * Saves the document and returns its new revision. With `baseRevision` (the revision the sender's copy was read
   * at, 0 when the account had saved nothing) the document is saved only if it is still at that revision: null
   * when it has moved on. One statement, so two devices saving at the same moment cannot both succeed.
   */
  async save(
    userId: string,
    scope: ProgressScope,
    state: ProgressDocument,
    baseRevision: number | null = null,
    client: Queryable = this.#db,
  ): Promise<number | null> {
    const result = await client.query<{ revision: number }>(
      `INSERT INTO user_progress (user_id, scope, state)
       VALUES ($1, $2, $3::jsonb)
       ON CONFLICT (user_id, scope) DO UPDATE
         SET state = EXCLUDED.state, revision = user_progress.revision + 1
         WHERE $4::int IS NULL OR user_progress.revision = $4::int
       RETURNING revision`,
      [userId, scope, JSON.stringify(state), baseRevision],
    );
    return result.rows[0]?.revision ?? null;
  }
}
