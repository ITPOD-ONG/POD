import { inject } from '@angular/core';
import { Router, type RedirectFunction, type Routes, type UrlMatcher } from '@angular/router';
import {
  addressOf,
  FORMER_PROFILE_SEGMENT,
  placeAt,
  RO_ZERO_SEGMENT,
} from './core/domain/map/map-address';
import { authGuard, HOME_PATH } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { InterfaceLocaleService } from './core/services/interface-locale.service';

/** The world selection and every tab of a world (D-059): one route, so the page stays while its address changes. */
const mapPlace: UrlMatcher = (segments) =>
  placeAt(segments.map(({ path }) => path)) ? { consumed: segments } : null;

/** The map's address before D-059: `/map?world=ro0&…` was the world, `/map` the selection. The rest of the query stays. */
const formerMapAddress: RedirectFunction = ({ queryParams }) => {
  const { world, ...rest } = queryParams as Readonly<Record<string, unknown>>;
  const place = world === 'ro0' ? ({ world, tab: 'learn' } as const) : { world: null };
  return inject(Router).createUrlTree([addressOf(place)], { queryParams: rest });
};

/** The Profile tab became the Social tab (D-068): its former address leads to the new one. */
const socialTab: RedirectFunction = ({ queryParams }) =>
  inject(Router).createUrlTree([addressOf({ world: 'ro0', tab: 'social' })], { queryParams });

/** A world without a tab opens on Learn. */
const learnTab: RedirectFunction = ({ queryParams }) =>
  inject(Router).createUrlTree([addressOf({ world: 'ro0', tab: 'learn' })], { queryParams });

// Top-level routes only; every feature is lazy loaded. The app is for signed-in learners (D-039): every page except
// signing in, registering and the 404 page needs a session.
export const routes: Routes = [
  {
    path: 'login',
    canMatch: [guestGuard],
    loadChildren: () => import('./features/auth/auth.routes').then((m) => m.loginRoutes),
  },
  {
    path: 'register',
    canMatch: [guestGuard],
    loadChildren: () => import('./features/auth/auth.routes').then((m) => m.registerRoutes),
  },
  // The home page is the learning map (D-056), at its world selection: / leads to it, dropping any query string.
  { path: '', pathMatch: 'full', redirectTo: () => inject(Router).createUrlTree([HOME_PATH]) },
  { path: 'map', pathMatch: 'full', redirectTo: formerMapAddress },
  { path: RO_ZERO_SEGMENT, pathMatch: 'full', redirectTo: learnTab },
  {
    path: `${RO_ZERO_SEGMENT}/${FORMER_PROFILE_SEGMENT}`,
    pathMatch: 'full',
    redirectTo: socialTab,
  },
  // The learning map (the Design Lab prototype, ported).
  {
    matcher: mapPlace,
    canMatch: [authGuard],
    title: 'POD Design Lab · Concept A · Living Picture-Book Dragon · Opus art direction',
    loadChildren: () => import('./features/map/map.routes'),
  },
  {
    path: '**',
    // In the interface's language, like the page (D-052); the message is loaded with the page.
    title: () => {
      const locale = inject(InterfaceLocaleService).locale();
      return import('./features/not-found/not-found.component').then(
        ({ NOT_FOUND_MESSAGE }) => `404: ${NOT_FOUND_MESSAGE[locale]}`,
      );
    },
    loadChildren: () => import('./features/not-found/not-found.routes'),
  },
];
