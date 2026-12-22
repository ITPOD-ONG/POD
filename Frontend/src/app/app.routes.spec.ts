import { Location } from '@angular/common';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { guestGuard } from './core/guards/guest.guard';
import type { User } from './core/domain/user';
import { AuthService } from './core/services/auth.service';
import { ProgressSyncService } from './core/services/progress-sync.service';
import { LoginComponent } from './features/auth/login.component';
import { RegisterComponent } from './features/auth/register.component';
import { DevelopmentComponent } from './features/development/development.component';
import { InterfaceLocaleService } from './core/services/interface-locale.service';
import { NOT_FOUND_MESSAGE, NotFoundComponent } from './features/not-found/not-found.component';
import { APP_TITLE, routes } from './app.routes';

// The former Next.js routes: / redirects to /hu; /hu and /ro show the lesson; everything else is the 404 page.
// Since accounts (D-039) every page except signing in, registering and the 404 page needs a session.

const learner: User = {
  id: 'user-1',
  firstName: 'Elek',
  lastName: 'Teszt',
  email: 'elek@pod.test',
  phone: null,
  locale: 'hu',
};

async function open(user: User | null) {
  const hydrated: string[] = [];
  TestBed.configureTestingModule({
    providers: [
      provideRouter(routes, withComponentInputBinding()),
      {
        provide: AuthService,
        useValue: {
          restore: () => Promise.resolve(user !== null),
          user: signal(user),
          checking: signal(false),
        },
      },
      {
        provide: ProgressSyncService,
        useValue: {
          hydrate: (userId: string) => {
            hydrated.push(userId);
            return Promise.resolve();
          },
          push: () => undefined,
          onReplaced: () => () => undefined,
        },
      },
    ],
  });
  return { harness: await RouterTestingHarness.create(), hydrated };
}

const path = () => TestBed.inject(Location).path();

describe('app routes, signed in', () => {
  let harness: RouterTestingHarness;
  let hydrated: string[];

  beforeEach(async () => {
    ({ harness, hydrated } = await open(learner));
  });

  it('redirects / to /hu and drops the query string', async () => {
    await harness.navigateByUrl('/?lang=ro');
    expect(path()).toBe('/hu');
  });

  it.each(['hu', 'ro'] as const)(
    'shows the development page at /%s with its locale',
    async (locale) => {
      const page = await harness.navigateByUrl(`/${locale}`, DevelopmentComponent);
      expect(page.locale()).toBe(locale);
      expect(TestBed.inject(Title).getTitle()).toBe(APP_TITLE);
    },
  );

  it('brings the saved progress of the account to the device before a page opens', async () => {
    await harness.navigateByUrl('/hu', DevelopmentComponent);
    expect(hydrated).toEqual(['user-1']);
  });

  it.each(['/en', '/HU', '/hu/extra', '/manifest'])('shows the 404 page for %s', async (url) => {
    await harness.navigateByUrl(url, NotFoundComponent);
    expect(harness.routeNativeElement?.textContent).toContain('404');
    // The message and the document title are in the interface's language (D-043, D-052).
    expect(harness.routeNativeElement?.textContent).toContain(
      NOT_FOUND_MESSAGE[TestBed.inject(InterfaceLocaleService).locale()],
    );
    expect(TestBed.inject(Title).getTitle()).toBe(
      `404: ${NOT_FOUND_MESSAGE[TestBed.inject(InterfaceLocaleService).locale()]}`,
    );
    expect(TestBed.inject(Router).url).toBe(url);
  });

  it('sends a signed-in learner on from the sign-in pages to the page asked for', async () => {
    await harness.navigateByUrl('/login?returnUrl=%2Fro', DevelopmentComponent);
    expect(path()).toBe('/ro');
    await harness.navigateByUrl('/register?returnUrl=%2Fhu', DevelopmentComponent);
    expect(path()).toBe('/hu');
  });
});

describe('app routes, signed out', () => {
  let harness: RouterTestingHarness;
  let hydrated: string[];

  beforeEach(async () => {
    ({ harness, hydrated } = await open(null));
  });

  it('shows the sign-in page instead of a page of the app, and remembers the page', async () => {
    await harness.navigateByUrl('/ro', LoginComponent);
    expect(path()).toBe('/login?returnUrl=%2Fro');
    await harness.navigateByUrl('/map?lang=ro', LoginComponent);
    expect(path()).toBe('/login?returnUrl=%2Fmap%3Flang%3Dro');
    expect(hydrated).toEqual([]);
  });

  it('asks for no page to return to from the site root', async () => {
    await harness.navigateByUrl('/', LoginComponent);
    expect(path()).toBe('/login');
    await harness.navigateByUrl('/?lang=ro', LoginComponent);
    expect(path()).toBe('/login');
  });

  it('opens the sign-in and registration pages', async () => {
    const login = await harness.navigateByUrl('/login?returnUrl=%2Fhu', LoginComponent);
    expect(login.returnUrl()).toBe('/hu');
    await harness.navigateByUrl('/register', RegisterComponent);
    expect(path()).toBe('/register');
  });

  it('still shows the 404 page for an address that is no page', async () => {
    await harness.navigateByUrl('/en', NotFoundComponent);
    expect(harness.routeNativeElement?.textContent).toContain('404');
  });
});

@Component({ template: '' })
class PageComponent {}

describe('guestGuard', () => {
  async function visit(user: User | null, url: string): Promise<string> {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'login', canMatch: [guestGuard], component: PageComponent },
          { path: 'map', component: PageComponent },
          { path: 'hu', component: PageComponent },
        ]),
        { provide: AuthService, useValue: { restore: () => Promise.resolve(user !== null) } },
      ],
    });
    const router = TestBed.inject(Router);
    await router.navigateByUrl(url);
    return router.url;
  }

  it('lets a visitor see the sign-in page', async () => {
    expect(await visit(null, '/login?returnUrl=%2Fhu')).toBe('/login?returnUrl=%2Fhu');
  });

  it('sends a signed-in learner to the learning map when no page was asked for', async () => {
    expect(await visit(learner, '/login')).toBe('/map');
  });

  it('sends a signed-in learner to the page asked for', async () => {
    expect(await visit(learner, '/login?returnUrl=%2Fhu')).toBe('/hu');
  });

  it('does not follow an address that would leave the app', async () => {
    expect(await visit(learner, '/login?returnUrl=%2F%2Fevil.example')).toBe('/map');
    TestBed.resetTestingModule();
    expect(await visit(learner, '/login?returnUrl=https:%2F%2Fevil.example')).toBe('/map');
  });
});
