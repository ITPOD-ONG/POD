import type { RequestHandler } from 'express';
import type { DevelopmentLessonService } from '../services/DevelopmentLessonService.ts';
import { sendSuccess } from '../utils/response.ts';

export class DevelopmentLessonController {
  readonly #service: Pick<DevelopmentLessonService, 'get'>;

  constructor(service: Pick<DevelopmentLessonService, 'get'>) {
    this.#service = service;
  }

  readonly get: RequestHandler = async (_req, res) => {
    sendSuccess(res, await this.#service.get());
  };
}
