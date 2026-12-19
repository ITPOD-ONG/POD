/*
 * The living world's activity resolver (prototype engines/life.js, extended by engines/life-plus.js), ported
 * verbatim. Pure and deterministic: no DOM, timers, randomness or network. Given the region's progression stage, the
 * time of day, the season and the weather, it says where each inhabitant is and what they do, and which animals,
 * lights and seasonal details are present.
 *
 * Priority (highest first): progression stage gate → time of day (night) → severe weather (storm, gale)
 * → rain / fog / snow → the role's daily schedule → the season's activity.
 *
 * Decoration only: it never reads or writes lessons, XP, streaks, rewards or progression.
 */
import type { Condition, Phase, Season } from './weather';

export const PHASES: readonly Phase[] = ['dawn', 'day', 'dusk', 'night'];

export type LifeInput = Readonly<{
  phase: Phase;
  season: Season;
  condition: Condition;
  tempC?: number;
  windKmh?: number;
  stages?: Readonly<Record<string, number>>;
  bridgeDone?: boolean;
}>;

export type LifeContext = Readonly<{
  phase: Phase;
  season: Season;
  condition: Condition;
  tempC: number;
  windKmh: number;
  stages: Readonly<Record<string, number>>;
  bridgeDone: boolean;
  wet: boolean;
  storm: boolean;
  gale: boolean;
  windy: boolean;
  foggy: boolean;
  snowCover: boolean;
  cold: boolean;
  cool: boolean;
  light: boolean;
}>;

export type Place = 'out' | 'shelter' | 'in' | 'absent';
export type Gear = 'none' | 'raincoat' | 'umbrella' | 'warm' | 'scarf';
export type Why =
  | 'night'
  | 'evening'
  | 'storm'
  | 'wind'
  | 'rain'
  | 'snow'
  | 'fog'
  | 'schedule'
  | 'season'
  | 'stage';
type Outcome = Readonly<{ place: Place; act: string; why: Why }>;
export type Resolution = Readonly<{ gear: Gear; place: Place; act: string; why: Why }>;

export type LifeSlot = Readonly<{ role: string; variant?: string; region: string; min?: number }>;

const RANGE: Readonly<Record<Season, readonly [number, number]>> = {
  spring: [4, 24],
  summer: [16, 34],
  autumn: [2, 22],
  winter: [-15, 8],
};

/** Normalises the inputs into the flags the rules read. */
export function context(o: LifeInput): LifeContext {
  const condition = o.condition,
    season = o.season,
    phase = PHASES.includes(o.phase) ? o.phase : 'day';
  // Keep temperature plausible for the season: a Design Lab season override keeps the simulated temperature of today's
  // real date, which would otherwise give "summer at -2 °C".
  const range = RANGE[season];
  const tempC = Math.min(
    range[1],
    Math.max(range[0], typeof o.tempC === 'number' && Number.isFinite(o.tempC) ? o.tempC : 15),
  );
  // A manually chosen "wind" may sit on a calm simulated base: treat it as at least a fresh breeze.
  const windKmh =
    condition === 'wind'
      ? Math.max(o.windKmh || 0, 40)
      : condition === 'storm'
        ? Math.max(o.windKmh || 0, 60)
        : o.windKmh || 8;
  return {
    phase,
    season,
    condition,
    tempC,
    windKmh,
    stages: o.stages ?? {},
    bridgeDone: !!o.bridgeDone,
    wet: condition === 'rain' || condition === 'storm',
    storm: condition === 'storm',
    gale: condition === 'wind' && windKmh >= 50, // strong wind: leisure stops, work continues
    windy: condition === 'wind' || condition === 'storm',
    foggy: condition === 'fog',
    // A cold winter keeps snow on the ground; rain or a mild spell melts it.
    snowCover:
      condition === 'snow' ||
      (season === 'winter' && condition !== 'rain' && condition !== 'storm' && !(tempC > 4)),
    cold: season === 'winter' || tempC <= 4,
    cool: season === 'autumn' || season === 'winter' || tempC <= 11,
    light: phase === 'dawn' || phase === 'day',
  };
}

/** Why a weather override happened (for the Design Lab readout). */
const wxWhy = (c: LifeContext): Why =>
  c.storm
    ? 'storm'
    : c.gale
      ? 'wind'
      : c.wet
        ? 'rain'
        : c.snowCover
          ? 'snow'
          : c.foggy
            ? 'fog'
            : 'schedule';

/** Clothing for someone outside. Outdoor workers wear raincoats; people out walking carry umbrellas. */
export function gearFor(c: LifeContext, place: Place, worker: boolean): Gear {
  if (place === 'in' || place === 'absent') return 'none';
  if (c.wet && place === 'out') return worker ? 'raincoat' : 'umbrella';
  if (c.snowCover || (c.season === 'winter' && c.cold)) return 'warm';
  if (c.cool) return 'scarf';
  return 'none';
}

const IN = (why: Why): Outcome => ({ place: 'in', act: 'in', why });
const OUT = (act: string, why: Why = 'schedule'): Outcome => ({ place: 'out', act, why });
const SHELTER = (act: string, why: Why): Outcome => ({ place: 'shelter', act, why });
const ABSENT = (why: Why): Outcome => ({ place: 'absent', act: 'none', why });
/** The seasonal activity; each caller has already handled the seasons its map leaves out. */
const seasonal = (c: LifeContext, map: Readonly<Partial<Record<Season, string>>>): Outcome => {
  const act = map[c.season];
  if (act === undefined) throw new Error(`No activity for ${c.season}`);
  return OUT(act, 'season');
};
const nightOrDusk = (c: LifeContext): Outcome | null =>
  c.phase === 'night' ? IN('night') : c.phase === 'dusk' ? IN('evening') : null;

type Rule = (c: LifeContext, variant: string | undefined, region: string) => Outcome;

/* Each rule: (ctx, variant, region) → partial result. Order inside a rule = priority. */
const BASE_RULES: Readonly<Record<string, Rule>> = {
  /** Opens at dawn with fresh bread, sells during the day, closes in the evening. */
  baker(c) {
    if (c.phase === 'night') return IN('night');
    if (c.phase === 'dusk') return IN('evening');
    if (c.storm) return IN('storm');
    if (c.wet) return SHELTER('sell', 'rain'); // under the bakery awning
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
    if (c.wet) return OUT('errand', 'rain'); // a quick errand under an umbrella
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
    if (c.phase === 'dawn') return OUT('stretch'); // wakes up, opens the shutters
    if (c.season === 'winter') return OUT('firewood', 'season');
    if (c.season === 'summer') return OUT(c.condition === 'sunny' ? 'water' : 'plant', 'season');
    return seasonal(c, { spring: 'plant', autumn: 'sweep' });
  },
  /** An older neighbour on the bench: out only in mild, calm daylight. */
  elder(c) {
    if (c.phase === 'night') return IN('night');
    if (c.phase === 'dawn' || c.phase === 'dusk')
      return IN(c.phase === 'dusk' ? 'evening' : 'schedule');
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
    if (c.season === 'winter') return IN('season'); // no football in winter; more indoor time
    if (c.windy) return OUT('kite', 'wind');
    if (c.season === 'autumn') return OUT('leaves', 'season');
    if (c.season === 'summer') return OUT(v === 'town' ? 'splash' : 'ball', 'season');
    return OUT(v === 'town' ? 'play' : 'ball', 'season');
  },
  /** Picnic: a summer, fair-weather, daytime activity only. */
  picnicker(c) {
    if (!(c.phase === 'day'))
      return IN(c.phase === 'night' ? 'night' : c.phase === 'dusk' ? 'evening' : 'schedule');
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
      if (c.season === 'winter') return IN('season'); // bees cluster in the hive in winter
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
    if (c.bridgeDone) return ABSENT('stage');
    if (c.phase === 'night') return IN('night');
    if (c.phase === 'dusk') return IN('evening');
    if (c.storm || c.gale || c.wet) return IN(wxWhy(c));
    if (c.phase === 'dawn') return OUT('carry');
    if (c.snowCover) return OUT(v === 'b' ? 'shovel' : 'carry', 'snow');
    return OUT(v === 'b' ? 'hammer' : 'carry');
  },
};
const BASE_WORKERS = new Set(['baker', 'seller', 'householder', 'farmer', 'fisher', 'builder']);

/** The Phase 3 resolver (life.js): the original roles. */
function resolveBase(slot: LifeSlot, c: LifeContext): Resolution {
  const stage = c.stages[slot.region] || 0;
  if (stage < (slot.min || 1)) return { place: 'absent', act: 'none', gear: 'none', why: 'stage' };
  const rule = BASE_RULES[slot.role];
  const r = rule ? rule(c, slot.variant, slot.region) : IN('schedule');
  // Sheltering under an awning: no umbrella, but still dressed for the cold.
  const gear =
    r.place === 'shelter'
      ? c.cold
        ? 'warm'
        : 'none'
      : gearFor(c, r.place, BASE_WORKERS.has(slot.role) || r.act === 'puddle');
  return { gear, ...r };
}

/* Living world expansion (life-plus.js): new roles with the same rule shape and the same priority order. */
const PLUS_RULES: Readonly<Record<string, Rule>> = {
  /** Gardener: waters in the cool morning, plants in spring, weeds in summer, lifts vegetables in autumn. */
  gardener(c) {
    const nd = nightOrDusk(c);
    if (nd) return nd;
    if (c.storm || c.wet || c.gale) return IN(wxWhy(c));
    if (c.snowCover) return OUT('shovel', 'snow');
    if (c.season === 'winter') return IN('season');
    if (c.foggy) return IN('fog');
    if (c.phase === 'dawn') return c.season === 'summer' ? OUT('water') : IN('schedule');
    return seasonal(c, {
      spring: 'plant',
      summer: c.condition === 'sunny' ? 'water' : 'weed',
      autumn: 'harvestVeg',
    });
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
    const nd = nightOrDusk(c);
    if (nd) return nd;
    if (c.storm || c.wet || c.gale) return IN(wxWhy(c));
    if (c.season === 'winter' || c.snowCover) return IN(c.snowCover ? 'snow' : 'season');
    if (c.phase === 'dawn') return IN('schedule');
    if (c.foggy) return IN('fog');
    return seasonal(c, { spring: 'carrySeedlings', summer: 'carryVeg', autumn: 'carryHarvest' });
  },
  /** Cyclist: dry, calm, clear daylight outside winter only. */
  cyclist(c) {
    if (c.phase !== 'day')
      return IN(c.phase === 'night' ? 'night' : c.phase === 'dusk' ? 'evening' : 'schedule');
    if (c.storm || c.wet || c.windy || c.snowCover || c.foggy)
      return IN(wxWhy(c) === 'schedule' ? 'wind' : wxWhy(c));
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
    if (c.phase === 'night' || c.phase === 'dawn')
      return IN(c.phase === 'night' ? 'night' : 'schedule');
    if (c.storm || c.wet || c.gale || c.snowCover) return IN(wxWhy(c));
    if (c.foggy) return IN('fog');
    if (c.season === 'winter') return IN('season');
    if (c.phase === 'dusk')
      return c.season === 'summer' || c.season === 'spring'
        ? OUT('cafe', 'evening')
        : IN('evening');
    return OUT('cafe');
  },
  /** Sledding: only when there is real snow on the ground, by day. Winter without snow does not sled. */
  sledder(c) {
    if (c.phase !== 'day') return IN(c.phase === 'night' ? 'night' : 'schedule');
    if (!c.snowCover) return ABSENT('season');
    return OUT('sled', 'snow');
  },
  /** Rowing boat on the river: calm, dry, clear days outside winter. */
  rower(c) {
    if (c.phase !== 'day') return IN(c.phase === 'night' ? 'night' : 'schedule');
    if (c.storm || c.wet || c.windy || c.foggy || c.snowCover)
      return IN(wxWhy(c) === 'schedule' ? 'wind' : wxWhy(c));
    if (c.season === 'winter') return IN('season');
    return OUT('row');
  },
  /** Meadow child: chases butterflies on sunny spring/summer days, jumps in leaves in autumn. */
  meadow(c) {
    if (c.phase !== 'day')
      return IN(c.phase === 'night' ? 'night' : c.phase === 'dusk' ? 'evening' : 'schedule');
    if (c.storm || c.wet || c.gale) return IN(wxWhy(c));
    if (c.snowCover) return ABSENT('snow'); // the sledder takes this spot
    if (c.foggy) return IN('fog');
    if (c.season === 'winter') return IN('season');
    if (c.season === 'autumn') return OUT('leaves', 'season');
    return c.condition === 'sunny' ? OUT('chase', 'season') : OUT('play', 'season');
  },
  /** Town caretaker: sweeps at dawn, tends the flower beds by season, clears snow. */
  caretaker(c) {
    const nd = nightOrDusk(c);
    if (nd) return nd;
    if (c.storm || c.wet || c.gale) return IN(wxWhy(c));
    if (c.snowCover) return OUT('shovel', 'snow');
    if (c.phase === 'dawn') return OUT('sweep');
    if (c.foggy) return IN('fog');
    if (c.season === 'winter') return OUT('sweep', 'season');
    return seasonal(c, { spring: 'plant', summer: 'water', autumn: 'sweep' });
  },
  /** A second shopper: same schedule as the original customer, borrowed rather than duplicated. */
  shopper: (c, _v, region) =>
    resolveBase({ role: 'customer', region, min: 0 }, { ...c, stages: { [region]: 3 } }),
  /** A second bench sitter in the town square: same rule as the village elder. */
  sitter: (c, _v, region) =>
    resolveBase({ role: 'elder', region, min: 0 }, { ...c, stages: { [region]: 3 } }),
};
const PLUS_WORKERS = new Set([
  'gardener',
  'milkman',
  'shepherd',
  'carrier',
  'lamplighter',
  'caretaker',
]);

/** Resolves one inhabitant. Pure: same slot + context → same answer. */
export function resolve(slot: LifeSlot, c: LifeContext): Resolution {
  const rule = PLUS_RULES[slot.role];
  if (!rule) return resolveBase(slot, c);
  const stage = c.stages[slot.region] || 0;
  if (stage < (slot.min || 1)) return { place: 'absent', act: 'none', gear: 'none', why: 'stage' };
  const { place, act, why } = rule(c, slot.variant, slot.region);
  const gear =
    place === 'shelter'
      ? c.cold
        ? 'warm'
        : 'none'
      : gearFor(c, place, PLUS_WORKERS.has(slot.role));
  return { gear, place, act, why };
}

export type Ambient = Readonly<{
  bakeryOpen: boolean;
  lightsOn: boolean;
  houseSmoke: boolean;
  hens: boolean;
  sheep: boolean;
  ducks: boolean;
  wader: boolean;
  storkNest: boolean;
  migrants: 'arrive' | 'leave' | 'local' | null;
  butterflies: boolean;
  fireflies: boolean;
  owl: boolean;
  bats: boolean;
  hedgehog: boolean;
  snowman: boolean;
  leafPiles: boolean;
  seedlings: boolean;
  bees: boolean;
  cat: 'window' | 'prowl' | 'sun' | 'porch';
  kennelDog: boolean;
  rabbits: boolean;
  cows: boolean;
  lambs: boolean;
  chicks: boolean;
  ducklings: boolean;
  swallows: 'roost' | 'fly' | null;
  sparrows: 'feeder' | 'roof' | null;
  pigeons: boolean;
  squirrel: boolean;
  /** Phase 8 (the learning-path map's polish): a doe at the wood's edge, and a fox out of its winter spot. */
  deer: boolean;
  foxRoam: boolean;
  fishJump: boolean;
  dragonflies: boolean;
  moths: boolean;
  rooster: boolean;
  nestReturn: boolean;
  blossom: boolean;
  tulips: boolean;
  sunflowers: boolean;
  lilies: boolean;
  pumpkins: boolean;
  apples: boolean;
  bareTrees: boolean;
  veg: 'snow' | 'seedlings' | 'full' | 'harvest' | 'bare';
  fallingLeaves: boolean;
  dew: boolean;
  laundry: boolean;
  shutters: 'open' | 'closed';
  footprints: boolean;
  riverRain: boolean;
  cafeOpen: boolean;
  grassWind: boolean;
}>;

const VEG: Readonly<Record<Season, Ambient['veg']>> = {
  spring: 'seedlings',
  summer: 'full',
  autumn: 'harvest',
  winter: 'bare',
};

/** Ambient life that is not an individual inhabitant: animals, lights, smoke, sky, vegetation and small events. */
export function ambient(c: LifeContext): Ambient {
  const s = c.season,
    day = c.light,
    dry = !c.wet && !c.storm;
  const warm = s === 'spring' || s === 'summer';
  const bakeryOpen = day && !c.storm;
  const hens = day && !c.wet && !c.storm && !c.snowCover && !c.gale;
  const sheep = day && !c.storm && !c.snowCover && s !== 'winter';
  const ducks = c.phase !== 'night' && !c.storm && !(s === 'winter' && c.snowCover);
  return {
    bakeryOpen,
    lightsOn: !day || c.foggy || c.storm || c.phase === 'dusk',
    houseSmoke: c.cool || c.phase === 'dawn',
    hens,
    sheep,
    ducks,
    wader: day && !c.storm && (s === 'spring' || s === 'summer'),
    storkNest: (s === 'spring' || s === 'summer') && !c.snowCover, // storks migrate south in late summer
    migrants:
      !day || c.wet || c.foggy || c.storm
        ? null
        : s === 'spring'
          ? 'arrive'
          : s === 'autumn'
            ? 'leave'
            : s === 'summer'
              ? 'local'
              : null,
    butterflies: c.phase === 'day' && c.condition === 'sunny' && (s === 'spring' || s === 'summer'),
    fireflies: !day && s === 'summer' && !c.wet && !c.windy && !c.foggy,
    owl: c.phase === 'night' && !c.storm,
    bats: (c.phase === 'night' || c.phase === 'dusk') && !c.wet && !c.windy && s !== 'winter',
    hedgehog: c.phase === 'night' && !c.wet && s !== 'winter',
    snowman: c.snowCover,
    leafPiles: s === 'autumn' && !c.snowCover,
    seedlings: s === 'spring' && !c.snowCover,
    bees: c.phase === 'day' && s !== 'winter' && !c.wet && !c.windy && !c.foggy && !c.snowCover,
    /* animals */
    cat: c.storm
      ? 'window'
      : c.phase === 'night'
        ? dry && s !== 'winter' && !c.snowCover
          ? 'prowl'
          : 'window'
        : c.wet || c.snowCover || c.cold || c.gale
          ? 'window'
          : c.condition === 'sunny' && c.phase === 'day'
            ? 'sun'
            : 'porch',
    kennelDog: !c.storm, // the dog sleeps by its kennel when nobody walks it
    rabbits:
      !c.wet &&
      !c.storm &&
      !c.snowCover &&
      !c.foggy &&
      !c.gale &&
      s !== 'winter' &&
      (c.phase === 'dawn' || c.phase === 'dusk' || (c.phase === 'day' && s === 'spring')),
    cows: c.phase === 'day' && dry && !c.snowCover && !c.gale && s !== 'winter',
    lambs: sheep && s === 'spring',
    chicks: hens && s === 'spring',
    ducklings: ducks && warm && dry,
    swallows:
      warm && (c.phase === 'day' || c.phase === 'dusk') && dry && !c.foggy && !c.gale
        ? c.phase === 'dusk'
          ? 'roost'
          : 'fly'
        : null,
    sparrows: day && dry && !c.gale ? (s === 'winter' || c.snowCover ? 'feeder' : 'roof') : null,
    pigeons: c.phase === 'day' && dry && !c.gale && !c.snowCover,
    squirrel: s === 'autumn' && day && dry && !c.gale,
    deer: (c.phase === 'dawn' || c.phase === 'dusk') && !c.storm && !c.gale, // grazes at the wood's edge at twilight, in any season
    foxRoam: (c.phase === 'dawn' || c.phase === 'dusk') && dry && !c.snowCover && s !== 'winter', // the winter fox has its own spot
    fishJump: warm && (c.phase === 'day' || c.phase === 'dusk') && dry && !c.windy,
    dragonflies:
      s === 'summer' && c.phase === 'day' && (c.condition === 'sunny' || c.condition === 'cloudy'),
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
    veg: c.snowCover ? 'snow' : VEG[s],
    fallingLeaves:
      (s === 'autumn' && !c.storm && !c.snowCover) || (c.windy && s !== 'winter' && !c.storm),
    /* micro-events */
    dew: c.phase === 'dawn' && warm && !c.wet && !c.snowCover,
    laundry:
      day &&
      dry &&
      !c.snowCover &&
      !c.foggy &&
      !c.gale &&
      (s !== 'winter' || c.condition === 'sunny'),
    shutters: day && !c.storm ? 'open' : 'closed',
    footprints: c.snowCover,
    riverRain: c.wet,
    cafeOpen: bakeryOpen,
    grassWind: c.windy,
  };
}

export type PodiContext =
  'yawn' | 'puddle' | 'snowplay' | 'stretch' | 'sunny' | 'breeze' | 'idle' | 'leaf' | 'bloom';

/** Podi's companion behaviour. Purely cosmetic; never changes whether Podi can teach. */
export function podi(c: LifeContext): PodiContext {
  if (c.phase === 'night') return 'yawn';
  if (c.wet) return 'puddle';
  if (c.snowCover) return 'snowplay';
  if (c.phase === 'dawn') return 'stretch';
  if (c.condition === 'sunny' && c.phase === 'day') return 'sunny';
  if (c.windy) return 'breeze';
  return 'idle';
}
