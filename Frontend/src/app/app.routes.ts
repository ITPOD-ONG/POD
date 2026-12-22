import { inject } from '@angular/core';
import { Router, type Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { localeGuard } from './core/guards/locale.guard';
import { InterfaceLocaleService } from './core/services/interface-locale.service';

export const APP_TITLE = 'POD development foundation';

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
  // The former app redirected / to /hu, dropping any query string.
  { path: '', pathMatch: 'full', redirectTo: () => inject(Router).createUrlTree(['/hu']) },
  // The learning map (the Design Lab prototype, ported). Declared before :locale, which would otherwise match it.
  {
    path: 'map',
    canMatch: [authGuard],
    title: 'POD Design Lab · Concept A · Living Picture-Book Dragon · Opus art direction',
    loadChildren: () => import('./features/map/map.routes'),
  },
  {
    path: ':locale',
    canMatch: [localeGuard, authGuard],
    title: APP_TITLE,
    loadChildren: () => import('./features/development/development.routes'),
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
