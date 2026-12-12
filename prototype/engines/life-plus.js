/*
 * POD Design Lab · Living Picture-Book Plus · living world expansion (Phase 4.1).
 * Disposable design experiment, not production code. Used only by concept-a-book-plus.
 *
 * Extends the Phase 3 resolver (life.js, loaded first and left byte-identical) without replacing it:
 *   - existing roles still resolve through the original rules (same answers as concept-a-book);
 *   - new roles are added here with the same rule shape and the same priority order;
 *   - ambient() gains animals, vegetation and micro-event flags.
 * Still pure and deterministic: no DOM, timers, randomness, pathfinding or network.
 *
 * Priority (unchanged): progression stage gate → night → severe weather (storm, gale) → rain / fog / snow
 * → the role's daily schedule → the season's activity.
 *
 * Safety contract (unchanged): decoration only. Never reads or writes lessons, XP, rewards, streaks or
 * progression; never makes learning unavailable.
 */
(function () {
  'use strict';
  const B = window.PODLIFE;
  if (!B) return;

  const wxWhy = c => (c.storm ? 'storm' : c.gale ? 'wind' : c.wet ? 'rain' : c.snowCover ? 'snow' : c.foggy ? 'fog' : 'schedule');
  const IN = why => ({ place: 'in', act: 'in', why });
  const OUT = (act, why = 'schedule') => ({ place: 'out', act, why });
  const SHELTER = (act, why) => ({ place: 'shelter', act, why });
  const nightOrDusk = c => (c.phase === 'night' ? IN('night') : c.phase === 'dusk' ? IN('evening') : null);

  /* New roles. Each: (ctx, variant, region) → partial result; order inside a rule = priority. */
  const RULES = {
    /** Gardener: waters in the cool morning, plants in spring, weeds in summer, lifts vegetables in autumn. */
    gardener(c) {
      const nd = nightOrDusk(c); if (nd) return nd;
      if (c.storm || c.wet || c.gale) return IN(wxWhy(c));
      if (c.snowCover) return OUT('shovel', 'snow');
      if (c.season === 'winter') return IN('season');
      if (c.foggy) return IN('fog');
      if (c.phase === 'dawn') return c.season === 'summer' ? OUT('water') : IN('schedule');
      return OUT({ spring: 'plant', summer: c.condition === 'sunny' ? 'water' : 'weed', autumn: 'harvestVeg' }[c.season], 'season');
    },
    /** Dog walker: morning and day walks in most weather (umbrella in rain); home with a lantern at dusk. */
    dogwalker(c) {
      if (c.phase === 'night') return IN('night');
      if (c.storm || c.gale) return IN(wxWhy(c));
      if (c.phase === 'dusk') return OUT('homeward', 'evening');
      if (c.foggy) return IN('fog');
      return OUT('walkDog', c.wet ? 'rain' : c.snowCover ? 'snow' : 'schedule');
    },
    /** Milk delivery: dawn only, any weather except a storm. */
    milkman(c) {
      if (c.phase !== 'dawn') return IN(c.phase === 'night' ? 'night' : 'schedule');
      if (c.storm) return IN('storm');
      return OUT('deliver');
    },
    /** Shepherd: takes the flock out at dawn, guides it by day, brings it home at dusk. Sheep winter in the fold. */
    shepherd(c) {
      if (c.phase === 'night') return IN('night');
      if (c.storm || c.gale) return IN(wxWhy(c));
      if (c.season === 'winter' || c.snowCover) return IN(c.snowCover ? 'snow' : 'season');
      if (c.phase === 'dusk') return OUT('herdHome', 'evening');
      return OUT('herd', c.wet ? 'rain' : c.foggy ? 'fog' : 'schedule');
    },
    /** Farmhand carrying the season's produce along the farm track. */
    carrier(c) {
      const nd = nightOrDusk(c); if (nd) return nd;
      if (c.storm || c.wet || c.gale) return IN(wxWhy(c));
      if (c.season === 'winter' || c.snowCover) return IN(c.snowCover ? 'snow' : 'season');
      if (c.phase === 'dawn') return IN('schedule');
      if (c.foggy) return IN('fog');
      return OUT({ spring: 'carrySeedlings', summer: 'carryVeg', autumn: 'carryHarvest' }[c.season], 'season');
    },
    /** Cyclist: dry, calm, clear daylight outside winter only. */
    cyclist(c) {
      if (c.phase !== 'day') return IN(c.phase === 'night' ? 'night' : c.phase === 'dusk' ? 'evening' : 'schedule');
      if (c.storm || c.wet || c.windy || c.snowCover || c.foggy) return IN(wxWhy(c) === 'schedule' ? 'wind' : wxWhy(c));
      if (c.season === 'winter') return IN('season');
      return OUT('cycle');
    },
    /** Lamplighter: walks the town lamps at dusk in any weather except a storm. */
    lamplighter(c) {
      if (c.phase !== 'dusk') return IN(c.phase === 'night' ? 'night' : 'schedule');
      if (c.storm) return IN('storm');
      return OUT('lightLamps', c.wet ? 'rain' : 'schedule');
    },
    /** Café guests: fair-weather days (and warm-season evenings), never in winter. */
    cafe(c) {
      if (c.phase === 'night' || c.phase === 'dawn') return IN(c.phase === 'night' ? 'night' : 'schedule');
      if (c.storm || c.wet || c.gale || c.snowCover) return IN(wxWhy(c));
      if (c.foggy) return IN('fog');
      if (c.season === 'winter') return IN('season');
      if (c.phase === 'dusk') return c.season === 'summer' || c.season === 'spring' ? OUT('cafe', 'evening') : IN('evening');
      return OUT('cafe');
    },
    /** Sledding: only when there is real snow on the ground, by day. Winter without snow does not sled. */
    sledder(c) {
      if (c.phase !== 'day') return IN(c.phase === 'night' ? 'night' : 'schedule');
      if (!c.snowCover) return { place: 'absent', act: 'none', why: 'season' };
      return OUT('sled', 'snow');
    },
    /** Rowing boat on the river: calm, dry, clear days outside winter. */
    rower(c) {
      if (c.phase !== 'day') return IN(c.phase === 'night' ? 'night' : 'schedule');
      if (c.storm || c.wet || c.windy || c.foggy || c.snowCover) return IN(wxWhy(c) === 'schedule' ? 'wind' : wxWhy(c));
      if (c.season === 'winter') return IN('season');
      return OUT('row');
    },
    /** Meadow child: chases butterflies on sunny spring/summer days, jumps in leaves in autumn. */
    meadow(c) {
      if (c.phase !== 'day') return IN(c.phase === 'night' ? 'night' : c.phase === 'dusk' ? 'evening' : 'schedule');
      if (c.storm || c.wet || c.gale) return IN(wxWhy(c));
      if (c.snowCover) return { place: 'absent', act: 'none', why: 'snow' };   // the sledder takes this spot
      if (c.foggy) return IN('fog');
      if (c.season === 'winter') return IN('season');
      if (c.season === 'autumn') return OUT('leaves', 'season');
      return c.condition === 'sunny' ? OUT('chase', 'season') : OUT('play', 'season');
    },
    /** Town caretaker: sweeps at dawn, tends the flower beds by season, clears snow. */
    caretaker(c) {
      const nd = nightOrDusk(c); if (nd) return nd;
      if (c.storm || c.wet || c.gale) return IN(wxWhy(c));
      if (c.snowCover) return OUT('shovel', 'snow');
      if (c.phase === 'dawn') return OUT('sweep');
      if (c.foggy) return IN('fog');
      if (c.season === 'winter') return OUT('sweep', 'season');
      return OUT({ spring: 'plant', summer: 'water', autumn: 'sweep' }[c.season], 'season');
    },
    /** A second shopper: same schedule as the original customer, borrowed rather than duplicated. */
    shopper(c, v, region) { return B.resolve({ role: 'customer', region, min: 0 }, Object.assign({}, c, { stages: { [region]: 3 } })); },
    /** A second bench sitter in the town square: same rule as the village elder. */
    sitter(c, v, region) { return B.resolve({ role: 'elder', region, min: 0 }, Object.assign({}, c, { stages: { [region]: 3 } })); }
  };
  const WORKERS = new Set(['gardener', 'milkman', 'shepherd', 'carrier', 'lamplighter', 'caretaker']);
  const ROLES = B.ROLES.concat(Object.keys(RULES));

  function resolve(slot, c) {
    if (!RULES[slot.role]) return B.resolve(slot, c);
    const stage = c.stages[slot.region] || 0;
    if (stage < (slot.min || 1)) return { place: 'absent', act: 'none', gear: 'none', why: 'stage' };
    const r = RULES[slot.role](c, slot.variant, slot.region);
    const { gear: _g, ...rest } = r;
    const gear = rest.place === 'shelter' ? (c.cold ? 'warm' : 'none') : B.gearFor(c, rest.place, WORKERS.has(slot.role));
    return Object.assign({ gear }, rest);
  }

  /** Extra ambient life: animals, vegetation states and micro-event flags. */
  function ambient(c) {
    const a = B.ambient(c), s = c.season, day = c.light, dry = !c.wet && !c.storm;
    const warm = s === 'spring' || s === 'summer';
    return Object.assign(a, {
      /* animals */
      cat: c.storm ? 'window' : c.phase === 'night' ? (dry && s !== 'winter' && !c.snowCover ? 'prowl' : 'window')
        : c.wet || c.snowCover || c.cold || c.gale ? 'window' : c.condition === 'sunny' && c.phase === 'day' ? 'sun' : 'porch',
      kennelDog: !c.storm,                                   // the dog sleeps by its kennel when nobody walks it
      rabbits: !c.wet && !c.storm && !c.snowCover && !c.foggy && !c.gale && s !== 'winter' && (c.phase === 'dawn' || c.phase === 'dusk' || (c.phase === 'day' && s === 'spring')),
      cows: c.phase === 'day' && dry && !c.snowCover && !c.gale && s !== 'winter',
      lambs: a.sheep && s === 'spring',
      chicks: a.hens && s === 'spring',
      ducklings: a.ducks && warm && dry,
      swallows: warm && (c.phase === 'day' || c.phase === 'dusk') && dry && !c.foggy && !c.gale ? (c.phase === 'dusk' ? 'roost' : 'fly') : null,
      sparrows: day && dry && !c.gale ? (s === 'winter' || c.snowCover ? 'feeder' : 'roof') : null,
      pigeons: c.phase === 'day' && dry && !c.gale && !c.snowCover,
      squirrel: s === 'autumn' && day && dry && !c.gale,
      fishJump: warm && (c.phase === 'day' || c.phase === 'dusk') && dry && !c.windy,
      dragonflies: s === 'summer' && c.phase === 'day' && (c.condition === 'sunny' || c.condition === 'cloudy'),
      moths: c.phase === 'night' && s === 'summer' && dry && !c.windy,
      rooster: c.phase === 'dawn' && !c.storm,
      nestReturn: c.phase === 'dusk' && dry && s !== 'winter' && !c.foggy,
      /* vegetation & season */
      blossom: s === 'spring' && !c.snowCover,
      tulips: s === 'spring' && !c.snowCover,
      sunflowers: s === 'summer',
      lilies: s === 'summer',
      pumpkins: s === 'autumn' && !c.snowCover,
      apples: s === 'autumn' || (s === 'summer' && c.tempC > 24),
      bareTrees: s === 'winter',
      veg: c.snowCover ? 'snow' : { spring: 'seedlings', summer: 'full', autumn: 'harvest', winter: 'bare' }[s],
      fallingLeaves: (s === 'autumn' && !c.storm && !c.snowCover) || (c.windy && s !== 'winter' && !c.storm),
      /* micro-events */
      dew: c.phase === 'dawn' && warm && !c.wet && !c.snowCover,
      laundry: day && dry && !c.snowCover && !c.foggy && !c.gale && (s !== 'winter' || c.condition === 'sunny'),
      shutters: day && !c.storm ? 'open' : 'closed',
      footprints: c.snowCover,
      riverRain: c.wet,
      cafeOpen: a.bakeryOpen,
      grassWind: c.windy
    });
  }

  window.PODLIFE = Object.assign({}, B, { ROLES, resolve, ambient, base: B, PLUS_ROLES: Object.keys(RULES) });
})();
