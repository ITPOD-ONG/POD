import type { RequestHandler } from 'express';
import type { AppConfig } from '../config.ts';
import { currentUser } from '../middleware/requireAuth.ts';
import { validated } from '../middleware/validate.ts';
import type { AuthService } from '../services/AuthService.ts';
import { sendSuccess } from '../utils/response.ts';
import { clearSessionCookie, readSessionToken, setSessionCookie } from '../utils/sessionCookie.ts';
import { LoginSchema, RegisterSchema } from '../validators/auth.validator.ts';

export const registerSchemas = { body: RegisterSchema };
export const loginSchemas = { body: LoginSchema };

type Service = Pick<AuthService, 'register' | 'login' | 'logout' | 'deleteAccount'>;

export class AuthController {
  readonly #service: Service;
  readonly #config: Pick<AppConfig, 'env'>;

  constructor(service: Service, config: Pick<AppConfig, 'env'>) {
    this.#service = service;
    this.#config = config;
  }

  readonly register: RequestHandler = async (_req, res) => {
    const { body } = validated(res, registerSchemas);
    const { user, token, expiresAt } = await this.#service.register(body);
    setSessionCookie(res, token, expiresAt, this.#config);
    sendSuccess(res, { user }, 201);
  };

  readonly login: RequestHandler = async (_req, res) => {
    const { body } = validated(res, loginSchemas);
    const { user, token, expiresAt } = await this.#service.login(body);
    setSessionCookie(res, token, expiresAt, this.#config);
    sendSuccess(res, { user });
  };

  /** Signing out always succeeds, with or without a session. */
  readonly logout: RequestHandler = async (req, res) => {
    const token = readSessionToken(req);
    if (token) await this.#service.logout(token);
    clearSessionCookie(res, this.#config);
    sendSuccess(res, {});
  };

  readonly me: RequestHandler = (_req, res) => {
    sendSuccess(res, { user: currentUser(res) });
  };

  readonly deleteAccount: RequestHandler = async (_req, res) => {
    await this.#service.deleteAccount(currentUser(res).id);
    clearSessionCookie(res, this.#config);
    sendSuccess(res, {});
  };
}
