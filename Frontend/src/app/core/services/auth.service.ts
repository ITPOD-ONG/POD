import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { AccountLocale } from '../domain/locale';
import { parseUser, type User } from '../domain/user';
import { ApiError, ApiService, isRecord, isUnreachable, parser } from './api.service';
import { ProgressSyncService } from './progress-sync.service';

/** 'unknown' until the server has been asked whether this browser has a session. */
export type AuthStatus = 'unknown' | 'signedIn' | 'signedOut';

export type Credentials = Readonly<{ email: string; password: string }>;
export type Registration = Credentials &
  Readonly<{ firstName: string; lastName: string; phone: string | null; locale: AccountLocale }>;

type Session = Readonly<{ user: User }>;
/** `{ user }`: the answer of signing in, registering and the session check. */
const SessionSchema = parser<Session>((value) => {
  const user = isRecord(value) ? parseUser(value['user']) : undefined;
  return user && { user };
});
const EmptySchema = parser<object>((value) => (isRecord(value) ? value : undefined));

/**
 * The signed-in account. The session itself is an HTTP-only cookie the browser keeps and JavaScript cannot read;
 * this service only knows who the server says is signed in. Nothing about the account is written to browser
 * storage.
 *
 * With no network (D-042) the server cannot say. The device then goes by the one thing it holds: the opaque id of
 * the account whose progress it keeps (written at sign-in, removed at sign-out). The app opens for that account
 * from what the device has, without its name or email, until the server can be asked again (`confirm`): it then
 * names the account, or ends the session.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly #api = inject(ApiService);
  readonly #sync = inject(ProgressSyncService);
  readonly #user = signal<User | null>(null);
  readonly #status = signal<AuthStatus>('unknown');
  readonly #checking = signal(false);
  readonly #offline = signal(false);
  #restoring: Promise<boolean> | null = null;
  #confirming: Promise<boolean> | null = null;

  readonly user = this.#user.asReadonly();
  readonly status = this.#status.asReadonly();
  /** True while the server is being asked about the session (the shell shows the loading screen meanwhile). */
  readonly checking = this.#checking.asReadonly();
  readonly signedIn = computed(() => this.#status() === 'signedIn');
  /** The server could not be reached: the app runs for the account this device last held, from what it has. */
  readonly offline = this.#offline.asReadonly();

  /**
   * Whether this browser is signed in. The server is asked once; later calls answer from memory. When the server
   * cannot be reached, the answer is the account this device holds progress for (see `offline`); on a device that
   * holds none it is "no" for now, and the next call asks again.
   */
  restore(): Promise<boolean> {
    if (this.#status() !== 'unknown') return Promise.resolve(this.signedIn());
    if (!this.#restoring) {
      this.#checking.set(true);
      this.#restoring = this.#restore().finally(() => {
        this.#restoring = null;
        this.#checking.set(false);
      });
    }
    return this.#restoring;
  }

  /** Signs in. Rejects with an ApiError: 401 for a wrong email or password. */
  async login(credentials: Credentials): Promise<User> {
    return this.#enter(
      await firstValueFrom(this.#api.post('/auth/login', SessionSchema, credentials)),
    );
  }

  /** Creates the account and signs it in. Rejects with an ApiError: 409 when the email has an account. */
  async register(registration: Registration): Promise<User> {
    return this.#enter(
      await firstValueFrom(this.#api.post('/auth/register', SessionSchema, registration)),
    );
  }

  /**
   * Signs out. The device forgets the account even when the server cannot be reached; its session then ends on
   * its own.
   */
  async logout(): Promise<void> {
    // What was written a moment ago reaches the account before the session ends.
    await this.#sync.settled();
    try {
      await firstValueFrom(this.#api.post('/auth/logout', EmptySchema));
    } catch {
      /* signed out locally all the same */
    }
    this.#leave();
  }

  /** Deletes the account with everything it saved. Rejects with an ApiError when it could not be deleted. */
  async deleteAccount(): Promise<void> {
    await this.#sync.settled();
    await firstValueFrom(this.#api.delete('/auth/account', EmptySchema));
    this.#leave();
  }

  /**
   * The server can be reached again after a start with no network: it is asked who is signed in. Returns false
   * when the session has ended meanwhile (the app is then signed out, and the caller shows the sign-in page); true
   * when it is confirmed, or when the server still cannot be reached.
   */
  confirm(): Promise<boolean> {
    if (!this.#offline()) return Promise.resolve(this.signedIn());
    this.#confirming ??= this.#confirm().finally(() => {
      this.#confirming = null;
    });
    return this.#confirming;
  }

  /** The server no longer knows this session (a 401 on a request): the app is signed out. */
  expire(): void {
    if (this.#status() === 'signedIn') this.#leave();
  }

  async #restore(): Promise<boolean> {
    try {
      const { user } = await firstValueFrom(this.#api.get('/auth/me', SessionSchema));
      this.#enter({ user });
      return true;
    } catch (error) {
      // 401: no session. Anything else: unknown, so the status stays open for the next call.
      if (error instanceof ApiError && error.status === 401) this.#status.set('signedOut');
      // Unreachable: the account this device holds progress for goes on, from what the device has.
      const owner = isUnreachable(error) ? this.#sync.owner() : null;
      if (!owner) return false;
      this.#enter({ user: heldAccount(owner) });
      this.#offline.set(true);
      return true;
    }
  }

  async #confirm(): Promise<boolean> {
    const held = this.#user()?.id;
    try {
      const { user } = await firstValueFrom(this.#api.get('/auth/me', SessionSchema));
      // The session is another account's than the one whose progress is on the device: that account leaves.
      if (user.id !== held) {
        this.#leave();
        return false;
      }
      this.#enter({ user });
      return true;
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 401)) return true;
      this.#leave();
      return false;
    }
  }

  #enter({ user }: Session): User {
    this.#user.set(user);
    this.#status.set('signedIn');
    this.#offline.set(false);
    return user;
  }

  #leave(): void {
    this.#user.set(null);
    this.#status.set('signedOut');
    this.#offline.set(false);
    this.#sync.clear();
  }
}

/**
 * The account as the device knows it with no network: its id, and nothing else. The map calls the learner by the
 * name in its own saved document; no page shows the name or email of the account.
 */
const heldAccount = (id: string): User => ({
  id,
  firstName: '',
  lastName: '',
  email: '',
  phone: null,
  locale: 'en',
});
