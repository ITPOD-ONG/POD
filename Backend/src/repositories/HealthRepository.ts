import type { Queryable } from '../db.ts';

export class HealthRepository {
  readonly #db: Queryable;

  constructor(db: Queryable) {
    this.#db = db;
  }

  /** Resolves when the database answers a trivial query. */
  async ping(client: Queryable = this.#db): Promise<boolean> {
    const result = await client.query<{ ok: number }>('SELECT 1 AS ok');
    return result.rows[0]?.ok === 1;
  }
}
