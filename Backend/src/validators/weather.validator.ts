import { z } from 'zod';

// The weather route's query, and the answer of the weather source (Open-Meteo's forecast API) as far as it is read.

/** A coordinate as it arrives in a query string: plain decimal text, within ±limit degrees. */
const coordinate = (limit: number) =>
  z
    .string()
    .trim()
    .regex(/^-?\d{1,3}(\.\d{1,6})?$/, 'must be a number of degrees')
    .transform(Number)
    .pipe(z.number().min(-limit, 'is out of range').max(limit, 'is out of range'));

export const WeatherQuerySchema = z.object({ lat: coordinate(90), lon: coordinate(180) });

const seconds = z.number().int().nonnegative();

/** What is read of the source's answer: the current conditions and today's sun times, in epoch seconds. */
export const WeatherSourceSchema = z.object({
  current: z.object({
    time: seconds,
    temperature_2m: z.number().min(-100).max(70),
    weather_code: z.number().int().min(0).max(99),
    wind_speed_10m: z.number().min(0).max(500),
    wind_gusts_10m: z.number().min(0).max(500),
  }),
  daily: z.object({
    sunrise: z.array(seconds).min(1),
    sunset: z.array(seconds).min(1),
  }),
});
