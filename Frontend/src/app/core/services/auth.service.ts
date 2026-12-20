import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { AccountLocale } from '../domain/locale';
import { parseUser, type User } from '../domain/user';
import { ApiError, ApiService, isRecord, parser } from './api.service';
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
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly #api = inject(ApiService);
  readonly #sync = inject(ProgressSyncService);
  readonly #user = signal<User | null>(null);
  readonly #status = signal<AuthStatus>('unknown');
  readonly #checking = signal(false);
  #restoring: Promise<boolean> | null = null;

  readonly user = this.#user.asReadonly();
  readonly status = this.#status.asReadonly();
  /** True while the server is being asked about the session (the shell shows its skeleton meanwhile). */
  readonly checking = this.#checking.asReadonly();
  readonly signedIn = computed(() => this.#status() === 'signedIn');

  /**
   * Whether this browser is signed in. The server is asked once; later calls answer from memory. When the server
   * cannot be reached the answer is "no" for now, and the next call asks again.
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
      return false;
    }
  }

  #enter({ user }: Session): User {
    this.#user.set(user);
    this.#status.set('signedIn');
    return user;
  }

  #leave(): void {
    this.#user.set(null);
    this.#status.set('signedOut');
    this.#sync.clear();
  }
}
