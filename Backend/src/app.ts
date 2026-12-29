import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import type { AppConfig } from './config.ts';
import { AuthController } from './controllers/AuthController.ts';
import { DevelopmentLessonController } from './controllers/DevelopmentLessonController.ts';
import { HealthController } from './controllers/HealthController.ts';
import { MapLessonController } from './controllers/MapLessonController.ts';
import { ProgressController } from './controllers/ProgressController.ts';
import { WeatherController } from './controllers/WeatherController.ts';
import type { Queryable } from './db.ts';
import { edgeOnly } from './middleware/edgeOnly.ts';
import { errorHandler, notFoundHandler } from './middleware/error.ts';
import {
  createRateLimiter,
  GENERAL_LIMIT,
  STRICT_LIMIT,
  type RateLimitOptions,
} from './middleware/rateLimit.ts';
import { requireAuth } from './middleware/requireAuth.ts';
import { sameOrigin } from './middleware/sameOrigin.ts';
import { HealthRepository } from './repositories/HealthRepository.ts';
import { LessonRepository } from './repositories/LessonRepository.ts';
import { MapLessonRepository } from './repositories/MapLessonRepository.ts';
import { ProgressRepository } from './repositories/ProgressRepository.ts';
import { SessionRepository } from './repositories/SessionRepository.ts';
import { UserRepository } from './repositories/UserRepository.ts';
import { WeatherRepository, type Fetch } from './repositories/WeatherRepository.ts';
import { authRoutes } from './routes/auth.routes.ts';
import { developmentLessonRoutes } from './routes/developmentLesson.routes.ts';
import { healthRoutes } from './routes/health.routes.ts';
import { mapRoutes } from './routes/map.routes.ts';
import { progressRoutes } from './routes/progress.routes.ts';
import { weatherRoutes } from './routes/weather.routes.ts';
import { AuthService } from './services/AuthService.ts';
import { DevelopmentLessonService } from './services/DevelopmentLessonService.ts';
import { HealthService } from './services/HealthService.ts';
import { MapLessonService } from './services/MapLessonService.ts';
import { DEFAULT_PASSWORD_COST, PasswordService } from './services/PasswordService.ts';
import { ProgressService } from './services/ProgressService.ts';
import { WeatherService } from './services/WeatherService.ts';
import type { Logger } from './utils/logger.ts';

export const API_PREFIX = '/api/v1';
export const JSON_BODY_LIMIT = '100kb';

export type AppDependencies = Readonly<{
  config: AppConfig;
  db: Queryable;
  logger: Logger;
  /** The budget of all requests; by default the general window with the configured size. */
  generalLimit?: RateLimitOptions;
  /** The budget of registration and sign-in; by default the strict window with the configured size. */
  authLimit?: RateLimitOptions;
  /** log2 of scrypt's N for password hashes; tests pass a small one. */
  passwordCost?: number;
  /** How the weather source is asked; tests pass their own, so none of them leaves the machine. */
  fetch?: Fetch;
}>;

/** Builds the Express application: security middleware, routers, then the 404 and error handlers. */
export function createApp({
  config,
  db,
  logger,
  generalLimit = { ...GENERAL_LIMIT, limit: config.apiRateLimit },
  authLimit = { ...STRICT_LIMIT, limit: config.authRateLimit },
  passwordCost = DEFAULT_PASSWORD_COST,
  fetch: fetcher = globalThis.fetch,
}: AppDependencies): Express {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy);

  app.use(helmet());
  app.use(
    cors({
      origin: [...config.corsOrigins],
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      maxAge: 600,
    }),
  );
  // Behind the edge (D-053) only what the edge passed on is answered; the platform's own health check stays open.
  const behindEdge = config.originSecret !== null;
  app.use(edgeOnly(config.originSecret, [`${API_PREFIX}/health`]));
  app.use(createRateLimiter(generalLimit, behindEdge));
  app.use(sameOrigin(config.corsOrigins));
  app.use(express.json({ limit: JSON_BODY_LIMIT }));

  const authService = new AuthService(
    new UserRepository(db),
    new SessionRepository(db),
    new PasswordService(passwordCost),
    config.sessionTtlDays,
  );
  // Everything except the health check and signing in needs a session.
  const authenticated = requireAuth(authService, config);

  const health = new HealthController(new HealthService(new HealthRepository(db), logger));
  app.use(`${API_PREFIX}/health`, healthRoutes(health));
  const developmentLesson = new DevelopmentLessonController(
    new DevelopmentLessonService(new LessonRepository(db)),
  );
  app.use(
    `${API_PREFIX}/auth`,
    authRoutes(
      new AuthController(authService, config),
      createRateLimiter(authLimit, behindEdge),
      authenticated,
    ),
  );
  app.use(
    `${API_PREFIX}/development-lesson`,
    authenticated,
    developmentLessonRoutes(developmentLesson),
  );
  const mapLessons = new MapLessonController(new MapLessonService(new MapLessonRepository(db)));
  app.use(`${API_PREFIX}/map`, authenticated, mapRoutes(mapLessons));
  const progress = new ProgressController(new ProgressService(new ProgressRepository(db)));
  app.use(`${API_PREFIX}/progress`, authenticated, progressRoutes(progress));
  const weather = new WeatherController(
    new WeatherService(new WeatherRepository(config.weatherApiUrl, fetcher), logger),
  );
  app.use(`${API_PREFIX}/weather`, authenticated, weatherRoutes(weather));

  app.use(notFoundHandler);
  app.use(errorHandler(logger));
  return app;
}
