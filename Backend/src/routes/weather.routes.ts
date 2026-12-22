import { Router } from 'express';
import { weatherSchemas, type WeatherController } from '../controllers/WeatherController.ts';
import { validate } from '../middleware/validate.ts';

/** Mounted behind requireAuth: the real weather at ?lat=&lon=, for the map's atmosphere. */
export function weatherRoutes(weather: WeatherController): Router {
  const router = Router();
  router.get('/', validate(weatherSchemas), weather.current);
  return router;
}
