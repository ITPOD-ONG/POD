import type { RequestHandler } from 'express';
import { HttpError } from '../utils/httpError.ts';

export const CROSS_SITE_MESSAGE = 'Requests from other sites are not accepted';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Cross-site request forgery defence for the cookie session, in addition to SameSite=Strict: a request that changes
 * something must come from the app's own origin or from a configured origin. Browsers send Origin with every such
 * request; a client that sends none (a script, a test) holds no browser cookie to abuse.
 */
export function sameOrigin(allowedOrigins: readonly string[]): RequestHandler {
  const allowed = new Set(allowedOrigins);
  return (req, _res, next) => {
    if (SAFE_METHODS.has(req.method)) {
      next();
      return;
    }
    const origin = req.get('origin');
    if (origin !== undefined && !allowed.has(origin)) {
      let host: string | null = null;
      try {
        host = new URL(origin).host;
      } catch {
        // "null" and other opaque origins are not the app.
      }
      if (host === null || host !== req.get('host')) throw new HttpError(403, CROSS_SITE_MESSAGE);
    }
    next();
  };
}
