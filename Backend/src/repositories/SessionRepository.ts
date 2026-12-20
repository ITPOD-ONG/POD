import type { Queryable } from '../db.ts';
import type { UserRecord } from './UserRepository.ts';

export type ActiveSession = { user: UserRecord; expiresAt: Date };

type SessionRow = UserRecord & { expiresAt: Date };

/** Signed-in browsers. Tokens arrive here already hashed. */
export class SessionRepository {
  readonly #db: Queryable;

  constructor(db: Queryable) {
    this.#db = db;
  }

  async insert(
    userId: string,
    tokenHash: string,
    expiresAt: Date,
    client: Queryable = this.#db,
  ): Promise<void> {
    await client.query(
      'INSERT INTO user_sessions (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
      [userId, tokenHash, expiresAt],
    );
  }

  /** The session's user, when the session exists and has not expired. */
  async findActive(tokenHash: string, client: Queryable = this.#db): Promise<ActiveSession | null> {
    const result = await client.query<SessionRow>(
      `SELECT u.id, u.email, u.first_name AS "firstName", u.last_name AS "lastName", u.phone, u.locale,
              s.expires_at AS "expiresAt"
       FROM user_sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = $1 AND s.expires_at > now()`,
      [tokenHash],
    );
    const row = result.rows[0];
    if (!row) return null;
    const { expiresAt, ...user } = row;
    return { user, expiresAt };
  }

  async extend(tokenHash: string, expiresAt: Date, client: Queryable = this.#db): Promise<void> {
    await client.query('UPDATE user_sessions SET expires_at = $2 WHERE token_hash = $1', [
      tokenHash,
      expiresAt,
    ]);
  }

  async delete(tokenHash: string, client: Queryable = this.#db): Promise<void> {
    await client.query('DELETE FROM user_sessions WHERE token_hash = $1', [tokenHash]);
  }

  /** Removes the user's expired sessions; called at sign-in, so the table does not grow without bound. */
  async deleteExpired(userId: string, client: Queryable = this.#db): Promise<void> {
    await client.query('DELETE FROM user_sessions WHERE user_id = $1 AND expires_at <= now()', [
      userId,
    ]);
  }
}
