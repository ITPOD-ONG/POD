import { Router } from 'express';
import type { DevelopmentLessonController } from '../controllers/DevelopmentLessonController.ts';

export function developmentLessonRoutes(controller: DevelopmentLessonController): Router {
  const router = Router();
  router.get('/', controller.get);
  return router;
}
