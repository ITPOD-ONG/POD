import type { RequestHandler } from 'express';
import type { MapLessonService } from '../services/MapLessonService.ts';
import { sendSuccess } from '../utils/response.ts';

export class MapLessonController {
  readonly #service: Pick<MapLessonService, 'list'>;

  constructor(service: Pick<MapLessonService, 'list'>) {
    this.#service = service;
  }

  readonly list: RequestHandler = async (_req, res) => {
    sendSuccess(res, await this.#service.list());
  };
}
