import type { RequestHandler, Response } from 'express';
import type { AppConfig } from '../config.ts';
import type { AuthService, PublicUser } from '../services/AuthService.ts';
import { HttpError } from '../utils/httpError.ts';
import { clearSessionCookie, readSessionToken, setSessionCookie } from '../utils/sessionCookie.ts';

export const AUTH_REQUIRED_MESSAGE = 'Sign in to continue';

const USER = Symbol('user');
type WithUser = Response & { locals: { [USER]?: PublicUser } };

/**
 * Admits only requests with a valid session and makes its user available through `currentUser(res)`. Anything else
 * is a 401; a cookie that no longer names a session is cleared.
 */
export function requireAuth(
  auth: Pick<AuthService, 'authenticate'>,
  config: Pick<AppConfig, 'env'>,
): RequestHandler {
  return async (req, res, next) => {
    const token = readSessionToken(req);
    if (!token) throw new HttpError(401, AUTH_REQUIRED_MESSAGE);
    const session = await auth.authenticate(token);
    if (!session) {
      clearSessionCookie(res, config);
      throw new HttpError(401, AUTH_REQUIRED_MESSAGE);
    }
    if (session.renewedUntil) setSessionCookie(res, token, session.renewedUntil, config);
    (res as WithUser).locals[USER] = session.user;
    next();
  };
}

/** The signed-in user of a request that passed requireAuth. */
export function currentUser(res: Response): PublicUser {
  const user = (res as WithUser).locals[USER];
  if (!user) throw new Error('currentUser() called without the requireAuth middleware');
  return user;
}
