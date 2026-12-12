# POD weather system: prototype notes

**Status:** Design Lab prototype. It uses simulated weather only and makes **zero network requests**.
Nothing here is approved. Live weather needs privacy, legal and licensing sign-off recorded in `DECISIONS.md`.

## What the prototype does

- `shared/weather.js` contains:
  - a replaceable `WeatherProvider` interface: `get({ city, now }) → Promise<WeatherSnapshot>`
  - `SimulatedProvider`: deterministic results by city, date and 3-hour block, weighted by season
  - `OpenMeteoProvider`: prepared but constructed with `allowNetwork = false`, so it rejects before any request is made
  - `createWeatherService`
- `createWeatherService` provides:
  - Auto and manual modes, with a manual condition and a season override.
  - An opt-in live flag and a manually selected city.
  - A 30-minute cache TTL, a 3-hour stale limit and refresh when the page becomes visible.
  - A synchronous `current()`, so rendering never waits for the network.
  - Fallbacks:
    - live → cached live (if under 3 h old) → simulated
    - status `fallback` with a reason: `disabled`, `offline`, `timeout`, `network`, `http`, `invalid`
- The UI always labels the source: **Simulated**, **Live** or **Manual**.
  - When live fails it shows "Simulated · live unavailable".
  - Weather is decoration only. It never blocks learning, never changes XP and never gates content.
- Sunrise and sunset are estimated locally from the selected city (about ±15 min) to drive dawn, day, dusk and night.
- Weather states: sunny, cloudy, rain, snow, wind, fog and storm, plus four seasons.
  - Storm lightning is a slow, low-contrast glow on the horizon with no flashes.
  - Characters get weather gear as extra layers that never replace the chosen look or job outfit:
    - rain and storm: umbrella, open raincoat, rain boots
    - snow: beanie (only if no hat is worn), scarf, mittens
    - wind: fluttering scarf

## Open-Meteo: candidate provider (needs review before use)

Points to verify against Open-Meteo's current terms and pricing before any decision:

- **Licensing.** The free public API is offered for non-commercial use. Commercial use, which POD with sponsors may count as, needs a paid API plan with an API key. The data is published under CC BY 4.0, which requires visible attribution in the app.
- **Limits.** The free tier has fair-use rate limits. Central caching per city (30 min) keeps POD far below them.
- **Endpoint shape (prepared, not called).** `/v1/forecast?latitude&longitude&current=temperature_2m,weather_code,wind_speed_10m,is_day&daily=sunrise,sunset&timezone=auto&forecast_days=1`. Weather codes follow WMO interpretation codes and are mapped in `fromWmo()`.

## Privacy rules for a future live sync

1. Opt-in only, default off. The learner picks a city by hand: no GPS, no Geolocation API, no IP-based location.
2. Send only public city-centre coordinates rounded to 2 decimals. Never store or send the learner's position.
3. **Preferred:** call a POD backend proxy, not the provider from the browser. Benefits:
   - the provider never sees learner IP addresses
   - the API key stays server-side
   - one cached response per city serves everyone, refreshed about every 30 minutes
4. Persist at most the chosen city id and the last snapshot without coordinates. No location history.
5. Mention weather sync in the privacy notice. Ask the DPO whether a city choice is personal data in context, for example together with the learner account.
6. Offline or error: fall back silently to simulated weather. Never show an error that blocks learning.
