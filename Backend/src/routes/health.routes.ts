import { Router } from 'express';
import type { HealthController } from '../controllers/HealthController.ts';

export function healthRoutes(controller: HealthController): Router {
  const router = Router();
  router.get('/', controller.get);
  return router;
}
