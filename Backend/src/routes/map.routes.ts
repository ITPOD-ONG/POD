import { Router } from 'express';
import type { MapLessonController } from '../controllers/MapLessonController.ts';

export function mapRoutes(lessons: MapLessonController): Router {
  const router = Router();
  router.get('/lessons', lessons.list);
  return router;
}
