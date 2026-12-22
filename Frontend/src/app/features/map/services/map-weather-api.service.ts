import { inject, Injectable } from '@angular/core';
import type { Observable } from 'rxjs';
import { z } from 'zod';
import type { LiveReading, Place } from '../../../core/domain/map/weather';
import { ApiService } from '../../../core/services/api.service';

const seconds = z.number().int().nonnegative();

const WeatherPayloadSchema = z.object({
  code: z.number().int().min(0).max(99),
  tempC: z.number(),
  windKmh: z.number().min(0),
  gustKmh: z.number().min(0),
  sunrise: seconds,
  sunset: seconds,
  observedAt: seconds,
});

/**
 * The real weather at a place (D-044), from the POD API, which reads it from the weather source: the learner's
 * browser never talks to that source itself. `place` is already rounded (coarse()).
 */
@Injectable({ providedIn: 'root' })
export class MapWeatherApiService {
  readonly #api = inject(ApiService);

  read(place: Place): Observable<LiveReading> {
    return this.#api.get(
      `/weather?lat=${String(place.lat)}&lon=${String(place.lon)}`,
      WeatherPayloadSchema,
    );
  }
}
