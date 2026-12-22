import type { RequestHandler } from 'express';
import { currentUser } from '../middleware/requireAuth.ts';
import { validated } from '../middleware/validate.ts';
import type { ProgressService } from '../services/ProgressService.ts';
import { sendSuccess } from '../utils/response.ts';
import { ProgressBodySchema, ProgressParamsSchema } from '../validators/progress.validator.ts';

export const loadProgressSchemas = { params: ProgressParamsSchema };
export const saveProgressSchemas = { params: ProgressParamsSchema, body: ProgressBodySchema };

export class ProgressController {
  readonly #service: Pick<ProgressService, 'load' | 'save'>;

  constructor(service: Pick<ProgressService, 'load' | 'save'>) {
    this.#service = service;
  }

  readonly load: RequestHandler = async (_req, res) => {
    const { params } = validated(res, loadProgressSchemas);
    sendSuccess(res, await this.#service.load(currentUser(res).id, params.scope));
  };

  readonly save: RequestHandler = async (_req, res) => {
    const { params, body } = validated(res, saveProgressSchemas);
    sendSuccess(
      res,
      await this.#service.save(
        currentUser(res).id,
        params.scope,
        body.state,
        body.baseRevision ?? null,
      ),
    );
  };
}
