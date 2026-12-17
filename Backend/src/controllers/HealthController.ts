import type { RequestHandler } from 'express';
import type { HealthService } from '../services/HealthService.ts';
import { sendSuccess } from '../utils/response.ts';

export class HealthController {
  readonly #service: Pick<HealthService, 'check'>;

  constructor(service: Pick<HealthService, 'check'>) {
    this.#service = service;
  }

  readonly get: RequestHandler = async (_req, res) => {
    sendSuccess(res, await this.#service.check());
  };
}
