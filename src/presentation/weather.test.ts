import { describe, expect, it } from "vitest";
import { SimulatedWeatherProvider } from "./weather";

describe("simulated weather", () => {
  it("is deterministic for a region and day", async () => {
    const provider = new SimulatedWeatherProvider();
    const date = new Date("2026-12-07T08:00:00Z");
    expect(await provider.getWeather("ro_zero_village", date)).toEqual(
      await provider.getWeather("ro_zero_village", new Date("2026-12-07T22:00:00Z")),
    );
  });
});
