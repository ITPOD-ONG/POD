import { inject } from '@angular/core';
import { Router, type CanMatchFn, type UrlTree } from '@angular/router';
import { WORLDS_PATH } from '../domain/map/map-address';
import { AuthService } from '../services/auth.service';
import { ProgressSyncService } from '../services/progress-sync.service';

export const LOGIN_PATH = '/login';
/** Where a signed-in learner lands when no page was asked for: the learning map's world selection. */
export const HOME_PATH = WORLDS_PATH;

/**
 * The address to come back to after signing in: a path inside the app, or null. Anything that could leave the app
 * (another origin, "//host", a backslash) and the sign-in pages themselves are refused.
 */
export function safeReturnUrl(value: string | null | undefined): string | null {
  if (!value?.startsWith('/') || value.startsWith('//') || value.includes('\\')) return null;
  if (/^\/(login|register)([/?#]|$)/.test(value)) return null;
  return value;
}

/** The sign-in page, remembering the page that was asked for (the site root asks for none). */
export function loginRedirect(router: Router, requested: string | null): UrlTree {
  const root = requested?.split(/[?#]/)[0] === '/';
  const returnUrl = root ? null : safeReturnUrl(requested);
  return router.createUrlTree([LOGIN_PATH], returnUrl ? { queryParams: { returnUrl } } : {});
}

/**
 * Admits signed-in learners only; everyone else goes to the sign-in page. Before the page opens, the progress the
 * account saved is brought to this device.
 */
export const authGuard: CanMatchFn = async () => {
  const auth = inject(AuthService);
  const sync = inject(ProgressSyncService);
  const router = inject(Router);
  const requested = router.currentNavigation()?.extractedUrl.toString() ?? null;
  const user = (await auth.restore()) ? auth.user() : null;
  if (!user) return loginRedirect(router, requested);
  await sync.hydrate(user.id);
  return true;
};
