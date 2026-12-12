/*
 * POD Design Lab · Living Picture-Book · environmental simulation ("living world").
 * Disposable design experiment, not production code. Isolated module used only by concept-a-book.
 *
 * A small, pure and deterministic activity resolver. Given the same inputs it always returns the same
 * answer. It has no DOM access, no timers, no randomness, no pathfinding and no network.
 *
 *   inputs:  region · progression stage · local time (phase) · season · weather · NPC role (+ variant)
 *   outputs: resolve(slot, ctx)  → { place: 'out' | 'shelter' | 'in' | 'absent', act, gear, why }
 *            ambient(ctx)        → which animals / lights / seasonal life are present
 *            podi(ctx)           → Podi's contextual companion behaviour (cosmetic only)
 *
 * Priority (highest first): progression stage gate → time of day (night) → severe weather (storm, gale)
 * → rain / fog / snow → the role's daily schedule → the season's activity. Weather may override the
 * schedule; the season only chooses what someone does while they are outside.
 *
 * Safety contract: the simulation is decoration. It never reads or writes lesson state, XP, streaks,
 * rewards or progression, and it never makes learning unavailable. Podi teaches at every hour.
 */
(function () {
  'use strict';

  const PHASES = ['dawn', 'day', 'dusk', 'night'];
  const ROLES = ['baker', 'seller', 'customer', 'neighbour', 'householder', 'elder', 'child', 'picnicker', 'farmer', 'fisher', 'builder'];

  /**
   * Normalise raw inputs into the flags the rules read.
   * @param {{phase:string, season:string, condition:string, tempC?:number, windKmh?:number,
   *          stages?:Object<string,number>, bridgeDone?:boolean}} o
   */
  function context(o) {
    const condition = o.condition || 'sunny', season = o.season || 'summer', phase = PHASES.includes(o.phase) ? o.phase : 'day';
    // Keep temperature plausible for the season: a Design Lab season override keeps the simulated
    // temperature of today's real date, which would otherwise give "summer at -2 °C".
    const RANGE = { spring: [4, 24], summer: [16, 34], autumn: [2, 22], winter: [-15, 8] }[season] || [-30, 45];
    const tempC = Math.min(RANGE[1], Math.max(RANGE[0], Number.isFinite(o.tempC) ? o.tempC : 15));
    // A manually chosen "wind" may sit on a calm simulated base: treat it as at least a fresh breeze.
    const windKmh = condition === 'wind' ? Math.max(o.windKmh || 0, 40) : condition === 'storm' ? Math.max(o.windKmh || 0, 60) : (o.windKmh || 8);
    return {
      phase, season, condition, tempC, windKmh,
      stages: o.stages || {}, bridgeDone: !!o.bridgeDone,
      wet: condition === 'rain' || condition === 'storm',
      storm: condition === 'storm',
      gale: condition === 'wind' && windKmh >= 50,            // strong wind: leisure stops, work continues
      windy: condition === 'wind' || condition === 'storm',
      foggy: condition === 'fog',
      // Dragon variant (Phase 4.3): a cold winter keeps snow on the ground; rain or a mild spell melts it.
      snowCover: condition === 'snow' || (season === 'winter' && condition !== 'rain' && condition !== 'storm' && !(tempC > 4)),
      cold: season === 'winter' || tempC <= 4,
      cool: season === 'autumn' || season === 'winter' || tempC <= 11,
      light: phase === 'dawn' || phase === 'day'
    };
  }

  /** Why a weather override happened (for the Design Lab readout). */
  const wxWhy = c => (c.storm ? 'storm' : c.gale ? 'wind' : c.wet ? 'rain' : c.snowCover ? 'snow' : c.foggy ? 'fog' : 'schedule');

  /** Clothing for someone outside. Outdoor workers wear raincoats; people out walking carry umbrellas. */
  function gearFor(c, place, worker) {
    if (place === 'in' || place === 'absent') return 'none';
    if (c.wet && place === 'out') return worker ? 'raincoat' : 'umbrella';
    if (c.snowCover || (c.season === 'winter' && c.cold)) return 'warm';
    if (c.cool) return 'scarf';
    return 'none';
  }

  const IN = why => ({ place: 'in', act: 'in', why });
  const OUT = (act, why = 'schedule') => ({ place: 'out', act, why });
  const SHELTER = (act, why) => ({ place: 'shelter', act, why });
  const seasonal = (c, map) => OUT(map[c.season], 'season');

  /* Each rule: (ctx, variant, region) → partial result. Order inside a rule = priority. */
  const RULES = {
    /** Opens at dawn with fresh bread, sells during the day, closes in the evening. */
    baker(c) {
      if (c.phase === 'night') return IN('night');
      if (c.phase === 'dusk') return IN('evening');
      if (c.storm) return IN('storm');
      if (c.wet) return SHELTER('sell', 'rain');               // under the bakery awning
      return OUT(c.phase === 'dawn' ? 'carry' : 'sell');
    },
    /** Market seller: sets up at dawn, trades by day, packs up at dusk. Shelters under the stall roof. */
    seller(c) {
      if (c.phase === 'night') return IN('night');
      if (c.storm) return IN('storm');
      if (c.phase === 'dusk') return OUT('pack', 'evening');
      if (c.wet) return SHELTER('sell', 'rain');
      if (c.phase === 'dawn') return OUT('setup');
      return OUT(c.season === 'summer' ? 'sellBusy' : 'sell');
    },
    /** Villager doing errands at the market. */
    customer(c) {
      if (c.phase === 'night') return IN('night');
      if (c.phase === 'dawn') return IN('schedule');
      if (c.storm || c.gale) return IN(wxWhy(c));
      if (c.phase === 'dusk') return OUT('homeward', 'evening');
      if (c.wet) return OUT('errand', 'rain');                 // a quick errand under an umbrella
      if (c.foggy) return IN('fog');
      return OUT('buy');
    },
    /** Neighbours who meet to talk: only in pleasant enough conditions. */
    neighbour(c) {
      if (c.phase === 'night') return IN('night');
      if (c.phase === 'dawn') return IN('schedule');
      if (c.storm || c.gale || c.wet) return IN(wxWhy(c));
      if (c.foggy) return IN('fog');
      if (c.phase === 'dusk') return OUT('homeward', 'evening');
      if (c.snowCover) return IN('snow');
      return OUT('chat');
    },
    /** Someone tending their own house and garden. The season decides the chore. */
    householder(c) {
      if (c.phase === 'night') return IN('night');
      if (c.phase === 'dusk') return IN('evening');
      if (c.storm || c.wet) return IN(wxWhy(c));
      if (c.snowCover) return OUT('shovel', 'snow');
      if (c.phase === 'dawn') return OUT('stretch');           // wakes up, opens the shutters
      if (c.season === 'winter') return OUT('firewood', 'season');
      if (c.season === 'summer') return OUT(c.condition === 'sunny' ? 'water' : 'plant', 'season');
      return seasonal(c, { spring: 'plant', autumn: 'sweep' });
    },
    /** An older neighbour on the bench: out only in mild, calm daylight. */
    elder(c) {
      if (c.phase === 'night') return IN('night');
      if (c.phase === 'dawn' || c.phase === 'dusk') return IN(c.phase === 'dusk' ? 'evening' : 'schedule');
      if (c.storm || c.gale || c.wet || c.snowCover) return IN(wxWhy(c));
      if (c.foggy) return IN('fog');
      if (c.season === 'winter' || c.tempC < 5) return IN('season');
      return OUT('sit');
    },
    /** Children: asleep at night and dawn, home by dusk, play matched to season and weather. */
    child(c, v) {
      if (c.phase === 'night') return IN('night');
      if (c.phase === 'dawn') return IN('schedule');
      if (c.phase === 'dusk') return IN('evening');
      if (c.storm || c.gale) return IN(wxWhy(c));
      if (c.wet) return v === 'a' && c.season !== 'winter' ? OUT('puddle', 'rain') : IN('rain');
      if (c.foggy) return IN('fog');
      if (c.snowCover) return OUT(v === 'a' ? 'snowman' : 'snowball', 'snow');
      if (c.season === 'winter') return IN('season');          // no football in winter; more indoor time
      if (c.windy) return OUT('kite', 'wind');
      if (c.season === 'autumn') return OUT('leaves', 'season');
      if (c.season === 'summer') return OUT(v === 'town' ? 'splash' : 'ball', 'season');
      return OUT(v === 'town' ? 'play' : 'ball', 'season');
    },
    /** Picnic: a summer, fair-weather, daytime activity only. */
    picnicker(c) {
      if (!(c.phase === 'day')) return IN(c.phase === 'night' ? 'night' : c.phase === 'dusk' ? 'evening' : 'schedule');
      if (c.season !== 'summer') return IN('season');
      if (c.wet || c.storm || c.windy || c.foggy) return IN(wxWhy(c));
      return OUT('picnic', 'season');
    },
    /** Farmers: yard (animals, village), field (crops) or bees. Animals are fed in any weather but a storm. */
    farmer(c, v, region) {
      const kind = v || (region === 'village' ? 'yard' : 'field');
      if (c.phase === 'night') return IN('night');
      if (c.storm) return IN('storm');
      if (kind === 'yard') {
        if (c.phase === 'dawn') return OUT('feed');
        if (c.phase === 'dusk') return OUT('homeward', 'evening');
        if (c.wet) return IN('rain');
        if (c.snowCover) return OUT('shovel', 'snow');
        return seasonal(c, { spring: 'plant', summer: 'hay', autumn: 'harvest', winter: 'firewood' });
      }
      if (kind === 'bees') {
        if (c.season === 'winter') return IN('season');         // bees cluster in the hive in winter
        if (c.phase !== 'day') return IN(c.phase === 'dusk' ? 'evening' : 'schedule');
        if (c.wet || c.windy || c.foggy || c.snowCover) return IN(wxWhy(c)); // hives stay shut in bad weather
        return OUT(c.season === 'autumn' ? 'honey' : 'bees', 'season');
      }
      if (c.phase === 'dusk') return IN('evening');
      if (c.season === 'winter' || c.snowCover) return IN(c.snowCover ? 'snow' : 'season'); // fields rest
      if (c.wet) return IN('rain');
      return seasonal(c, { spring: 'sow', summer: 'rake', autumn: 'harvest' });
    },
    /** Fisher: early morning and day, summer evenings too; never in rain, fog, storm or winter. */
    fisher(c) {
      if (c.phase === 'night') return IN('night');
      if (c.storm || c.gale) return IN(wxWhy(c));
      if (c.wet) return IN('rain');
      if (c.foggy) return IN('fog');
      if (c.season === 'winter') return IN('season');
      if (c.phase === 'dusk') return c.season === 'summer' ? OUT('fish', 'season') : IN('evening');
      return OUT('fish');
    },
    /** Bridge builders: only while the bridge is unfinished. Work stops in rain, gale and storm. */
    builder(c, v) {
      if (c.bridgeDone) return { place: 'absent', act: 'none', why: 'stage' };
      if (c.phase === 'night') return IN('night');
      if (c.phase === 'dusk') return IN('evening');
      if (c.storm || c.gale || c.wet) return IN(wxWhy(c));
      if (c.phase === 'dawn') return OUT('carry');
      if (c.snowCover) return OUT(v === 'b' ? 'shovel' : 'carry', 'snow');
      return OUT(v === 'b' ? 'hammer' : 'carry');
    }
  };
  const WORKERS = new Set(['baker', 'seller', 'householder', 'farmer', 'fisher', 'builder']);

  /**
   * Resolve one inhabitant. Pure: same slot + context → same answer.
   * @param {{role:string, variant?:string, region:string, min?:number}} slot
   * @param {ReturnType<typeof context>} c
   */
  function resolve(slot, c) {
    const stage = c.stages[slot.region] || 0;
    if (stage < (slot.min || 1)) return { place: 'absent', act: 'none', gear: 'none', why: 'stage' };
    const rule = RULES[slot.role];
    const r = rule ? rule(c, slot.variant, slot.region) : IN('schedule');
    // Sheltering under an awning: no umbrella, but still dressed for the cold.
    const gear = r.place === 'shelter' ? (c.cold ? 'warm' : 'none') : gearFor(c, r.place, WORKERS.has(slot.role) || r.act === 'puddle');
    return Object.assign({ gear }, r);
  }

  /** Ambient life that is not an individual NPC: animals, lights, smoke, sky. */
  function ambient(c) {
    const s = c.season, day = c.light;
    return {
      bakeryOpen: day && !c.storm,
      lightsOn: !day || c.foggy || c.storm || c.phase === 'dusk',
      houseSmoke: c.cool || c.phase === 'dawn',
      hens: day && !c.wet && !c.storm && !c.snowCover && !c.gale,
      sheep: day && !c.storm && !c.snowCover && s !== 'winter',
      ducks: c.phase !== 'night' && !c.storm && !(s === 'winter' && c.snowCover),
      wader: day && !c.storm && (s === 'spring' || s === 'summer'),
      storkNest: (s === 'spring' || s === 'summer') && !c.snowCover,  // storks migrate south in late summer
      migrants: !day || c.wet || c.foggy || c.storm ? null : s === 'spring' ? 'arrive' : s === 'autumn' ? 'leave' : s === 'summer' ? 'local' : null,
      butterflies: c.phase === 'day' && c.condition === 'sunny' && (s === 'spring' || s === 'summer'),
      fireflies: !day && s === 'summer' && !c.wet && !c.windy && !c.foggy,
      owl: c.phase === 'night' && !c.storm,
      bats: (c.phase === 'night' || c.phase === 'dusk') && !c.wet && !c.windy && s !== 'winter',
      hedgehog: c.phase === 'night' && !c.wet && s !== 'winter',
      snowman: c.snowCover,
      leafPiles: s === 'autumn' && !c.snowCover,
      seedlings: s === 'spring' && !c.snowCover,
      bees: c.phase === 'day' && s !== 'winter' && !c.wet && !c.windy && !c.foggy && !c.snowCover
    };
  }

  /** Podi's companion behaviour. Purely cosmetic; never changes whether Podi can teach. */
  function podi(c) {
    if (c.phase === 'night') return 'yawn';
    if (c.wet) return 'puddle';
    if (c.snowCover) return 'snowplay';
    if (c.phase === 'dawn') return 'stretch';
    if (c.condition === 'sunny' && c.phase === 'day') return 'sunny';
    if (c.windy) return 'breeze';
    return 'idle';
  }

  window.PODLIFE = { PHASES, ROLES, context, resolve, ambient, podi, gearFor };
})();
