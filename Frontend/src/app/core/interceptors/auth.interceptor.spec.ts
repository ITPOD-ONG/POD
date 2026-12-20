import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { safeReturnUrl } from '../guards/auth.guard';
import { API_BASE_URL } from '../services/api.service';
import { AuthService } from '../services/auth.service';
import { authInterceptor } from './auth.interceptor';

const API = 'https://api.test/api/v1';
const unauthorized = { status: 401, statusText: 'Unauthorized' };
const body = { success: false, message: 'Sign in to continue' };

@Component({ template: '' })
class PageComponent {}

describe('authInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let auth: AuthService;
  let router: Router;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'map', component: PageComponent },
          { path: 'login', component: PageComponent },
        ]),
        { provide: API_BASE_URL, useValue: API },
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
    await router.navigateByUrl('/map?lang=ro');
  });

  afterEach(() => {
    backend.verify();
  });

  async function signIn() {
    const signedIn = auth.login({ email: 'a@pod.test', password: 'x' });
    backend.expectOne(`${API}/auth/login`).flush({
      success: true,
      payload: {
        user: {
          id: 'u1',
          firstName: 'A',
          lastName: 'B',
          email: 'a@pod.test',
          phone: null,
          locale: 'en',
        },
      },
    });
    await signedIn;
  }
  const settle = () => new Promise((resolve) => setTimeout(resolve));
  const failing = (url: string) =>
    firstValueFrom(http.get(url)).then(
      () => 'succeeded',
      () => 'failed',
    );

  it('signs the app out and opens the sign-in page when a request finds the session gone', async () => {
    await signIn();
    const request = failing(`${API}/map/lessons`);
    backend.expectOne(`${API}/map/lessons`).flush(body, unauthorized);
    // The caller still gets the failure.
    expect(await request).toBe('failed');
    await settle();
    expect(auth.status()).toBe('signedOut');
    // The sign-in page returns to the page the learner was on.
    expect(router.url).toBe('/login?returnUrl=%2Fmap%3Flang%3Dro');
  });

  it('leaves a 401 of the authentication requests to their caller', async () => {
    await signIn();
    const request = failing(`${API}/auth/login`);
    backend.expectOne(`${API}/auth/login`).flush(body, unauthorized);
    expect(await request).toBe('failed');
    await settle();
    expect(auth.status()).toBe('signedIn');
    expect(router.url).toBe('/map?lang=ro');
  });

  it('does nothing for a 401 while signed out, or for another failure', async () => {
    const signedOut = failing(`${API}/map/lessons`);
    backend.expectOne(`${API}/map/lessons`).flush(body, unauthorized);
    await signedOut;
    await settle();
    expect(router.url).toBe('/map?lang=ro');

    await signIn();
    const broken = failing(`${API}/map/lessons`);
    backend
      .expectOne(`${API}/map/lessons`)
      .flush({ success: false, message: 'x' }, { status: 500, statusText: 'Server Error' });
    await broken;
    await settle();
    expect(auth.status()).toBe('signedIn');
    expect(router.url).toBe('/map?lang=ro');
  });
});

describe('safeReturnUrl', () => {
  it('keeps an address inside the app', () => {
    expect(safeReturnUrl('/map')).toBe('/map');
    expect(safeReturnUrl('/map?lang=ro&world=ro0')).toBe('/map?lang=ro&world=ro0');
    expect(safeReturnUrl('/hu')).toBe('/hu');
  });

  it('refuses anything that could leave the app, and the sign-in pages themselves', () => {
    for (const value of [
      null,
      undefined,
      '',
      'map',
      'https://evil.example',
      '//evil.example',
      '/\\evil.example',
      'javascript:alert(1)',
      '/login',
      '/login?returnUrl=%2Fmap',
      '/register',
    ])
      expect(safeReturnUrl(value)).toBeNull();
    // Only the two pages, not every address that starts like them.
    expect(safeReturnUrl('/logins')).toBe('/logins');
  });
});
