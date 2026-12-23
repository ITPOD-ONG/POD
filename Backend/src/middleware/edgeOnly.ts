import { createHash, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';
import type { RequestHandler, Response } from 'express';
import { HttpError } from '../utils/httpError.ts';

/** The header the edge (Edge/) adds to every request it passes on. */
export const EDGE_SECRET_HEADER = 'x-origin-secret';
/** The header in which the edge names the address of the browser it answers for. */
export const EDGE_CLIENT_IP_HEADER = 'x-client-ip';
export const EDGE_ONLY_MESSAGE = 'This address does not answer direct requests';

const CLIENT_IP = Symbol('clientIp');
type WithClientIp = Response & { locals: { [CLIENT_IP]?: string } };

// Compared as digests: equal lengths for timingSafeEqual, whatever was sent.
const digest = (value: string): Buffer => createHash('sha256').update(value).digest();

/**
 * Behind the edge (D-053) the API's own address is public too, so a request must prove that it came through the edge:
 * it carries the secret both sides were given. Anything else is refused before it costs a query, except the paths in
 * `open` (the health check, which the platform itself asks for). The edge also says which browser it answers for,
 * and only then is that believed: `edgeClientIp` gives it to the rate limiter.
 *
 * With no secret configured (development, tests) every request passes and no header is believed.
 */
export function edgeOnly(secret: string | null, open: readonly string[] = []): RequestHandler {
  if (secret === null)
    return (_req, _res, next) => {
      next();
    };
  const expected = digest(secret);
  const openPaths = new Set(open);
  return (req, res, next) => {
    const sent = req.get(EDGE_SECRET_HEADER);
    if (sent !== undefined && timingSafeEqual(digest(sent), expected)) {
      const ip = req.get(EDGE_CLIENT_IP_HEADER);
      if (ip !== undefined && isIP(ip) !== 0) (res as WithClientIp).locals[CLIENT_IP] = ip;
      next();
      return;
    }
    if (openPaths.has(req.path) && (req.method === 'GET' || req.method === 'HEAD')) {
      next();
      return;
    }
    throw new HttpError(403, EDGE_ONLY_MESSAGE);
  };
}

/** The browser's address as the edge reported it; undefined when the request did not come through the edge. */
export function edgeClientIp(res: Response): string | undefined {
  return (res as WithClientIp).locals[CLIENT_IP];
}
