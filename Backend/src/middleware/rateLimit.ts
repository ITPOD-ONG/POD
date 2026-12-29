import { ipKeyGenerator, rateLimit, type RateLimitRequestHandler } from 'express-rate-limit';
import { sendFailure } from '../utils/response.ts';
import { edgeClientIp } from './edgeOnly.ts';

export type RateLimitOptions = Readonly<{ windowMs: number; limit: number }>;

/** General API budget per client IP (its size is API_RATE_LIMIT in the configuration). */
export const GENERAL_LIMIT: RateLimitOptions = { windowMs: 15 * 60_000, limit: 300 };
/** Stricter budget for registration and sign-in (its size is AUTH_RATE_LIMIT in the configuration). */
export const STRICT_LIMIT: RateLimitOptions = { windowMs: 15 * 60_000, limit: 20 };

/**
 * A rate limiter that answers in the API's failure format with 429. A client is the browser's address: the one the
 * edge reported when the request came through it (edgeOnly), otherwise the connection's own (with TRUST_PROXY).
 * `behindEdge` is true where the edge's secret is configured: there the forwarding headers of the hosts in between
 * are not used, so the library's check of them is off.
 */
export function createRateLimiter(
  options: RateLimitOptions,
  behindEdge = false,
): RateLimitRequestHandler {
  return rateLimit({
    windowMs: options.windowMs,
    limit: options.limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    keyGenerator: (req, res) => {
      const ip = edgeClientIp(res) ?? req.ip;
      return ip ? ipKeyGenerator(ip) : 'unknown';
    },
    ...(behindEdge ? { validate: { xForwardedForHeader: false, trustProxy: false } } : {}),
    handler: (_req, res) => {
      sendFailure(res, 429, 'Too many requests, please try again later');
    },
  });
}
