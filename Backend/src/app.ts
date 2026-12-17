import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import type { AppConfig } from './config.ts';
import { DevelopmentLessonController } from './controllers/DevelopmentLessonController.ts';
import { HealthController } from './controllers/HealthController.ts';
import { MapLessonController } from './controllers/MapLessonController.ts';
import type { Queryable } from './db.ts';
import { errorHandler, notFoundHandler } from './middleware/error.ts';
import { createRateLimiter, GENERAL_LIMIT, type RateLimitOptions } from './middleware/rateLimit.ts';
import { HealthRepository } from './repositories/HealthRepository.ts';
import { LessonRepository } from './repositories/LessonRepository.ts';
import { MapLessonRepository } from './repositories/MapLessonRepository.ts';
import { developmentLessonRoutes } from './routes/developmentLesson.routes.ts';
import { healthRoutes } from './routes/health.routes.ts';
import { mapRoutes } from './routes/map.routes.ts';
import { DevelopmentLessonService } from './services/DevelopmentLessonService.ts';
import { HealthService } from './services/HealthService.ts';
import { MapLessonService } from './services/MapLessonService.ts';
import type { Logger } from './utils/logger.ts';

export const API_PREFIX = '/api/v1';
export const JSON_BODY_LIMIT = '100kb';

export type AppDependencies = Readonly<{
  config: AppConfig;
  db: Queryable;
  logger: Logger;
  generalLimit?: RateLimitOptions;
}>;

/** Builds the Express application: security middleware, routers, then the 404 and error handlers. */
export function createApp({
  config,
  db,
  logger,
  generalLimit = GENERAL_LIMIT,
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
  app.use(createRateLimiter(generalLimit));
  app.use(express.json({ limit: JSON_BODY_LIMIT }));

  const health = new HealthController(new HealthService(new HealthRepository(db), logger));
  app.use(`${API_PREFIX}/health`, healthRoutes(health));
  const developmentLesson = new DevelopmentLessonController(
    new DevelopmentLessonService(new LessonRepository(db)),
  );
  app.use(`${API_PREFIX}/development-lesson`, developmentLessonRoutes(developmentLesson));
  const mapLessons = new MapLessonController(new MapLessonService(new MapLessonRepository(db)));
  app.use(`${API_PREFIX}/map`, mapRoutes(mapLessons));

  app.use(notFoundHandler);
  app.use(errorHandler(logger));
  return app;
}
