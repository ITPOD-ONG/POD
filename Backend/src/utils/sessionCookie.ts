import { createHash, randomBytes } from 'node:crypto';
import type { Request, Response } from 'express';
import type { AppConfig } from '../config.ts';

// The session cookie. It holds an opaque random token; the database holds only the token's SHA-256. JavaScript cannot
// read it (HttpOnly), it is sent only with the API's own requests (Path) and never with a request another site
// started (SameSite=Strict), and in production only over HTTPS (Secure).

export const SESSION_COOKIE = 'pod_session';
export const SESSION_COOKIE_PATH = '/api';
const TOKEN_BYTES = 32;
const TOKEN_FORMAT = /^[A-Za-z0-9_-]{43}$/;

export const newSessionToken = (): string => randomBytes(TOKEN_BYTES).toString('base64url');

export const hashSessionToken = (token: string): string =>
  createHash('sha256').update(token).digest('hex');

/** The session token of the request, or null when the cookie is missing or is not a token. */
export function readSessionToken(req: Pick<Request, 'headers'>): string | null {
  const header = req.headers.cookie;
  if (!header) return null;
  for (const part of header.split(';')) {
    const at = part.indexOf('=');
    if (at < 0 || part.slice(0, at).trim() !== SESSION_COOKIE) continue;
    const value = part.slice(at + 1).trim();
    return TOKEN_FORMAT.test(value) ? value : null;
  }
  return null;
}

type CookieConfig = Pick<AppConfig, 'env'>;

const baseOptions = (config: CookieConfig) =>
  ({
    httpOnly: true,
    sameSite: 'strict',
    secure: config.env === 'production',
    path: SESSION_COOKIE_PATH,
  }) as const;

export function setSessionCookie(
  res: Response,
  token: string,
  expiresAt: Date,
  config: CookieConfig,
): void {
  res.cookie(SESSION_COOKIE, token, { ...baseOptions(config), expires: expiresAt });
}

export function clearSessionCookie(res: Response, config: CookieConfig): void {
  res.clearCookie(SESSION_COOKIE, baseOptions(config));
}
