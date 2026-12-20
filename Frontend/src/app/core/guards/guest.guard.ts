import { inject } from '@angular/core';
import { Router, type CanMatchFn } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { HOME_PATH, safeReturnUrl } from './auth.guard';

/** The sign-in and registration pages are for visitors: a signed-in learner goes on to the page they wanted. */
export const guestGuard: CanMatchFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!(await auth.restore())) return true;
  const returnUrl = router.currentNavigation()?.extractedUrl.queryParamMap.get('returnUrl');
  return router.parseUrl(safeReturnUrl(returnUrl) ?? HOME_PATH);
};
