import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { LESSON_PROGRESS_KEY, PROGRESS_OWNER_KEY } from '../domain/saved-progress';
import type { User } from '../domain/user';
import { API_BASE_URL, ApiError } from './api.service';
import { AuthService } from './auth.service';
import { SYNC_STORAGE } from './progress-sync.service';
import { MemoryStorage } from './testing/memory-storage';

const API = 'https://api.test/api/v1';
const user: User = {
  id: 'user-1',
  firstName: 'Ágnes',
  lastName: 'Kovács',
  email: 'agnes@pod.test',
  phone: '+40740123456',
  locale: 'ro',
};
const session = { success: true, payload: { user } };
const denied = (message: string) => ({ success: false, message });

describe('AuthService', () => {
  let auth: AuthService;
  let http: HttpTestingController;
  let storage: MemoryStorage;

  beforeEach(() => {
    // Nothing left by another spec: one test checks that signing in writes nothing to the browser.
    localStorage.clear();
    sessionStorage.clear();
    storage = new MemoryStorage();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: API },
        { provide: SYNC_STORAGE, useValue: storage },
      ],
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  const failure = async (response: Promise<unknown>): Promise<ApiError> => {
    try {
      await response;
    } catch (error) {
      if (error instanceof ApiError) return error;
      throw error;
    }
    throw new Error('expected the request to fail');
  };

  it('does not know whether the browser is signed in until it has asked', () => {
    expect(auth.status()).toBe('unknown');
    expect(auth.user()).toBeNull();
    expect(auth.signedIn()).toBe(false);
    expect(auth.checking()).toBe(false);
  });

  it('restores the session from the server, asking once however often it is asked', async () => {
    const first = auth.restore();
    const second = auth.restore();
    expect(auth.checking()).toBe(true);
    http.expectOne(`${API}/auth/me`).flush(session);
    expect(await first).toBe(true);
    expect(await second).toBe(true);
    expect(auth.status()).toBe('signedIn');
    expect(auth.user()).toEqual(user);
    expect(auth.checking()).toBe(false);
    // Answered from memory from now on.
    expect(await auth.restore()).toBe(true);
  });

  it('is signed out when the server knows no session', async () => {
    const restored = auth.restore();
    http
      .expectOne(`${API}/auth/me`)
      .flush(denied('Sign in to continue'), { status: 401, statusText: 'Unauthorized' });
    expect(await restored).toBe(false);
    expect(auth.status()).toBe('signedOut');
    expect(await auth.restore()).toBe(false);
  });

  it('answers no, and asks again next time, when the server cannot be reached', async () => {
    const restored = auth.restore();
    http.expectOne(`${API}/auth/me`).error(new ProgressEvent('error'));
    expect(await restored).toBe(false);
    expect(auth.status()).toBe('unknown');
    expect(auth.checking()).toBe(false);

    const again = auth.restore();
    http.expectOne(`${API}/auth/me`).flush(session);
    expect(await again).toBe(true);
  });

  describe('with no network', () => {
    const unreachable = () => {
      http.expectOne(`${API}/auth/me`).error(new ProgressEvent('error'));
    };
    /** The app opened with no network on a device that holds user-1's progress. */
    const openOffline = async () => {
      storage.setItem(PROGRESS_OWNER_KEY, 'user-1');
      const restored = auth.restore();
      unreachable();
      expect(await restored).toBe(true);
    };

    it('opens for the account whose progress the device holds, knowing only its id', async () => {
      await openOffline();
      expect(auth.status()).toBe('signedIn');
      expect(auth.offline()).toBe(true);
      expect(auth.user()).toMatchObject({ id: 'user-1', firstName: '', email: '' });
      // Answered from memory from now on.
      expect(await auth.restore()).toBe(true);
    });

    it('opens the same way when the service worker answers for the missing network (504)', async () => {
      storage.setItem(PROGRESS_OWNER_KEY, 'user-1');
      const restored = auth.restore();
      http.expectOne(`${API}/auth/me`).flush(null, { status: 504, statusText: 'Gateway Timeout' });
      expect(await restored).toBe(true);
      expect(auth.offline()).toBe(true);
    });

    it('does not take a server error for a missing network', async () => {
      storage.setItem(PROGRESS_OWNER_KEY, 'user-1');
      const restored = auth.restore();
      http.expectOne(`${API}/auth/me`).flush(denied('Broken'), {
        status: 500,
        statusText: 'Internal Server Error',
      });
      expect(await restored).toBe(false);
      expect(auth.status()).toBe('unknown');
    });

    it('stays out on a device that holds no account’s progress', async () => {
      const restored = auth.restore();
      unreachable();
      expect(await restored).toBe(false);
      expect(auth.offline()).toBe(false);
    });

    it('does not open for the held account when the server says there is no session', async () => {
      storage.setItem(PROGRESS_OWNER_KEY, 'user-1');
      const restored = auth.restore();
      http.expectOne(`${API}/auth/me`).flush(denied('Not signed in'), {
        status: 401,
        statusText: 'Unauthorized',
      });
      expect(await restored).toBe(false);
      expect(auth.status()).toBe('signedOut');
    });

    it('has the session confirmed when the server is back, and then knows the account', async () => {
      await openOffline();
      const confirmed = auth.confirm();
      // Asked once, however often it is asked meanwhile.
      void auth.confirm();
      http.expectOne(`${API}/auth/me`).flush(session);
      expect(await confirmed).toBe(true);
      expect(auth.offline()).toBe(false);
      expect(auth.user()).toEqual(user);
      // Confirmed: nothing more to ask.
      expect(await auth.confirm()).toBe(true);
    });

    it('goes on with what the device has while the server still cannot be reached', async () => {
      await openOffline();
      const confirmed = auth.confirm();
      unreachable();
      expect(await confirmed).toBe(true);
      expect(auth.offline()).toBe(true);
      expect(auth.signedIn()).toBe(true);
    });

    it('signs out, and takes the progress off the device, when the session ended meanwhile', async () => {
      await openOffline();
      storage.setItem(LESSON_PROGRESS_KEY, '{"schemaVersion":3}');
      const confirmed = auth.confirm();
      http.expectOne(`${API}/auth/me`).flush(denied('Not signed in'), {
        status: 401,
        statusText: 'Unauthorized',
      });
      expect(await confirmed).toBe(false);
      expect(auth.status()).toBe('signedOut');
      expect(auth.offline()).toBe(false);
      expect(storage.getItem(LESSON_PROGRESS_KEY)).toBeNull();
      expect(storage.getItem(PROGRESS_OWNER_KEY)).toBeNull();
    });

    it('signs out when the session turns out to be another account’s', async () => {
      await openOffline();
      const confirmed = auth.confirm();
      http
        .expectOne(`${API}/auth/me`)
        .flush({ success: true, payload: { user: { ...user, id: 'user-2' } } });
      expect(await confirmed).toBe(false);
      expect(auth.status()).toBe('signedOut');
    });
  });

  it('does not accept an answer that is not an account', async () => {
    const restored = auth.restore();
    http.expectOne(`${API}/auth/me`).flush({ success: true, payload: { user: { id: 'x' } } });
    expect(await restored).toBe(false);
    expect(auth.user()).toBeNull();
  });

  it('signs in with the email and password and keeps the account in memory only', async () => {
    const signedIn = auth.login({ email: 'agnes@pod.test', password: 'secret password' });
    const request = http.expectOne(`${API}/auth/login`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ email: 'agnes@pod.test', password: 'secret password' });
    request.flush(session);
    expect(await signedIn).toEqual(user);
    expect(auth.status()).toBe('signedIn');
    // Nothing about the account or the password is written to the browser.
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
    expect(storage.getItem(PROGRESS_OWNER_KEY)).toBeNull();
  });

  it('rejects a wrong email or password and stays signed out', async () => {
    const signedIn = failure(auth.login({ email: 'agnes@pod.test', password: 'wrong' }));
    http
      .expectOne(`${API}/auth/login`)
      .flush(denied('Invalid email or password'), { status: 401, statusText: 'Unauthorized' });
    expect(await signedIn).toMatchObject({ status: 401 });
    expect(auth.signedIn()).toBe(false);
  });

  it('registers an account and signs it in', async () => {
    const registration = {
      firstName: 'Ágnes',
      lastName: 'Kovács',
      email: 'agnes@pod.test',
      password: 'secret password',
      phone: null,
      locale: 'ro' as const,
    };
    const registered = auth.register(registration);
    const request = http.expectOne(`${API}/auth/register`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(registration);
    request.flush(session, { status: 201, statusText: 'Created' });
    expect(await registered).toEqual(user);
    expect(auth.signedIn()).toBe(true);
  });

  it('reports an email that already has an account', async () => {
    const registered = failure(
      auth.register({
        firstName: 'A',
        lastName: 'B',
        email: 'a@pod.test',
        password: 'x',
        phone: null,
        locale: 'en',
      }),
    );
    http
      .expectOne(`${API}/auth/register`)
      .flush(denied('An account with this email already exists'), {
        status: 409,
        statusText: 'Conflict',
      });
    expect(await registered).toMatchObject({ status: 409 });
  });

  async function signIn() {
    const signedIn = auth.login({ email: 'agnes@pod.test', password: 'secret password' });
    http.expectOne(`${API}/auth/login`).flush(session);
    await signedIn;
  }
  const settle = () => new Promise((resolve) => setTimeout(resolve));

  it('signs out and removes the progress of the account from the device', async () => {
    await signIn();
    storage.setItem(LESSON_PROGRESS_KEY, '{"schemaVersion":3}');
    storage.setItem(PROGRESS_OWNER_KEY, 'user-1');
    const signedOut = auth.logout();
    await settle();
    const request = http.expectOne(`${API}/auth/logout`);
    expect(request.request.method).toBe('POST');
    request.flush({ success: true, payload: {} });
    await signedOut;
    expect(auth.status()).toBe('signedOut');
    expect(auth.user()).toBeNull();
    expect(storage.getItem(LESSON_PROGRESS_KEY)).toBeNull();
    expect(storage.getItem(PROGRESS_OWNER_KEY)).toBeNull();
  });

  it('signs out on the device even when the server cannot be reached', async () => {
    await signIn();
    const signedOut = auth.logout();
    await settle();
    http.expectOne(`${API}/auth/logout`).error(new ProgressEvent('error'));
    await signedOut;
    expect(auth.status()).toBe('signedOut');
  });

  it('deletes the account, and stays signed in when the deletion fails', async () => {
    await signIn();
    const failed = failure(auth.deleteAccount());
    await settle();
    http
      .expectOne(`${API}/auth/account`)
      .flush(denied('Internal server error'), { status: 500, statusText: 'Server Error' });
    expect(await failed).toMatchObject({ status: 500 });
    expect(auth.signedIn()).toBe(true);

    const deleted = auth.deleteAccount();
    await settle();
    const request = http.expectOne(`${API}/auth/account`);
    expect(request.request.method).toBe('DELETE');
    request.flush({ success: true, payload: {} });
    await deleted;
    expect(auth.status()).toBe('signedOut');
    expect(auth.user()).toBeNull();
  });

  it('is signed out when the session has ended elsewhere', async () => {
    await signIn();
    auth.expire();
    expect(auth.status()).toBe('signedOut');
    expect(auth.user()).toBeNull();
  });
});
