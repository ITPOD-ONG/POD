import type { RequestHandler } from 'express';
import { validated } from '../middleware/validate.ts';
import type { WeatherService } from '../services/WeatherService.ts';
import { sendSuccess } from '../utils/response.ts';
import { WeatherQuerySchema } from '../validators/weather.validator.ts';

export const weatherSchemas = { query: WeatherQuerySchema };

export class WeatherController {
  readonly #service: Pick<WeatherService, 'read'>;

  constructor(service: Pick<WeatherService, 'read'>) {
    this.#service = service;
  }

  readonly current: RequestHandler = async (_req, res) => {
    const { query } = validated(res, weatherSchemas);
    // The answer is for a place, not for an account: it may not be kept by anything between the API and the app.
    res.setHeader('Cache-Control', 'private, no-store');
    sendSuccess(res, await this.#service.read(query.lat, query.lon));
  };
}
