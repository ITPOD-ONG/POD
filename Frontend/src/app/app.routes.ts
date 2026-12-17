import { inject } from '@angular/core';
import { Router, type Routes } from '@angular/router';
import { localeGuard } from './core/guards/locale.guard';

export const APP_TITLE = 'POD development foundation';

// Top-level routes only; every feature is lazy loaded.
export const routes: Routes = [
  // The former app redirected / to /hu, dropping any query string.
  { path: '', pathMatch: 'full', redirectTo: () => inject(Router).createUrlTree(['/hu']) },
  {
    path: ':locale',
    canMatch: [localeGuard],
    title: APP_TITLE,
    loadChildren: () => import('./features/development/development.routes'),
  },
  {
    path: '**',
    title: '404: This page could not be found.',
    loadChildren: () => import('./features/not-found/not-found.routes'),
  },
];
