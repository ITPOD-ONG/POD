import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { DevelopmentComponent } from './features/development/development.component';
import { NotFoundComponent } from './features/not-found/not-found.component';
import { APP_TITLE, routes } from './app.routes';

// The former Next.js routes: / redirects to /hu; /hu and /ro show the lesson; everything else is the 404 page.

describe('app routes', () => {
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes, withComponentInputBinding())],
    });
    harness = await RouterTestingHarness.create();
  });

  const path = () => TestBed.inject(Location).path();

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

  it.each(['/en', '/HU', '/hu/extra', '/manifest'])('shows the 404 page for %s', async (url) => {
    await harness.navigateByUrl(url, NotFoundComponent);
    expect(harness.routeNativeElement?.textContent).toContain('404');
    expect(harness.routeNativeElement?.textContent).toContain('This page could not be found.');
    expect(TestBed.inject(Title).getTitle()).toBe('404: This page could not be found.');
    expect(TestBed.inject(Router).url).toBe(url);
  });
});
