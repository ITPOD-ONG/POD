import { HttpErrorResponse, type HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { loginRedirect } from '../guards/auth.guard';
import { API_BASE_URL } from '../services/api.service';
import { AuthService } from '../services/auth.service';

/**
 * A 401 from the API while signed in means the session ended (it expired, or the account was signed out or deleted
 * elsewhere): the app signs out and shows the sign-in page, which returns to the same page afterwards. The
 * authentication requests themselves answer 401 for their own reasons (a wrong password, no session yet) and are
 * left to their callers.
 */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const authUrl = `${inject(API_BASE_URL)}/auth/`;
  return next(request).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        !request.url.startsWith(authUrl) &&
        auth.signedIn()
      ) {
        auth.expire();
        void router.navigateByUrl(loginRedirect(router, router.url));
      }
      return throwError(() => error);
    }),
  );
};
