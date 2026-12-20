import type { SessionRepository } from '../repositories/SessionRepository.ts';
import type { UserRecord, UserRepository } from '../repositories/UserRepository.ts';
import { HttpError } from '../utils/httpError.ts';
import { hashSessionToken, newSessionToken } from '../utils/sessionCookie.ts';
import type { LoginInput, RegisterInput } from '../validators/auth.validator.ts';
import type { PasswordService } from './PasswordService.ts';

export const EMAIL_TAKEN_MESSAGE = 'An account with this email already exists';
export const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password';

const DAY_MS = 24 * 60 * 60_000;

/** The account as the app receives it. Never the password hash. */
export type PublicUser = UserRecord;
export type SessionGrant = { user: PublicUser; token: string; expiresAt: Date };
/** `renewedUntil` is set when the session's life was extended by this request. */
export type Authenticated = { user: PublicUser; renewedUntil: Date | null };

type Users = Pick<UserRepository, 'insert' | 'findByEmail' | 'delete'>;
type Sessions = Pick<
  SessionRepository,
  'insert' | 'findActive' | 'extend' | 'delete' | 'deleteExpired'
>;
type Passwords = Pick<PasswordService, 'hash' | 'verify' | 'verifyDecoy'>;

const isUniqueViolation = (error: unknown): boolean =>
  (error as { code?: unknown } | null)?.code === '23505';

/** Accounts and sessions: registration, sign-in, the session check of every request, sign-out and deletion. */
export class AuthService {
  readonly #users: Users;
  readonly #sessions: Sessions;
  readonly #passwords: Passwords;
  readonly #ttlMs: number;
  readonly #now: () => Date;

  constructor(
    users: Users,
    sessions: Sessions,
    passwords: Passwords,
    sessionTtlDays: number,
    now: () => Date = () => new Date(),
  ) {
    this.#users = users;
    this.#sessions = sessions;
    this.#passwords = passwords;
    this.#ttlMs = sessionTtlDays * DAY_MS;
    this.#now = now;
  }

  /** Creates the account and signs it in. 409 when the email already has an account. */
  async register(input: RegisterInput): Promise<SessionGrant> {
    const passwordHash = await this.#passwords.hash(input.password);
    let user: UserRecord;
    try {
      user = await this.#users.insert({
        email: input.email,
        passwordHash,
        firstName: input.firstName,
        lastName: input.lastName,
        phone: input.phone,
        locale: input.locale,
      });
    } catch (error) {
      if (isUniqueViolation(error)) throw new HttpError(409, EMAIL_TAKEN_MESSAGE);
      throw error;
    }
    return this.#grant(user);
  }

  /** Signs in. An unknown email and a wrong password give the same 401, after the same amount of work. */
  async login(input: LoginInput): Promise<SessionGrant> {
    const found = await this.#users.findByEmail(input.email);
    const matches = found
      ? await this.#passwords.verify(input.password, found.passwordHash)
      : await this.#passwords.verifyDecoy(input.password);
    if (!found || !matches) throw new HttpError(401, INVALID_CREDENTIALS_MESSAGE);
    await this.#sessions.deleteExpired(found.id);
    return this.#grant({
      id: found.id,
      email: found.email,
      firstName: found.firstName,
      lastName: found.lastName,
      phone: found.phone,
      locale: found.locale,
    });
  }

  /**
   * The user of a session token, or null when the session is unknown or expired. A session used after its first day
   * gets its full life again, so a learner who keeps coming back stays signed in.
   */
  async authenticate(token: string): Promise<Authenticated | null> {
    const tokenHash = hashSessionToken(token);
    const session = await this.#sessions.findActive(tokenHash);
    if (!session) return null;
    const now = this.#now().getTime();
    if (session.expiresAt.getTime() - now > this.#ttlMs - DAY_MS)
      return { user: session.user, renewedUntil: null };
    const renewedUntil = new Date(now + this.#ttlMs);
    await this.#sessions.extend(tokenHash, renewedUntil);
    return { user: session.user, renewedUntil };
  }

  async logout(token: string): Promise<void> {
    await this.#sessions.delete(hashSessionToken(token));
  }

  /** Deletes the account for good, with its sessions and everything it saved. */
  async deleteAccount(userId: string): Promise<void> {
    await this.#users.delete(userId);
  }

  async #grant(user: PublicUser): Promise<SessionGrant> {
    const token = newSessionToken();
    const expiresAt = new Date(this.#now().getTime() + this.#ttlMs);
    await this.#sessions.insert(user.id, hashSessionToken(token), expiresAt);
    return { user, token, expiresAt };
  }
}
