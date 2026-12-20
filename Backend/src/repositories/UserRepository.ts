import type { Queryable } from '../db.ts';
import type { UserLocale } from '../types/user.ts';

export type UserRecord = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  locale: UserLocale;
};
export type UserWithPassword = UserRecord & { passwordHash: string };
export type NewUser = Omit<UserRecord, 'id'> & { passwordHash: string };

const COLUMNS = 'id, email, first_name AS "firstName", last_name AS "lastName", phone, locale';

/** Accounts. The password hash leaves this class only through findByEmail, for the sign-in check. */
export class UserRepository {
  readonly #db: Queryable;

  constructor(db: Queryable) {
    this.#db = db;
  }

  /** Creates the account; a second account with the same email fails with a unique violation (23505). */
  async insert(user: NewUser, client: Queryable = this.#db): Promise<UserRecord> {
    const result = await client.query<UserRecord>(
      `INSERT INTO users (email, password_hash, first_name, last_name, phone, locale)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING ${COLUMNS}`,
      [user.email, user.passwordHash, user.firstName, user.lastName, user.phone, user.locale],
    );
    const created = result.rows[0];
    if (!created) throw new Error('The account was not created');
    return created;
  }

  async findByEmail(email: string, client: Queryable = this.#db): Promise<UserWithPassword | null> {
    const result = await client.query<UserWithPassword>(
      `SELECT ${COLUMNS}, password_hash AS "passwordHash" FROM users WHERE email = $1`,
      [email],
    );
    return result.rows[0] ?? null;
  }

  /** Deletes the account with its sessions and progress (ON DELETE CASCADE). Returns whether it existed. */
  async delete(id: string, client: Queryable = this.#db): Promise<boolean> {
    const result = await client.query('DELETE FROM users WHERE id = $1', [id]);
    return (result.rowCount ?? 0) > 0;
  }
}
