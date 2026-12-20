import { Router } from 'express';
import {
  loadProgressSchemas,
  saveProgressSchemas,
  type ProgressController,
} from '../controllers/ProgressController.ts';
import { validate } from '../middleware/validate.ts';

/** Mounted behind requireAuth: every route works on the signed-in account's own progress. */
export function progressRoutes(progress: ProgressController): Router {
  const router = Router();
  router.get('/:scope', validate(loadProgressSchemas), progress.load);
  router.put('/:scope', validate(saveProgressSchemas), progress.save);
  return router;
}
