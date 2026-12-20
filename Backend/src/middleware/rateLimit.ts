import { rateLimit, type RateLimitRequestHandler } from 'express-rate-limit';
import { sendFailure } from '../utils/response.ts';

export type RateLimitOptions = Readonly<{ windowMs: number; limit: number }>;

/** General API budget per client IP. */
export const GENERAL_LIMIT: RateLimitOptions = { windowMs: 15 * 60_000, limit: 300 };
/** Stricter budget for registration and sign-in (its size is AUTH_RATE_LIMIT in the configuration). */
export const STRICT_LIMIT: RateLimitOptions = { windowMs: 15 * 60_000, limit: 20 };

/** A rate limiter that answers in the API's failure format with 429. */
export function createRateLimiter(options: RateLimitOptions): RateLimitRequestHandler {
  return rateLimit({
    windowMs: options.windowMs,
    limit: options.limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, res) => {
      sendFailure(res, 429, 'Too many requests, please try again later');
    },
  });
}
