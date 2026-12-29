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
import { InterfaceLocaleService } from './core/services/interface-locale.service';
import { NOT_FOUND_MESSAGE, NotFoundComponent } from './features/not-found/not-found.component';
import { routes } from './app.routes';

// The home page is the learning map (D-056): / leads to /map, and everything else is the 404 page, the former
// lesson pages /hu and /ro included. Since accounts (D-039) every page except signing in, registering and the 404
// page needs a session.

@Component({ template: '' })
class PageComponent {}

/** The app's routes, with a blank page where the map is: its guard, title and address are the app's own. */
const appRoutes = routes.map((route) =>
  route.path === 'map'
    ? { ...route, loadChildren: () => [{ path: '', component: PageComponent }] }
    : route,
);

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
      provideRouter(appRoutes, withComponentInputBinding()),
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

  it('opens the learning map at / and drops the query string', async () => {
    await harness.navigateByUrl('/', PageComponent);
    expect(path()).toBe('/map');
    await harness.navigateByUrl('/?lang=ro', PageComponent);
    expect(path()).toBe('/map');
  });

  it('brings the saved progress of the account to the device before a page opens', async () => {
    await harness.navigateByUrl('/map', PageComponent);
    expect(hydrated).toEqual(['user-1']);
  });

  it.each(['/en', '/hu', '/ro', '/HU', '/hu/extra', '/manifest'])(
    'shows the 404 page for %s',
    async (url) => {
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
    },
  );

  it('sends a signed-in learner on from the sign-in pages to the page asked for', async () => {
    await harness.navigateByUrl('/login?returnUrl=%2Fmap%3Fworld%3Dro0', PageComponent);
    expect(path()).toBe('/map?world=ro0');
    await harness.navigateByUrl('/register', PageComponent);
    expect(path()).toBe('/map');
  });
});

describe('app routes, signed out', () => {
  let harness: RouterTestingHarness;
  let hydrated: string[];

  beforeEach(async () => {
    ({ harness, hydrated } = await open(null));
  });

  it('shows the sign-in page instead of a page of the app, and remembers the page', async () => {
    await harness.navigateByUrl('/map', LoginComponent);
    expect(path()).toBe('/login?returnUrl=%2Fmap');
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
    const login = await harness.navigateByUrl('/login?returnUrl=%2Fmap', LoginComponent);
    expect(login.returnUrl()).toBe('/map');
    await harness.navigateByUrl('/register', RegisterComponent);
    expect(path()).toBe('/register');
  });

  it('still shows the 404 page for an address that is no page', async () => {
    await harness.navigateByUrl('/en', NotFoundComponent);
    expect(harness.routeNativeElement?.textContent).toContain('404');
    await harness.navigateByUrl('/hu', NotFoundComponent);
    expect(path()).toBe('/hu');
  });
});

describe('guestGuard', () => {
  async function visit(user: User | null, url: string): Promise<string> {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'login', canMatch: [guestGuard], component: PageComponent },
          { path: 'map', component: PageComponent },
          { path: 'elsewhere', component: PageComponent },
        ]),
        { provide: AuthService, useValue: { restore: () => Promise.resolve(user !== null) } },
      ],
    });
    const router = TestBed.inject(Router);
    await router.navigateByUrl(url);
    return router.url;
  }

  it('lets a visitor see the sign-in page', async () => {
    expect(await visit(null, '/login?returnUrl=%2Felsewhere')).toBe(
      '/login?returnUrl=%2Felsewhere',
    );
  });

  it('sends a signed-in learner to the learning map when no page was asked for', async () => {
    expect(await visit(learner, '/login')).toBe('/map');
  });

  it('sends a signed-in learner to the page asked for', async () => {
    expect(await visit(learner, '/login?returnUrl=%2Felsewhere')).toBe('/elsewhere');
  });

  it('does not follow an address that would leave the app', async () => {
    expect(await visit(learner, '/login?returnUrl=%2F%2Fevil.example')).toBe('/map');
    TestBed.resetTestingModule();
    expect(await visit(learner, '/login?returnUrl=https:%2F%2Fevil.example')).toBe('/map');
  });
});
