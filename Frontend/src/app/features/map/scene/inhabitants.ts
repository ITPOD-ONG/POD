/*
 * The village's inhabitants (prototype art/inhabitants.js, ported verbatim): who lives where (role, region, the region
 * stage they appear from, outdoor spot, door, home), what they wear, the small props they hold and which pose each
 * activity uses. The living-world rules (core/domain/map/life.ts) decide what each one is doing; map-scene.ts draws them.
 *
 *   createInhabitants({ kit }) → { LIFE, FOLK_AT, HOLD, POSE }
 *     LIFE  the inhabitants;  FOLK_AT  spots of the generic villagers;  HOLD  props held in the hand;
 *     POSE  activity → act class, held prop, lean, sitting
 */
import type { FolkOptions, SceneKit } from './scene-kit';
import type { Point } from '../../../core/domain/map/geometry';
import type { RegionId } from '../../../core/domain/map/world-map';

/** One inhabitant of the living world: role and region for the resolver (life.ts), where they stand and live, and
 *  how they look. */
/** The 31 inhabitants: 17 first villagers and the 14 added with the richer world. */
export type LifeId =
  | 'baker'
  | 'garden'
  | 'kidA'
  | 'kidB'
  | 'yard'
  | 'elder'
  | 'bees'
  | 'picnic'
  | 'field'
  | 'fisher'
  | 'buildA'
  | 'buildB'
  | 'seller'
  | 'customer'
  | 'nbA'
  | 'nbB'
  | 'kidT'
  | 'veg'
  | 'dogw'
  | 'milk'
  | 'meadow'
  | 'sled'
  | 'shep'
  | 'carry'
  | 'row'
  | 'cyc'
  | 'lamp'
  | 'cafe'
  | 'care'
  | 'shop'
  | 'sit';
export type Inhabitant = {
  id: LifeId;
  role: string;
  variant?: string;
  region: RegionId;
  min: number;
  at: Point;
  shelter?: Point;
  door?: Point;
  away?: Point;
  home?: string;
  holds?: Record<string, string>;
  look?: FolkOptions;
  d?: number;
  flip?: boolean;
  umb?: string;
  group?: string;
  label?: string | null;
  special?: string;
  stroll?: readonly [number, number, number];
  pet?: boolean;
};
/** How an activity is shown: the folk animation classes, the prop in the hand, a static lean, sitting, an extra. */
export type Pose = { act: string; hold?: string; bend?: number; sit?: boolean; prop?: string };
import { K } from './palette';
import { BOAT } from '../../../core/domain/map/world-map';

/**
 * @param {object} deps
 * @param {object} deps.kit  art/scene-kit.js instance
 */
export function createInhabitants({ kit }: { kit: SceneKit }) {
  const { TOPS } = kit;

  /* ---- living world: inhabitants resolved by the environmental simulation (life.js) ----
   * Each slot is one inhabitant with a role, a region, the region stage it appears from (1 open · 2 growing ·
   * 3 complete), an outdoor spot and, where practical, a door. PODLIFE.resolve() decides deterministically
   * whether they are outside, sheltering or indoors and what they are doing. Changes between renders are
   * animated as walking in or out of the door (no pathfinding: one short straight move, then a fade). */
  const LIFE: Inhabitant[] = [
    {
      id: 'baker',
      role: 'baker',
      region: 'village',
      min: 1,
      at: [320, 1286],
      shelter: [333, 1275],
      door: [351, 1272],
      home: 'b-bakery',
      holds: { sell: 'tray', carry: 'tray' },
      look: { skin: 0, top: TOPS[4], hat: 'chef', apron: '#fff' },
    },
    {
      id: 'garden',
      role: 'householder',
      region: 'village',
      min: 1,
      at: [14, 1366],
      door: [34, 1348],
      home: 'h-v0',
      d: -0.4,
      look: { skin: 3, top: TOPS[5], hat: 'kerchief', hatC: K.yel, dress: true },
      umb: K.coral,
    },
    {
      id: 'kidA',
      role: 'child',
      variant: 'a',
      region: 'village',
      min: 2,
      at: [176, 1356],
      door: [212, 1406],
      home: 'h-v5',
      group: 'kids',
      look: { kid: true, skin: 2, top: TOPS[1] },
    },
    {
      id: 'kidB',
      role: 'child',
      variant: 'b',
      region: 'village',
      min: 2,
      at: [232, 1352],
      door: [212, 1406],
      home: 'h-v5',
      group: 'kids',
      flip: true,
      d: -0.45,
      look: { kid: true, skin: 4, top: TOPS[3], bun: true, dress: true },
    },
    {
      id: 'yard',
      role: 'farmer',
      variant: 'yard',
      region: 'village',
      min: 2,
      at: [290, 1364],
      door: [318, 1328],
      home: 'h-v2',
      flip: true,
      d: -0.7,
      look: { skin: 1, top: TOPS[6], hat: 'brim', hatC: K.ochreS },
    },
    {
      id: 'elder',
      role: 'elder',
      region: 'village',
      min: 3,
      at: [374, 1370],
      door: [356, 1356],
      home: 'h-v3',
      d: -1,
      look: { skin: 1, top: TOPS[2], hat: 'kerchief', hatC: K.teal, dress: true },
    },
    {
      id: 'bees',
      role: 'farmer',
      variant: 'bees',
      region: 'fields',
      min: 1,
      at: [74, 934],
      label: 'role_beekeeper',
      d: -0.6,
      look: { skin: 3, top: TOPS[4], hat: 'brim', hatC: '#fff' },
    },
    {
      id: 'picnic',
      role: 'picnicker',
      region: 'fields',
      min: 2,
      at: [52, 1006],
      special: 'picnic',
    },
    {
      id: 'field',
      role: 'farmer',
      variant: 'field',
      region: 'fields',
      min: 3,
      at: [130, 790],
      door: [338, 814],
      look: { skin: 2, top: TOPS[6], hat: 'brim' },
    },
    { id: 'fisher', role: 'fisher', region: 'river', min: 1, at: BOAT, special: 'boat' },
    {
      id: 'buildA',
      role: 'builder',
      variant: 'a',
      region: 'river',
      min: 1,
      at: [240, 594],
      away: [-12, 10],
      look: { skin: 1, top: TOPS[1], hat: 'cap', hatC: K.yel },
    },
    {
      id: 'buildB',
      role: 'builder',
      variant: 'b',
      region: 'river',
      min: 1,
      at: [258, 590],
      away: [10, 10],
      flip: true,
      d: -0.3,
      look: { skin: 3, top: TOPS[0], hat: 'cap', hatC: K.yel },
    },
    {
      id: 'seller',
      role: 'seller',
      region: 'town',
      min: 1,
      at: [366, 298],
      door: [372, 340],
      home: 'h-t5',
      flip: true,
      d: -0.2,
      holds: { sell: 'veg' },
      look: { skin: 2, top: TOPS[5], hat: 'kerchief', hatC: K.yel, apron: K.cream, dress: true },
    },
    {
      id: 'customer',
      role: 'customer',
      region: 'town',
      min: 1,
      at: [332, 304],
      door: [380, 404],
      umb: K.yel,
      look: { skin: 0, top: TOPS[3] },
    },
    {
      id: 'nbA',
      role: 'neighbour',
      region: 'town',
      min: 2,
      at: [312, 256],
      door: [372, 340],
      group: 'nb',
      look: { skin: 4, top: TOPS[0] },
    },
    {
      id: 'nbB',
      role: 'neighbour',
      region: 'town',
      min: 2,
      at: [324, 258],
      door: [372, 340],
      group: 'nb',
      label: null,
      flip: true,
      d: -0.9,
      umb: K.coral,
      look: { skin: 1, top: TOPS[2], bun: true },
    },
    {
      id: 'kidT',
      role: 'child',
      variant: 'town',
      region: 'town',
      min: 3,
      at: [380, 252],
      door: [372, 340],
      flip: true,
      d: -0.3,
      look: { kid: true, skin: 3, top: TOPS[1] },
    },
  ];
  const FOLK_AT: readonly Point[] = [
    [320, 1286],
    [176, 1356],
    [232, 1352],
    [374, 1370],
    [74, 934],
    [232, 902],
    [130, 790],
    [240, 594],
    [44, 548],
    [332, 302],
    [312, 256],
    [378, 252],
    [14, 1366],
    [290, 1364],
    [52, 1006],
    [204, 1378],
  ];

  /** Small props held in the hand (local folk coordinates; the hand is at 3.4,-5.8). */
  const HOLD: Record<string, string> = {
    tray: `<rect x="1" y="-7.4" width="7" height="1.4" rx=".6" fill="${K.woodS}"/><circle cx="3" cy="-8.2" r="1.2" fill="${K.ochre}"/><circle cx="5.8" cy="-8.2" r="1.2" fill="${K.ochreS}"/>`,
    box: `<rect x="2" y="-6.4" width="3.4" height="3.6" rx=".8" fill="${K.ochre}"/>`,
    veg: `<circle cx="4.6" cy="-6.2" r="1.5" fill="${K.coral}"/><path d="M4.6 -7.6l.6-1" stroke="${K.leafS}" stroke-width=".6"/>`,
    crate: `<rect x="1.4" y="-7.6" width="6.4" height="4" rx=".6" fill="${K.wood}"/><rect x="1.4" y="-7.6" width="6.4" height="1.2" fill="${K.woodS}"/><circle cx="3.4" cy="-8.1" r="1" fill="${K.coral}"/><circle cx="5.9" cy="-8.1" r="1" fill="#6FA36A"/>`,
    broom: `<path d="M3.4 -9 9.6 .4" stroke="${K.woodS}" stroke-width=".8"/><path d="M7.8 -.6l3.8-1.3 1.2 2.3-3.8 1.1Z" fill="${K.ochreS}"/>`,
    shovel: `<path d="M3.4 -9 9.2 -.6" stroke="${K.woodS}" stroke-width=".8"/><path d="M8.2 -1.4l2.6-1.6 1.6 2.6-2.6 1.4Z" fill="#8A96A6"/><circle cx="11.8" cy=".2" r="1.1" fill="#fff"/>`,
    rake: `<path d="M3.4 -6 10 2" stroke="${K.woodS}" stroke-width=".8"/><path d="M8.4 1.4l3.6 1.2" stroke="${K.ink}" stroke-width=".8"/>`,
    fork: `<path d="M3.4 -9 10 1" stroke="${K.woodS}" stroke-width=".8"/><path d="M8.6 .4l2.6 1.8M9.4 -.6l2.6 1.8" stroke="${K.ink}" stroke-width=".6"/><ellipse cx="12" cy="1.4" rx="3" ry="1.2" fill="${K.ochre}"/>`,
    basket: `<path d="M1 -6.6h6.4l-1 3.6h-4.4Z" fill="${K.wood}"/><path d="M1.6 -6.6q2.6-3.4 5.2 0" stroke="${K.woodS}" stroke-width=".6" fill="none"/><circle cx="3" cy="-7" r="1.1" fill="${K.coral}"/><circle cx="5.2" cy="-7.2" r="1.1" fill="${K.coral}"/>`,
    logs: `<rect x=".6" y="-7.6" width="7.4" height="1.8" rx=".9" fill="${K.wood}"/><rect x="1.2" y="-6" width="7.4" height="1.8" rx=".9" fill="${K.woodS}"/>`,
    can: `<path d="M1.8 -7h4v3.6h-4Z" fill="${K.teal}"/><path d="M5.8 -6.4l3-2" stroke="${K.teal}" stroke-width=".8"/><g class="f-drops"><circle cx="9.4" cy="-6.6" r=".5" fill="${K.water}"/><circle cx="10" cy="-4.8" r=".5" fill="${K.water}"/><circle cx="9.2" cy="-3" r=".5" fill="${K.water}"/></g>`,
    pot: `<path d="M3 -5.6h3l-.5 2h-2Z" fill="${K.terra}"/><path d="M4.5 -5.6v-2" stroke="${K.leafS}" stroke-width=".7"/><circle cx="4.5" cy="-8" r="1" fill="${K.coral}"/>`,
    grain: `<g class="f-grain"><circle cx="5" cy="-4" r=".5" fill="${K.ochreS}"/><circle cx="6" cy="-2.6" r=".5" fill="${K.ochreS}"/><circle cx="4.6" cy="-1.4" r=".5" fill="${K.ochreS}"/></g>`,
    snowball: `<circle cx="4.2" cy="-6.4" r="1.4" fill="#fff"/>`,
    lantern: `<path d="M3.4 -5v1.2" stroke="${K.ink}" stroke-width=".5"/><rect class="w-lamp" x="2.2" y="-3.9" width="2.4" height="3" rx=".6"/>`,
    hammer: `<path d="M3.4 -6 6.6 -1.8" stroke="${K.woodS}" stroke-width=".8"/><rect x="5.4" y="-3" width="3" height="1.4" rx=".4" fill="${K.ink}" transform="rotate(-36 6.9 -2.3)"/>`,
    plank: `<rect x="-2" y="-9.4" width="16" height="2.4" rx="1" fill="${K.wood}"/>`,
    jar: `<rect x="2.4" y="-7" width="2.6" height="3" rx=".6" fill="${K.yel}"/><rect x="2.4" y="-7.5" width="2.6" height=".9" fill="${K.coral}"/>`,
  };
  /** Kite: a prop held at the hand but drawn outside the swinging arm. */
  const KITE = `<path d="M3.4 -6 15 -28" stroke="#fff" stroke-width=".35"/><g class="f-kite"><path d="M15 -32l3.2 4-3.2 4-3.2-4Z" fill="${K.coral}"/><path d="M15 -32l3.2 4H15Z" fill="${K.yel}"/><path d="M15 -24q-1 2 0 3t0 3" stroke="${K.ink}" stroke-width=".4" fill="none"/></g>`;
  /** Activity → pose: act classes (CSS loops), hand prop, static lean, sitting. */
  const POSE: Record<string, Pose> = {
    carry: { act: 'work', hold: 'tray' },
    sell: { act: 'give', hold: 'box' },
    sellBusy: { act: 'give', hold: 'crate' },
    pack: { act: 'work', hold: 'crate', bend: 10 },
    setup: { act: 'work', hold: 'crate' },
    buy: { act: 'give', hold: 'box' },
    errand: { act: 'walk', hold: 'basket' },
    homeward: { act: 'walk', hold: 'lantern' },
    chat: { act: 'talk' },
    stretch: { act: 'stretch' },
    shovel: { act: 'work', hold: 'shovel', bend: 14 },
    firewood: { act: 'walk', hold: 'logs' },
    plant: { act: 'work', hold: 'pot', bend: 18 },
    water: { act: 'idle', hold: 'can' },
    sweep: { act: 'sweep', hold: 'broom' },
    sit: { act: 'wave', sit: true },
    puddle: { act: 'hop' },
    snowman: { act: 'work', hold: 'snowball' },
    snowball: { act: 'give', hold: 'snowball' },
    kite: { act: 'idle', prop: KITE },
    leaves: { act: 'hop' },
    ball: { act: 'hop' },
    play: { act: 'hop' },
    splash: { act: 'hop' },
    feed: { act: 'work', hold: 'grain' },
    hay: { act: 'work', hold: 'fork' },
    harvest: { act: 'work', hold: 'basket', bend: 12 },
    sow: { act: 'work', hold: 'grain' },
    rake: { act: 'work', hold: 'rake' },
    bees: { act: 'work' },
    honey: { act: 'give', hold: 'jar' },
    hammer: { act: 'work', hold: 'hammer', bend: 16 },
  };

  return { LIFE, FOLK_AT, HOLD, POSE };
}
