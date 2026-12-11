/*
 * POD weather system — modular, provider-based (Design Lab prototype).
 *
 * Weather is decoration only: it never blocks learning, never changes XP and never gates content.
 *
 *   WeatherProvider  { id, kind: 'simulated' | 'live', get({ city, now }) → Promise<WeatherSnapshot> }
 *   WeatherSnapshot  { condition, season, tempC, windKmh, isDay, sunrise, sunset (minutes after local
 *                      midnight), city (id), source: 'simulated' | 'live' | 'manual', fetchedAt (ms) }
 *
 * This standalone prototype only uses SimulatedProvider. OpenMeteoProvider is prepared for a future,
 * opt-in, city-level live sync but is constructed with allowNetwork = false, so it rejects before any
 * request is made (zero external network requests). See shared/WEATHER.md for the review notes.
 * Privacy: no GPS, no geolocation API, no persisted coordinates — only a manually chosen city id.
 */
(function () {
  'use strict';

  const CONDITIONS = ['sunny', 'cloudy', 'rain', 'snow', 'wind', 'fog', 'storm'];
  const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
  /** Manually selectable cities (public city-centre coordinates, 2 decimals). Never the learner's position. */
  const CITIES = [
    { id: 'cluj', name: 'Cluj-Napoca', lat: 46.77, lon: 23.6 },
    { id: 'targu-mures', name: 'Târgu Mureș', lat: 46.54, lon: 24.56 },
    { id: 'miercurea-ciuc', name: 'Miercurea Ciuc', lat: 46.36, lon: 25.8 },
    { id: 'sfantu-gheorghe', name: 'Sfântu Gheorghe', lat: 45.86, lon: 25.79 },
    { id: 'oradea', name: 'Oradea', lat: 47.07, lon: 21.92 },
    { id: 'satu-mare', name: 'Satu Mare', lat: 47.79, lon: 22.89 },
    { id: 'brasov', name: 'Brașov', lat: 45.65, lon: 25.61 },
    { id: 'bucuresti', name: 'București', lat: 44.43, lon: 26.1 }
  ];
  const cityById = id => CITIES.find(c => c.id === id) || CITIES[0];

  class WeatherError extends Error {
    constructor(code, detail) { super(code + (detail ? ': ' + detail : '')); this.code = code; }
  }

  /* ------------------------------------------------------------ astronomy + calendar helpers */
  const seasonOf = d => { const m = d.getMonth(); return m >= 2 && m <= 4 ? 'spring' : m >= 5 && m <= 7 ? 'summer' : m >= 8 && m <= 10 ? 'autumn' : 'winter'; };
  /** Approximate sunrise/sunset (minutes after local midnight), ±15 min — good enough for atmosphere. */
  function sunTimes(city, d) {
    const start = new Date(d.getFullYear(), 0, 0), n = Math.floor((d - start) / 864e5);
    const rad = Math.PI / 180, decl = 23.44 * Math.sin(2 * Math.PI * (284 + n) / 365) * rad, lat = city.lat * rad;
    const cosH = Math.max(-1, Math.min(1, (Math.sin(-0.833 * rad) - Math.sin(lat) * Math.sin(decl)) / (Math.cos(lat) * Math.cos(decl))));
    const half = Math.acos(cosH) / rad / 15 * 60;
    const tz = -d.getTimezoneOffset();
    const noon = 720 - 4 * city.lon + tz - 0;
    return { sunrise: Math.round(noon - half), sunset: Math.round(noon + half) };
  }
  /** dawn / day / dusk / night from sun times. */
  function phaseOf(snap, d) {
    const m = d.getHours() * 60 + d.getMinutes();
    if (m >= snap.sunrise - 40 && m < snap.sunrise + 50) return 'dawn';
    if (m >= snap.sunset - 50 && m < snap.sunset + 40) return 'dusk';
    return m >= snap.sunrise + 50 && m < snap.sunset - 50 ? 'day' : 'night';
  }
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  /* ------------------------------------------------------------ providers */
  /** Deterministic simulated weather: varies by city, date and 3-hour block, weighted by season. */
  function SimulatedProvider() {
    const BAG = {
      winter: ['snow', 'snow', 'cloudy', 'fog', 'sunny', 'wind'],
      spring: ['rain', 'sunny', 'cloudy', 'sunny', 'wind', 'storm'],
      summer: ['sunny', 'sunny', 'sunny', 'cloudy', 'storm', 'rain'],
      autumn: ['rain', 'fog', 'wind', 'cloudy', 'sunny', 'rain']
    };
    const TEMP = { winter: -2, spring: 12, summer: 25, autumn: 10 };
    return {
      id: 'simulated', kind: 'simulated',
      get({ city, now = new Date() }) {
        const season = seasonOf(now), h = hash(`${city.id}:${now.toDateString()}:${Math.floor(now.getHours() / 3)}`);
        const condition = BAG[season][h % BAG[season].length];
        const s = sunTimes(city, now);
        return Promise.resolve({
          condition, season, tempC: TEMP[season] + (h % 9) - 4 - (condition === 'rain' || condition === 'storm' ? 3 : 0),
          windKmh: condition === 'wind' || condition === 'storm' ? 40 + (h % 20) : 5 + (h % 15),
          isDay: true, sunrise: s.sunrise, sunset: s.sunset, city: city.id, source: 'simulated', fetchedAt: Date.now()
        });
      }
    };
  }

  /** WMO weather interpretation codes (used by Open-Meteo) → POD conditions. */
  function fromWmo(code, windKmh) {
    let c = 'cloudy';
    if (code === 0 || code === 1) c = 'sunny';
    else if (code === 2 || code === 3) c = 'cloudy';
    else if (code === 45 || code === 48) c = 'fog';
    else if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) c = 'rain';
    else if ((code >= 71 && code <= 77) || code === 85 || code === 86) c = 'snow';
    else if (code >= 95 && code <= 99) c = 'storm';
    return (c === 'sunny' || c === 'cloudy') && windKmh >= 35 ? 'wind' : c;
  }

  /**
   * Future live provider (Open-Meteo forecast API). Disabled by default: allowNetwork must be set
   * explicitly by a future build after privacy + commercial licensing review. Recommended future
   * shape: call a POD backend proxy (no learner IP to third parties, central caching, API key kept
   * server-side) rather than the public endpoint from the browser.
   */
  function OpenMeteoProvider({ allowNetwork = false, endpoint = 'https://api.open-meteo.com/v1/forecast', fetchImpl = (...a) => window.fetch(...a), timeoutMs = 8000 } = {}) {
    return {
      id: 'open-meteo', kind: 'live',
      async get({ city, now = new Date() }) {
        if (!allowNetwork) throw new WeatherError('disabled', 'live weather is not enabled in this prototype');
        if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new WeatherError('offline');
        const qs = new URLSearchParams({
          latitude: city.lat.toFixed(2), longitude: city.lon.toFixed(2), timezone: 'auto', forecast_days: '1',
          current: 'temperature_2m,weather_code,wind_speed_10m,is_day', daily: 'sunrise,sunset'
        });
        const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), timeoutMs);
        let json;
        try {
          const res = await fetchImpl(`${endpoint}?${qs}`, { signal: ctl.signal, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' });
          if (!res.ok) throw new WeatherError('http', String(res.status));
          json = await res.json();
        } catch (e) { throw e instanceof WeatherError ? e : new WeatherError(e.name === 'AbortError' ? 'timeout' : 'network'); }
        finally { clearTimeout(timer); }
        const cur = json && json.current, code = cur && Number(cur.weather_code), wind = cur && Number(cur.wind_speed_10m);
        if (!cur || !Number.isFinite(code) || !Number.isFinite(Number(cur.temperature_2m))) throw new WeatherError('invalid');
        const toMin = iso => { const m = /T(\d\d):(\d\d)/.exec(iso || ''); return m ? +m[1] * 60 + +m[2] : null; };
        const s = sunTimes(city, now);
        return {
          condition: fromWmo(code, wind || 0), season: seasonOf(now), tempC: Math.round(Number(cur.temperature_2m)), windKmh: Math.round(wind || 0),
          isDay: cur.is_day === 1, sunrise: toMin(json.daily && json.daily.sunrise && json.daily.sunrise[0]) ?? s.sunrise,
          sunset: toMin(json.daily && json.daily.sunset && json.daily.sunset[0]) ?? s.sunset, city: city.id, source: 'live', fetchedAt: Date.now()
        };
      }
    };
  }

  /* ------------------------------------------------------------ service */
  /**
   * Owns mode (auto | manual), the opt-in flag, the selected city, a 30-minute cache and fallbacks.
   * current() is synchronous and always returns a snapshot, so rendering never waits on the network.
   * status: 'simulated' | 'live' | 'manual' | 'fallback' (live failed → simulated, reason in lastError)
   */
  function createWeatherService({ simulated = SimulatedProvider(), live = OpenMeteoProvider(), ttlMs = 30 * 60 * 1000, staleMs = 3 * 60 * 60 * 1000, onChange = () => {} } = {}) {
    const st = { mode: 'auto', manual: { condition: 'sunny', season: 'auto' }, liveOptIn: false, cityId: CITIES[0].id, sim: null, cache: null, status: 'simulated', lastError: null, timer: null, busy: false };

    const fresh = (snap, ms) => snap && snap.city === st.cityId && Date.now() - snap.fetchedAt < ms;
    function current(now = new Date()) {
      const city = cityById(st.cityId);
      let base;
      if (st.liveOptIn && fresh(st.cache, staleMs)) base = st.cache;
      else base = st.sim && st.sim.city === city.id ? st.sim : null;
      if (!base) { const s = sunTimes(city, now); base = { condition: 'sunny', season: seasonOf(now), tempC: 18, windKmh: 8, isDay: true, sunrise: s.sunrise, sunset: s.sunset, city: city.id, source: 'simulated', fetchedAt: Date.now() }; }
      const snap = Object.assign({}, base);
      if (st.mode === 'manual') { snap.condition = st.manual.condition; snap.source = 'manual'; }
      if (st.manual.season !== 'auto') snap.season = st.manual.season;
      snap.phase = phaseOf(snap, now);
      return snap;
    }
    /** Never throws; resolves after updating status. Live failures fall back to cache, then simulation. */
    async function refresh({ force = false } = {}) {
      const city = cityById(st.cityId), now = new Date();
      st.sim = await simulated.get({ city, now });
      if (st.liveOptIn && st.mode === 'auto') {
        if (!force && fresh(st.cache, ttlMs)) st.status = 'live';
        else {
          st.busy = true;
          try { st.cache = await live.get({ city, now }); st.status = 'live'; st.lastError = null; }
          catch (e) { st.lastError = e.code || 'error'; st.status = 'fallback'; }
          st.busy = false;
        }
      } else st.status = st.mode === 'manual' ? 'manual' : 'simulated';
      onChange(current());
    }
    function schedule() {
      clearInterval(st.timer);
      st.timer = setInterval(() => { if (!document.hidden) refresh(); }, ttlMs);
    }
    document.addEventListener('visibilitychange', () => { if (!document.hidden && st.liveOptIn && !fresh(st.cache, ttlMs)) refresh(); });
    schedule();
    return {
      current, refresh,
      setMode(m) { st.mode = m === 'manual' ? 'manual' : 'auto'; return refresh(); },
      setCondition(c) { if (CONDITIONS.includes(c)) { st.manual.condition = c; st.mode = 'manual'; } return refresh(); },
      setSeason(s) { st.manual.season = SEASONS.includes(s) ? s : 'auto'; return refresh(); },
      setCity(id) { st.cityId = cityById(id).id; st.cache = null; return refresh({ force: true }); },
      setLiveOptIn(on) { st.liveOptIn = !!on; if (!on) st.cache = null; return refresh({ force: true }); },
      get state() { return { mode: st.mode, manual: Object.assign({}, st.manual), liveOptIn: st.liveOptIn, cityId: st.cityId, status: st.status, lastError: st.lastError, busy: st.busy }; }
    };
  }

  window.PODWEATHER = { CONDITIONS, SEASONS, CITIES, cityById, SimulatedProvider, OpenMeteoProvider, createWeatherService, fromWmo, sunTimes, seasonOf, WeatherError };
})();
