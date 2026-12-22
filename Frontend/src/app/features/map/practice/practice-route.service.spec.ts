import { provideLocationMocks } from '@angular/common/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { PracticeRouteService } from './practice-route.service';

@Component({ template: '' })
class BlankComponent {}

/** A visit that arrived at `url`; the service is created after it, as the map page creates it. */
async function arrive(url: string) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: '**', component: BlankComponent }]),
      provideLocationMocks(),
      PracticeRouteService,
    ],
  });
  const router = TestBed.inject(Router);
  router.initialNavigation();
  await router.navigateByUrl(url);
  const service = TestBed.inject(PracticeRouteService);
  const url$ = (expected: string) =>
    vi.waitFor(() => {
      expect(router.url).toBe(expected);
    });
  return { router, service, at: url$ };
}

describe('PracticeRouteService', () => {
  it('opens a game by adding it to the address, keeping the rest of it', async () => {
    const { service, at } = await arrive('/map?world=ro0&path=classic');
    expect(service.game()).toBeNull();
    service.open('fire');
    await at('/map?world=ro0&path=classic&practice=fire');
    expect(service.game()).toBe('fire');
  });

  it('closes a game with a step back, as the browser’s Back button does', async () => {
    const { service, at } = await arrive('/map?world=ro0');
    service.open('mesaj');
    await at('/map?world=ro0&practice=mesaj');
    service.close();
    await at('/map?world=ro0');
    expect(service.game()).toBeNull();
  });

  it('opens one game at a time', async () => {
    const { service, at } = await arrive('/map?world=ro0');
    service.open('fire');
    await at('/map?world=ro0&practice=fire');
    service.open('scris');
    await Promise.resolve();
    expect(service.game()).toBe('fire');
  });

  it('does not reopen a game from the address the page was loaded with', async () => {
    const { service, at } = await arrive('/map?world=ro0&practice=traseu');
    await at('/map?world=ro0');
    expect(service.game()).toBeNull();
  });

  it('ignores a game it does not know', async () => {
    const { router, service } = await arrive('/map?world=ro0');
    await router.navigateByUrl('/map?world=ro0&practice=chess');
    expect(service.game()).toBeNull();
  });

  it('shows a game reached by the Forward button and closes it by cleaning the address', async () => {
    const { router, service, at } = await arrive('/map?world=ro0');
    await router.navigateByUrl('/map?world=ro0&practice=radio');
    expect(service.game()).toBe('radio');
    service.close();
    await at('/map?world=ro0');
    expect(service.game()).toBeNull();
  });
});
