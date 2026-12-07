export type WeatherKind = "clear" | "cloudy" | "rain" | "snow";

export type WeatherSnapshot = {
  kind: WeatherKind;
  temperatureCelsius: number;
  source: "simulated" | "live";
  observedAt: string;
};

export interface WeatherProvider {
  getWeather(regionId: string, now?: Date): Promise<WeatherSnapshot>;
}

function hash(value: string): number {
  let result = 2166136261;
  for (const character of value) {
    result ^= character.charCodeAt(0);
    result = Math.imul(result, 16777619);
  }
  return result >>> 0;
}

export class SimulatedWeatherProvider implements WeatherProvider {
  async getWeather(regionId: string, now = new Date()): Promise<WeatherSnapshot> {
    const day = now.toISOString().slice(0, 10);
    const value = hash(`${regionId}:${day}`);
    const kinds: WeatherKind[] = ["clear", "cloudy", "rain", "snow"];
    return {
      kind: kinds[value % kinds.length] ?? "clear",
      temperatureCelsius: -2 + (value % 29),
      source: "simulated",
      observedAt: `${day}T12:00:00.000Z`,
    };
  }
}
