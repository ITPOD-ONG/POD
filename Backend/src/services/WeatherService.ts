import type { WeatherReading, WeatherRepository } from '../repositories/WeatherRepository.ts';
import { HttpError } from '../utils/httpError.ts';
import type { Logger } from '../utils/logger.ts';

export const WEATHER_UNAVAILABLE_MESSAGE = 'The weather is not available';
/** A reading answers every request for its cell this long (the source renews its own every 15 minutes). */
export const WEATHER_CACHE_MS = 10 * 60_000;
/** When the source cannot be reached, a reading up to this old is still given. */
export const WEATHER_STALE_MS = 60 * 60_000;
/** The most cells kept; the oldest goes first. */
export const WEATHER_CACHE_CELLS = 2000;

/**
 * A coordinate rounded to a tenth of a degree (about 8 to 11 km): the weather is read for the cell, never for the
 * exact position, so neither the source nor this service's memory holds where a learner is (D-044).
 */
export const coarse = (degrees: number): number => Math.round(degrees * 10) / 10 + 0;

/** The reading and the cell it is for. */
export type WeatherPayload = WeatherReading & Readonly<{ lat: number; lon: number }>;

type Kept = Readonly<{ reading: WeatherReading; at: number }>;

/**
 * The real weather at a place, for the map's atmosphere only (D-024: it never changes a learning rule). Readings are
 * kept per cell in memory and shared by everyone who asks for that cell; nothing is stored about who asked.
 */
export class WeatherService {
  readonly #repository: Pick<WeatherRepository, 'current'>;
  readonly #logger: Logger;
  readonly #now: () => number;
  readonly #cells = new Map<string, Kept>();
  readonly #reading = new Map<string, Promise<WeatherReading>>();

  constructor(
    repository: Pick<WeatherRepository, 'current'>,
    logger: Logger,
    now: () => number = Date.now,
  ) {
    this.#repository = repository;
    this.#logger = logger;
    this.#now = now;
  }

  /** The weather of the cell around a place; 503 when the source cannot give it and nothing recent is kept. */
  async read(lat: number, lon: number): Promise<WeatherPayload> {
    const cell = { lat: coarse(lat), lon: coarse(lon) };
    const key = `${String(cell.lat)},${String(cell.lon)}`;
    const kept = this.#cells.get(key);
    if (kept && this.#now() - kept.at < WEATHER_CACHE_MS) return { ...cell, ...kept.reading };
    try {
      return { ...cell, ...(await this.#fetch(key, cell.lat, cell.lon)) };
    } catch (error) {
      this.#logger.warn('weather.unavailable', {
        detail: error instanceof Error ? error.message : 'unknown',
      });
      if (kept && this.#now() - kept.at < WEATHER_STALE_MS) return { ...cell, ...kept.reading };
      throw new HttpError(503, WEATHER_UNAVAILABLE_MESSAGE);
    }
  }

  /** One request to the source per cell at a time: those who ask meanwhile wait for the same answer. */
  #fetch(key: string, lat: number, lon: number): Promise<WeatherReading> {
    const under = this.#reading.get(key);
    if (under) return under;
    const request = this.#repository
      .current(lat, lon)
      .then((reading) => {
        this.#cells.delete(key);
        this.#cells.set(key, { reading, at: this.#now() });
        const oldest = this.#cells.keys().next();
        if (this.#cells.size > WEATHER_CACHE_CELLS && !oldest.done)
          this.#cells.delete(oldest.value);
        return reading;
      })
      .finally(() => {
        this.#reading.delete(key);
      });
    this.#reading.set(key, request);
    return request;
  }
}
