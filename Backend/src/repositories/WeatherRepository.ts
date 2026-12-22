import { WeatherSourceSchema } from '../validators/weather.validator.ts';

/** The weather at a place now: a WMO weather code, °C, km/h, and today's sun times and the observation in epoch seconds. */
export type WeatherReading = Readonly<{
  code: number;
  tempC: number;
  windKmh: number;
  gustKmh: number;
  sunrise: number;
  sunset: number;
  observedAt: number;
}>;

export type Fetch = typeof fetch;

/** How long the weather source may take to answer. */
export const WEATHER_TIMEOUT_MS = 5000;

/**
 * Reads the current weather from the weather source (Open-Meteo's forecast API, D-044): the one place that talks to
 * it. Only a latitude and a longitude are sent: nothing about the account, the session or the learner's device.
 */
export class WeatherRepository {
  readonly #url: string;
  readonly #fetch: Fetch;

  constructor(url: string, fetcher: Fetch) {
    this.#url = url;
    this.#fetch = fetcher;
  }

  /** The reading for a place, or an error when the source does not answer with one in time. */
  async current(lat: number, lon: number): Promise<WeatherReading> {
    const url = new URL(this.#url);
    url.search = new URLSearchParams({
      latitude: String(lat),
      longitude: String(lon),
      current: 'temperature_2m,weather_code,wind_speed_10m,wind_gusts_10m',
      daily: 'sunrise,sunset',
      wind_speed_unit: 'kmh',
      timeformat: 'unixtime',
      // The place's own time zone: "today" is its date there, so the sun times are today's at the place.
      timezone: 'auto',
      forecast_days: '1',
    }).toString();
    const response = await this.#fetch(url, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(WEATHER_TIMEOUT_MS),
    });
    // The messages name no place: they are logged.
    if (!response.ok) throw new Error(`The weather source answered ${String(response.status)}`);
    const parsed = WeatherSourceSchema.safeParse(await response.json());
    if (!parsed.success) throw new Error('The weather source sent an unexpected answer');
    const { current, daily } = parsed.data;
    return {
      code: current.weather_code,
      tempC: current.temperature_2m,
      windKmh: current.wind_speed_10m,
      gustKmh: current.wind_gusts_10m,
      sunrise: daily.sunrise[0] ?? 0,
      sunset: daily.sunset[0] ?? 0,
      observedAt: current.time,
    };
  }
}
