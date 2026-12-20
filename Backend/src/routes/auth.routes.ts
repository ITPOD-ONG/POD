import { Router, type RequestHandler } from 'express';
import {
  loginSchemas,
  registerSchemas,
  type AuthController,
} from '../controllers/AuthController.ts';
import { validate } from '../middleware/validate.ts';

/**
 * `attemptLimit` is the strict budget shared by registration and sign-in (password guessing, account creation);
 * `authenticated` admits only signed-in requests.
 */
export function authRoutes(
  auth: AuthController,
  attemptLimit: RequestHandler,
  authenticated: RequestHandler,
): Router {
  const router = Router();
  router.post('/register', attemptLimit, validate(registerSchemas), auth.register);
  router.post('/login', attemptLimit, validate(loginSchemas), auth.login);
  router.post('/logout', auth.logout);
  router.get('/me', authenticated, auth.me);
  router.delete('/account', authenticated, auth.deleteAccount);
  return router;
}
