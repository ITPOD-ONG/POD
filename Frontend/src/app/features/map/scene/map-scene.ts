/*
 * The map picture (prototype book.js mapArt() with the Plus scenes, ported verbatim and checked against the prototype
 * by the map parity tests): ground, fields, river, road, buildings, landmarks, trees, the inhabitants and animals of
 * the living world, seasonal and festive scenes, fog over the regions not open yet, and the region ribbons.
 *
 *   createMapScene({ W, t, reduced, timeNow, currentIdx, ws, roadIndex }) → { simulate, mapArt, mapLayers }
 *     simulate()   the living world for the current world state (W.life; the previous result moves to W.lifePrev)
 *     mapArt()     the svg.map-art content: everything that stands up is depth-sorted by its ground line
 *     mapLayers()  the light, weather and sky layers over it (atmosphere.ts)
 *
 * Decorative only: nothing here reads or writes lessons, XP, rewards or progression.
 */
import { createCinematicScene } from './cinematic';
import type { WeatherSnapshot } from '../../../core/domain/map/weather';
import { sceneLife, type Move, type SceneDeps } from './scene-world';
import {
  BAKERY,
  BOAT,
  CROW,
  FIELDS,
  FOUNTAIN,
  GATE,
  HAY,
  HIVES,
  LAMPS,
  MH,
  MILL,
  MW,
  N,
  NEST,
  POPLARS,
  REGIONS,
  ROUTE,
  SIGN,
  STALLS,
  T_HOUSES,
  TOWER,
  V_HOUSES,
  WELL,
  regionAt,
  type Region,
  type RegionId,
} from '../../../core/domain/map/world-map';
import { PLANKS, type RegionInfo } from '../../../core/domain/map/map-progress';
import {
  distPoly,
  nth,
  scatter,
  smooth,
  type Point,
  type ScatterPoint,
} from '../../../core/domain/map/geometry';
import * as life from '../../../core/domain/map/life';
import { gStops, rd } from '../art/draw-kit';
import { esc } from '../art/escape';
import { K } from './palette';
import { createSceneKit } from './scene-kit';
import { createLandmarks } from './landmarks';
import { createInhabitants, type Inhabitant, type LifeId } from './inhabitants';
import { createPlusArt, type CatPose } from './plus-art';
import type { Season } from '../../../core/domain/map/weather';
import { createAtmosphere, roofDrips } from './atmosphere';
import { createHamlets } from './hamlets';

type Regions = Record<RegionId, RegionInfo>;
/** Adds a depth-sorted item (ground line y, markup) for an inhabitant or animal, optionally as a regional vignette. */
type Push = (
  y: number,
  svg: string,
  reg: RegionId,
  min: number,
  group?: string,
  cls?: string,
) => void;
/** Adds a depth-sorted scenery item, optionally as a regional vignette. */
type Add = (y: number, svg: string, reg?: RegionId) => void;
/** Podi's seasonal reaction when nothing else is going on (Plus). */
const SEASON_PODI: Partial<Record<Season, life.PodiContext>> = { autumn: 'leaf', spring: 'bloom' };

/** The map's tappable reactions (Living Picture-Book): small, optional delights that never block learning. */
export const REACT_IDS = [
  'mill',
  'bell',
  'stork',
  'ducks',
  'kids',
  'dog',
  'cat',
  'birds',
  'cow',
  'rabbit',
  'fish',
  'bloom',
  'lamp',
  'wave',
] as const;
export type ReactId = (typeof REACT_IDS)[number];
/** A reaction shown on the map: which one, and where (map units). */
export type Reaction = Readonly<{ id: ReactId; at: Point }>;
type React = Readonly<{
  id: ReactId;
  reg: RegionId;
  min: number;
  at: Point | (() => Point);
  when?: () => boolean;
}>;

/** Where the yard cat can be tapped, by where it is (CAT draws it there). */
const CAT_AT: Readonly<Record<life.Ambient['cat'], Point>> = {
  window: [338, 1382],
  sun: [296, 1338],
  porch: [296, 1338],
  prowl: [272, 1386],
};

/** The villagers' whereabouts for the Design Lab readout: how many are out, sheltering or in, and each listed one. */
export type LifeReadout = Readonly<{
  out: number;
  shelter: number;
  in: number;
  /** The weather that sent someone under a roof or indoors, if any. */
  weather: life.Why | null;
  night: boolean;
  rows: readonly Readonly<{ label: string; place: life.Place; act: string }>[];
}>;
type Critter = { flip?: boolean; d?: number; hat?: boolean };

export function createMapScene(deps: SceneDeps) {
  const { W, t, reduced, timeNow, currentIdx, ws: WS, roadIndex: roadTo } = deps;
  /** The learning path's map (stones on the road, the world stretched for them); off on the classic map. */
  const STEPS_ON = !WS.plain;
  const RIVER_Y = 476; // ground line the river, its banks, the bridge and everything on the water move by
  const KIT = createSceneKit({ W });
  const { snowy, groundC, bld, roofFor, SKINS, TOPS, folk, hen, sheep, stork, duck } = KIT;
  const {
    bakery,
    well,
    mill,
    hives,
    crow,
    boat,
    sign,
    tower,
    fountain,
    stalls,
    gate,
    haystack,
    nest,
    poplar,
    lamp,
    bridgeMap,
  } = createLandmarks({ W, kit: KIT });
  const { LIFE, FOLK_AT, HOLD, POSE } = createInhabitants({ kit: KIT });
  let TREES: Readonly<{ x: number; y: number; s: number }>[] | null = null;
  function trees() {
    if (TREES) return TREES;
    const marks = [
      WELL,
      BAKERY,
      MILL,
      HIVES,
      CROW,
      SIGN,
      TOWER,
      FOUNTAIN,
      STALLS,
      GATE,
      NEST,
      ...HAY,
      ...V_HOUSES,
      ...T_HOUSES,
      ...LAMPS,
      ...POPLARS,
      ...FOLK_AT,
    ];
    const ok = (x: number, y: number) =>
      !(y > 458 && y < 600) &&
      distPoly(x, y, ROUTE) > 30 &&
      N.every((n) => Math.hypot(n[0] - x, n[1] - y) > 60) &&
      Math.hypot(x - 232, y - 96) > 78 &&
      marks.every((m) => Math.hypot(m[0] - x, m[1] - y) > 28) &&
      !(x > 172 && x < 228 && y > 1300) &&
      !(x > 190 && x < 290 && y > 870 && y < 930) &&
      plusClear(x, y);
    TREES = scatter(11, 70, MW, MH, ok, 20);
    return TREES;
  }
  const GROW = [0.5, 0.72, 0.88, 1];
  /** Round two-tone tree in 3/4 view: shade canopy + lit canopy towards the light, trunk, cast shadow.
   *  Returns [groundY, svg] so it can be depth-sorted with the buildings. */
  function treeArt(p: ScatterPoint, i: number, R: Regions) {
    const reg = regionAt(p.y),
      ri = R[reg.id],
      g = reg.future ? 0.9 : GROW[ri.stage];
    const growing = W.fresh.grown.includes(reg.id),
      g0 = growing && W.prevStages ? GROW[W.prevStages[reg.id] || 0] : g;
    const r = 6 + p.s * 6,
      light = p.s > 0.78,
      cy = p.y - r - 3;
    const A = W.life?.amb,
      wrap = (inner: string) =>
        `<g class="w-tree${growing ? ' is-growing' : ''}" style="--g:${g};--g0:${g0}">${inner}</g>`;
    // Evergreens keep the winter map alive: under snow three of every four trees are snow-laden pines (and taller).
    if (snowy() ? i % 4 !== 3 : i % 4 === 0)
      return wrap(X.conifer(p.x, p.y, rd((0.7 + p.s * 0.55) * (snowy() ? 1.18 : 1)), i));
    if (A?.bareTrees) return wrap(X.bareTree(p.x, p.y, r));
    const blos = A && A.blossom && i % 3 !== 1 ? X.blossom(p.x, cy, r, i) : '';
    const fruit =
      reg.id === 'fields' && ri.stage >= 2 && i % 3 === 0 && W.wx.season !== 'winter' && !snowy()
        ? (
            [
              [-0.3, -0.2],
              [0.25, 0.1],
              [-0.05, 0.35],
            ] as const
          )
            .map(
              ([dx, dy]) =>
                `<circle cx="${rd(p.x + dx * r)}" cy="${rd(cy + dy * r)}" r="1.3" fill="${K.coral}"/>`,
            )
            .join('')
        : '';
    return (
      `<g class="w-tree${growing ? ' is-growing' : ''}" style="--g:${g};--g0:${g0}"><ellipse cx="${rd(p.x + 3)}" cy="${rd(p.y + 0.5)}" rx="${rd(r * 0.85)}" ry="${rd(r * 0.28)}" fill="${K.ink}" opacity=".12"/>` +
      `<rect x="${rd(p.x - 1.2)}" y="${rd(p.y - 5)}" width="2.4" height="5" fill="${K.woodS}"/><g class="w-sway" style="--d:${-Number(((i * 0.37) % 4).toFixed(2))}s">` +
      `<circle class="${light ? 'tC' : 'tA'}" cx="${p.x}" cy="${rd(cy)}" r="${rd(r)}"/><circle class="${light ? 'tD' : 'tB'}" cx="${rd(p.x - r * 0.2)}" cy="${rd(cy - r * 0.22)}" r="${rd(r * 0.7)}"/>${fruit}${blos}</g></g>`
    );
  }

  const FLOWER_C = ['#FFC83D', '#E2725B', '#FBF8F3', '#9C8CC9'];
  function flowers(R: Regions) {
    let s = '';
    REGIONS.forEach((reg, ri) => {
      const info = R[reg.id];
      if (info.stage < 2) return;
      const n = info.stage === 3 ? 16 : 7,
        fresh = W.fresh.grown.includes(reg.id);
      const pts = scatter(
        200 + ri,
        n,
        MW,
        reg.y1 - reg.y0,
        (x, y) => {
          const Y = y + reg.y0;
          return (
            !(Y > 458 && Y < 600) &&
            distPoly(x, Y, ROUTE) > 22 &&
            N.every((m) => Math.hypot(m[0] - x, m[1] - Y) > 52)
          );
        },
        24,
      );
      pts.forEach((p, k) => {
        const y = p.y + reg.y0;
        s += WS.g(y, flowerArt(p.x, y, k, fresh));
      });
    });
    return s;
  }
  /** One small flower (four colours in turn); `fresh` blooms it in. */
  const flowerArt = (x: number, y: number, k: number, fresh: boolean) => {
    const c = FLOWER_C[k % 4];
    return (
      `<g class="w-flower${fresh ? ' is-blooming' : ''}" style="--d:${(k * 0.06).toFixed(2)}s"><path d="M${x} ${rd(y + 3)}v-3" stroke="${K.leafS}" stroke-width=".9"/>` +
      (
        [
          [-2.2, 0],
          [2.2, 0],
          [0, -2],
        ] as const
      )
        .map(
          ([dx, dy]) => `<circle cx="${rd(x + dx)}" cy="${rd(y + dy - 1)}" r="1.9" fill="${c}"/>`,
        )
        .join('') +
      `<circle cx="${x}" cy="${rd(y - 1.2)}" r=".9" fill="${K.yelS}"/></g>`
    );
  };

  /** Fog over regions that are not open yet: picture-book cloud flats (lit puffs over a pale shade band). */
  const FOG_AT: Record<RegionId, Point> = {
    village: [12, 1290],
    fields: [12, 966],
    river: [12, 448],
    town: [250, 204],
    camp: [12, 150],
  }; // Opus: fields pill lifted clear of the FALU/SAT ribbon
  /** Locked-region veil (Phase 4.2). One continuous cloud layer instead of one rectangle per region: the cloud art is
   *  painted opaque once and its density (future .62, locked .8) is blended through a single vertical gradient mask, so
   *  stacked regions no longer show hard horizontal seams or doubled opacity. Only the lower edge keeps the scalloped
   *  cloud bank. A region that has just opened still clears on its own (w-fog is-clearing), exactly as before. */
  function fog(R: Regions) {
    const dens = (st: string) => (st === 'future' ? 0.5 : 0.62); // Opus: enchanted mist, the land stays faintly visible
    const lockPill = (reg: Region) => {
      const tx = esc(t(`r_${reg.id}`).toUpperCase()),
        lw = tx.length * 7.4 + 40,
        [lx, ly] = WS.at(FOG_AT[reg.id]);
      return (
        `<g class="w-locktag" transform="translate(${lx} ${ly})"><rect x=".8" y="2.2" width="${lw}" height="24" rx="12" fill="#0E1622" opacity=".25"/><rect width="${lw}" height="24" rx="12" fill="#243349"/><rect x="1.6" y="1.6" width="${lw - 3.2}" height="20.8" rx="10.4" fill="none" stroke="#E9B949" stroke-opacity=".7" stroke-width=".8"/>` +
        `<circle cx="17.5" cy="12" r="8.4" fill="#E9B949"/><path d="M15 11.6v-1.7a2.5 2.5 0 0 1 5 0v1.7M14.1 11.6h6.8v5h-6.8Z" stroke="#243349" stroke-width="1.4" fill="none" stroke-linejoin="round"/>` +
        `<text x="31" y="16.2" font-family="system-ui,Segoe UI,sans-serif" font-size="10" font-weight="800" letter-spacing="1.2" fill="#F7EBD0">${tx}</text></g>`
      );
    };
    // Opus veil: one soft mist with NO per-region density steps and NO straight or scalloped edge. Its mask is a long,
    // smooth fade (denser far away, lighter towards the open land) plus irregular soft billows of different sizes and
    // heights straddling the margin, so the mist ends in a cloudy, organic fringe. Inside, seeded drifting puffs give
    // it depth; in snow the mist is a cool lilac so it still reads over white land.
    const mistC = snowy() ? '#CDD2EC' : '#EBECF5';
    const veil = (id: string, y0: number, y1: number, d0: number, d1: number, fadeIn: boolean) => {
      const H = y1 - y0,
        fb = y1 + 34,
        off = (y: number) => rd(Math.min(1, Math.max(0, (y - (y0 - 10)) / (fb - y0 + 10))));
      const stops = (
        fadeIn
          ? ([
              [y0 - 10, 0],
              [y0 + 70, d0],
            ] as const)
          : ([[y0 - 10, d0]] as const)
      ).concat([
        [y1 - 150, d1],
        [y1 - 40, d1 * 0.55],
        [fb, 0],
      ] as const);
      const billows = Array.from({ length: 8 }, (_, i) => {
        const bx = rd(-18 + i * 57 + (((i * 31) % 3) - 1) * 9),
          by = rd(y1 - 30 + (((i * 37) % 5) - 2) * 11);
        return `<ellipse cx="${bx}" cy="${by}" rx="${46 + ((i * 29) % 36)}" ry="${26 + ((i * 17) % 22)}" fill="url(#${id}b)"/>`;
      }).join('');
      const puffs = scatter(
        300 + y0,
        Math.max(4, Math.round(H / 70)),
        MW,
        Math.max(20, H - 40),
        () => true,
        60,
      )
        .map(
          (p, i) =>
            `<ellipse class="w-mistpuff" style="--d:${((-i * 2.3) % 11).toFixed(1)}s" cx="${p.x}" cy="${rd(p.y + y0 + 10)}" rx="${62 + ((i * 37) % 48)}" ry="${26 + ((i * 23) % 20)}" fill="url(#w-mistp)"/>`,
        )
        .join('');
      return (
        `<defs><linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="0" y1="${y0 - 10}" x2="0" y2="${fb}">${stops.map(([y, d]) => `<stop offset="${off(y)}" stop-color="#fff" stop-opacity="${rd(d)}"/>`).join('')}</linearGradient>` +
        `<radialGradient id="${id}b">${gStops([
          [0, '#FFFFFF', d1 * 0.9],
          [0.6, '#FFFFFF', d1 * 0.42],
          [1, '#FFFFFF', 0],
        ] as const)}</radialGradient>` +
        `<mask id="${id}" maskUnits="userSpaceOnUse" x="-40" y="${y0 - 20}" width="${MW + 80}" height="${fb - y0 + 80}"><rect x="-40" y="${y0 - 20}" width="${MW + 80}" height="${fb - y0 + 80}" fill="url(#${id}g)"/>${billows}</mask></defs>` +
        `<g mask="url(#${id})"><rect x="-40" y="${y0 - 20}" width="${MW + 80}" height="${fb - y0 + 80}" fill="${mistC}"/>${puffs}</g>`
      );
    };
    let s = `<defs><radialGradient id="w-mistp">${gStops([
      [0, '#FFFFFF', 0.7],
      [1, '#FFFFFF', 0],
    ] as const)}</radialGradient></defs>`;
    const still = WS.REGIONS.filter(
      (reg) => ['locked', 'future'].includes(R[reg.id].st) && !W.fresh.opened.includes(reg.id),
    ).sort((a, b) => a.y0 - b.y0);
    const first = still[0],
      last = still[still.length - 1];
    if (first && last) {
      const top = first.y0,
        bot = last.y1;
      s += `<g class="w-fog w-fog-veil">${veil('w-fogm', top, bot, 0.68, 0.54, top > 0)}</g>${still.map(lockPill).join('')}`;
    }
    WS.REGIONS.filter((reg) => W.fresh.opened.includes(reg.id)).forEach((reg) => {
      const d = dens(R[reg.id].st);
      s += `<g class="w-fog is-clearing">${veil('w-fogc' + reg.id, reg.y0, reg.y1, d, d, true)}${lockPill(reg)}</g>`;
    });
    return s;
  }

  const PUDDLES = [
    [90, 1300, 9],
    [236, 1222, 7],
    [292, 1110, 8],
    [214, 1004, 6],
    [118, 900, 8],
    [204, 790, 7],
    [206, 650, 6],
    [246, 402, 7],
    [196, 300, 8],
    [176, 1262, 6],
    [150, 822, 5],
    [228, 700, 6],
    [120, 1376, 5],
  ] as const;
  // River droplets: small expanding rings on the water while it rains (varied timing, never in sync).
  const RIVER_DROPS = [
    [40, 506],
    [128, 520],
    [176, 498],
    [236, 540],
    [272, 512],
    [330, 530],
    [372, 500],
    [92, 540],
    [20, 488],
    [70, 522],
    [150, 540],
    [214, 508],
    [300, 496],
    [352, 546],
    [390, 520],
    [254, 528],
  ] as const;
  // Opus: puddles carry a sky reflection and two staggered ripple rings each, so rain reads on the ground at a glance.
  const puddles = () =>
    W.wx.condition === 'rain' || W.wx.condition === 'storm'
      ? PUDDLES.map(([x, y, r], i) =>
          WS.g(
            y,
            `<ellipse cx="${x}" cy="${rd(y + 0.6)}" rx="${r + 5}" ry="${rd(r * 0.62)}" fill="#7E9CB0" opacity=".55"/><ellipse cx="${x}" cy="${y}" rx="${r + 4}" ry="${rd(r * 0.55)}" fill="#A9C3D2"/><ellipse cx="${rd(x - r * 0.35)}" cy="${rd(y - r * 0.16)}" rx="${rd(r * 0.5)}" ry="${rd(r * 0.13)}" fill="#fff" opacity=".55"/>` +
              [0, 1]
                .map(
                  (j) =>
                    `<ellipse class="w-ripple" cx="${x}" cy="${y}" rx="${r}" ry="${rd(r * 0.45)}" fill="none" stroke="#fff" stroke-width="1" style="--d:${rd((-i * 1.37 - j * 1.1) % 3.4)}s;--t:${(2.2 + (i % 3) * 0.5).toFixed(1)}s"/>`,
                )
                .join(''),
          ),
        ).join('') +
        WS.g(
          RIVER_Y,
          RIVER_DROPS.map(
            ([x, y], i) =>
              `<ellipse class="w-ripple is-drop" cx="${x}" cy="${y}" rx="4.6" ry="1.6" fill="none" stroke="#EAF3F6" stroke-width=".8" style="--d:${rd((-i * 0.83) % 2.9)}s;--t:${(1.6 + (i % 4) * 0.4).toFixed(2)}s"/>`,
          ).join(''),
        )
      : '';
  /** Region name on a small painted ribbon. */
  const label = (x: number, y: number, txt: string, anchor = 'middle') => {
    const t = esc(txt.toUpperCase()),
      w = t.length * 7.6 + 18,
      x0 = anchor === 'start' ? x - 9 : anchor === 'end' ? x - w + 9 : x - w / 2;
    return (
      `<g class="w-ribbon"><path d="M${rd(x0 - 5)} ${y - 9}h5v14h-5l3-7Z" fill="${K.tealS}"/><path d="M${rd(x0 + w + 5)} ${y - 9}h-5v14h5l-3-7Z" fill="${K.tealS}"/>` +
      `<rect x="${rd(x0)}" y="${y - 12}" width="${rd(w)}" height="16" rx="3" fill="${K.teal}"/><rect x="${rd(x0)}" y="${y + 1}" width="${rd(w)}" height="3" rx="1.5" fill="${K.tealS}"/>` +
      `<text x="${rd(x0 + w / 2)}" y="${y}" text-anchor="middle" font-family="system-ui,Segoe UI,sans-serif" font-size="9.5" font-weight="800" letter-spacing="1.4" fill="${K.cream}">${t}</text></g>`
    );
  };

  /* ---- living world: the inhabitants (cast, clothes, held props, poses): art/inhabitants.js ---- */
  /* ================================================================== PLUS · Phase 4.1 living world expansion
   * Living Picture-Book Plus only. Art: plus-art.js (PODPLUS) · rules: life-plus.js · motion: plus.css.
   * Decorative only: nothing here reads or writes lessons, XP, rewards, streaks or progression. Every new
   * element is flat SVG with transform/opacity loops: bounded, paused off-screen, still in calm/reduced motion. */
  const X = createPlusArt({ snowy, bld, sheep });
  Object.assign(HOLD, X.HOLD());
  Object.assign(POSE, {
    walkDog: { act: 'walk', hold: 'leash' },
    deliver: { act: 'walk' },
    herd: { act: 'walk', hold: 'crook' },
    herdHome: { act: 'walk', hold: 'crook' },
    carrySeedlings: { act: 'walk', hold: 'seedTray' },
    carryVeg: { act: 'walk', hold: 'vegCrate' },
    carryHarvest: { act: 'walk', hold: 'pumpkinB' },
    lightLamps: { act: 'idle', hold: 'pole' },
    chase: { act: 'hop', hold: 'net' },
    weed: { act: 'work', hold: 'hoe', bend: 16 },
    harvestVeg: { act: 'work', hold: 'basket', bend: 14 },
  });
  const baker = nth(LIFE, 0);
  if (baker.holds) baker.holds['carry'] = 'breadBasket'; // the baker's dawn round: a basket of fresh loaves
  /** 14 more inhabitants (31 in all). Never all outside at once: each follows its own context rule (life-plus.js). */
  LIFE.push(
    {
      id: 'veg',
      role: 'gardener',
      region: 'village',
      min: 1,
      at: [44, 1262],
      door: [34, 1348],
      home: 'h-v0',
      d: -0.3,
      look: { skin: 2, top: TOPS[2], hat: 'brim', hatC: K.ochre, id: 'r-wave' },
    },
    {
      id: 'dogw',
      role: 'dogwalker',
      region: 'village',
      min: 2,
      at: [190, 1282],
      door: [74, 1372],
      home: 'h-v1',
      stroll: [50, -12, 18],
      pet: true,
      umb: K.teal,
      look: { skin: 4, top: TOPS[6], hat: 'cap', hatC: K.tealS },
    },
    {
      id: 'milk',
      role: 'milkman',
      region: 'village',
      min: 1,
      at: [240, 1304],
      door: [212, 1406],
      home: 'h-v5',
      flip: true,
      look: { skin: 1, top: TOPS[4], hat: 'cap', hatC: '#5B87B5' },
    },
    {
      id: 'meadow',
      role: 'meadow',
      region: 'village',
      min: 2,
      at: [190, 1076],
      door: [318, 1328],
      home: 'h-v2',
      d: -0.5,
      look: { kid: true, skin: 1, top: TOPS[2], bun: true, dress: true },
    },
    { id: 'sled', role: 'sledder', region: 'village', min: 2, at: [206, 1068], special: 'sled' },
    {
      id: 'shep',
      role: 'shepherd',
      region: 'fields',
      min: 2,
      at: [278, 916],
      away: [14, 8],
      flip: true,
      stroll: [-16, -4, 22],
      look: { skin: 3, top: TOPS[4], hat: 'brim', hatC: '#6E4F28' },
    },
    {
      id: 'carry',
      role: 'carrier',
      region: 'fields',
      min: 2,
      at: [304, 846],
      door: [338, 814],
      stroll: [26, -4, 15],
      d: -0.2,
      look: { skin: 0, top: TOPS[5], hat: 'cap', hatC: K.coral },
    },
    { id: 'row', role: 'rower', region: 'river', min: 2, at: [246, 538], special: 'row' },
    { id: 'cyc', role: 'cyclist', region: 'town', min: 2, at: [174, 384], special: 'cyc' },
    {
      id: 'lamp',
      role: 'lamplighter',
      region: 'town',
      min: 1,
      at: [190, 318],
      door: [130, 352],
      flip: true,
      look: { skin: 4, top: TOPS[0], hat: 'cap', hatC: K.ink },
    },
    { id: 'cafe', role: 'cafe', region: 'town', min: 2, at: [258, 302], special: 'cafe' },
    {
      id: 'care',
      role: 'caretaker',
      region: 'town',
      min: 1,
      at: [160, 422],
      door: [130, 352],
      d: -0.8,
      look: { skin: 2, top: TOPS[6], hat: 'cap', hatC: K.yelS },
    },
    {
      id: 'shop',
      role: 'shopper',
      region: 'town',
      min: 2,
      at: [296, 318],
      door: [380, 404],
      umb: K.teal,
      flip: true,
      d: -0.6,
      look: { skin: 3, top: TOPS[1], hat: 'kerchief', hatC: K.coral, dress: true },
    },
    {
      id: 'sit',
      role: 'sitter',
      region: 'town',
      min: 3,
      at: [226, 284],
      door: [130, 352],
      d: -1.4,
      look: { skin: 0, top: TOPS[6], hat: 'brim', hatC: K.ink },
    },
  );
  /** Every id is in LIFE, so each lookup is defined. */
  const LIFE_BY = Object.fromEntries(LIFE.map((s) => [s.id, s])) as Record<LifeId, Inhabitant>;
  /** Spots kept clear of trees so the new scenes read (trees() rejects candidates near these). */
  const PLUS_MARKS = [
    [44, 1262],
    [190, 1282],
    [240, 1304],
    [190, 1076],
    [278, 916],
    [304, 846],
    [190, 318],
    [160, 422],
    [296, 318],
    [226, 284],
    [258, 302],
    [174, 384],
    [214, 380],
    [334, 1184],
    [58, 1346],
    [40, 1310],
    [284, 1392],
    [346, 1000],
    [372, 1046],
    [140, 574],
    [110, 590],
    [84, 324],
    [206, 258],
    [258, 332],
    [296, 288],
    [356, 822],
  ] as const;
  const PLUS_RECTS = [
    [6, 1232, 70, 1278],
    [192, 806, 306, 864],
    [140, 828, 196, 892],
    [96, 294, 176, 356],
    [318, 1092, 400, 1190],
    [300, 842, 386, 866],
    [168, 1050, 238, 1090],
  ] as const;
  const plusClear = (x: number, y: number) =>
    PLUS_MARKS.every((m) => Math.hypot(m[0] - x, m[1] - y) > 24) &&
    !PLUS_RECTS.some(([a, b, c, d]) => x > a - 6 && x < c + 6 && y > b - 4 && y < d + 14);
  const rich = () => W.detail !== 'lite';

  const STROLL = new Set([
    'walkDog',
    'herd',
    'herdHome',
    'carrySeedlings',
    'carryVeg',
    'carryHarvest',
  ]);
  /** A continuous to-and-fro stroll: the outer group travels, the inner one turns round at each end. */
  function plusStroll(slot: Inhabitant, r: life.Resolution, svg: string) {
    if (!slot.stroll || r.place !== 'out' || !STROLL.has(r.act)) return svg;
    const [dx, dy, dur] = slot.stroll;
    return `<g class="p-stroll" style="--sx:${dx}px;--sy:${dy}px;--sd:${dur}s;--d:${slot.d || 0}s"><g class="p-face">${svg}</g></g>`;
  }
  const dogOut = () => {
    const r = sceneLife(W).res.dogw;
    return isVisible(r) && (r.act === 'walkDog' || r.act === 'homeward');
  };
  /** Props that belong to a new activity (the dog on its lead, the milk cart, the butterfly being chased…). */
  function plusExtras(slot: Inhabitant, r: life.Resolution, [x, y]: Point) {
    if (slot.pet && r.act === 'walkDog')
      return `<g id="r-dog" class="w-react-t">${X.dog(x + 7.4, y + 1, 'walk')}</g>`;
    if (slot.pet && r.act === 'homeward') {
      const left = homeVec(slot, slot.at)[0] < 0;
      return `<g id="r-dog" class="w-react-t">${X.dog(x + (left ? -8 : 8), y + 1, 'walk', left)}</g>`;
    }
    if (r.act === 'deliver') return X.milkCart(x - 14, y);
    if (r.act === 'chase') return X.butterfly(x + 14, y - 19, K.yel, slot.d || 0);
    if (r.act === 'sweep' && slot.id === 'care' && W.wx.season !== 'autumn')
      return `<ellipse cx="${x + 12}" cy="${y + 1}" rx="4" ry="1" fill="#E6DCC3" opacity=".9"/>`;
    return '';
  }
  const CAT: Record<life.Ambient['cat'], readonly [number, number, number, CatPose, number]> = {
    window: [337.4, 1389.6, 0.55, 'sleep', 1394.6],
    sun: [296, 1346, 0.8, 'sleep', 1346.5],
    porch: [296, 1346, 0.8, 'sit', 1346.5],
    prowl: [272, 1395, 0.8, 'prowl', 1399.8],
  };
  const orbit = (cx: number, cy: number, r: number, d: number) =>
    `<g transform="translate(${cx} ${cy})"><g class="a-orbit" style="--d:${d}s">` +
    [0, 1, 2]
      .map(
        (i) =>
          `<g transform="rotate(${i * 115}) translate(${r} 0) rotate(90)"><g class="a-swallow" style="--d:${-i * 0.2}s">${X.swallow(i)}</g></g>`,
      )
      .join('') +
    `</g></g>`;
  const roostBird = (x: number, y: number) =>
    `<path d="M${x - 1.8} ${y}q1.8-2.6 3.6 0Z" fill="${K.ink}"/><path d="M${x - 0.6} ${y}q.6-.9 1.2 0Z" fill="#fff"/><path d="M${x + 1.6} ${y - 0.6}l1.4.8" stroke="${K.ink}" stroke-width=".5"/>`;
  /** A stork gliding home to the nest at dusk (spring–autumn). */
  const nestReturn = () =>
    `<g class="a-land"><g transform="translate(${NEST[0] + 2} ${NEST[1] - 40})"><path d="M-2 -2Q-8 -10 -13 -6Q-8 -3 -2 0Z" fill="#FBF8F3"/><path d="M-6 0q6-3 12 0-6 2-12 0Z" fill="#FBF8F3"/>` +
    `<path d="M6 -.4q3-1 5-.6l3 .4-3 .6" stroke="${K.coral}" stroke-width="1" fill="none"/><path d="M-2 -2Q4 -10 10 -8Q5 -3 -2 0Z" fill="${K.ink}"/></g></g>`;

  /** New inhabitants with their own rig (sled, bicycle, rowing boat, café table) and the new animals. */
  function plusLife(R: Regions, push: Push) {
    const L = sceneLife(W),
      A = L.amb,
      res = L.res,
      c = L.ctx,
      st = (id: RegionId) => R[id].stage,
      sn = snowy(),
      s = W.wx.season;
    if (isVisible(res.sled)) {
      const [x, y] = LIFE_BY.sled.at,
        g = res.sled.gear;
      push(
        y,
        `<g class="p-sledrun">${X.sled(x, y, folk(x - 2, y - 4, { kid: true, skin: 2, top: TOPS[0], sit: true, act: 'idle', gear: g }))}</g>` +
          folk(x + 16, y - 6, {
            kid: true,
            skin: 4,
            top: TOPS[1],
            act: 'wave',
            gear: g,
            flip: true,
            d: -0.4,
          }),
        'village',
        2,
      );
    }
    if (isVisible(res.cyc)) {
      const [x, y] = LIFE_BY.cyc.at;
      push(
        y,
        `<g class="p-lane" style="--lx:58px;--ld:15s"><g class="p-face"><g transform="translate(${x} ${y})">${X.cyclist({ skin: SKINS[1], top: TOPS[3], hat: K.coral })}</g></g></g>`,
        'town',
        2,
      );
    }
    if (isVisible(res.row)) {
      const [x, y] = LIFE_BY.row.at;
      push(
        y,
        `<g class="p-lane is-slow" style="--lx:42px;--ld:34s"><g class="p-face"><g transform="translate(${x} ${y})">${X.rowboat(SKINS[3], TOPS[5])}</g></g></g>`,
        'river',
        2,
      );
    }
    if (st('town') >= 2 && !sn && !c.wet && (A.cafeOpen || isVisible(res.cafe))) {
      const [x, y] = LIFE_BY.cafe.at,
        g = res.cafe.gear,
        on = isVisible(res.cafe);
      const guests = on
        ? folk(x - 8, y + 2, { skin: 1, top: TOPS[3], sit: true, act: 'talk', gear: g, d: -0.3 }) +
          folk(x + 9, y + 2, {
            skin: 4,
            top: TOPS[1],
            sit: true,
            act: 'talk',
            flip: true,
            bun: true,
            gear: g,
            d: -1.2,
          })
        : '';
      push(y + 2, X.cafeTable(x, y, guests), 'town', 2);
    }
    // Animals: each one's presence follows the same context as the people (night, storm, snow, season).
    {
      const [x, y, k, pose, z] = CAT[A.cat];
      push(
        z,
        `<g id="r-cat" class="w-react-t"><g transform="translate(${x} ${y}) scale(${k})">${X.cat(0, 0, pose)}</g></g>`,
        'village',
        1,
      );
    }
    if (!dogOut() && A.kennelDog)
      push(
        1186,
        `<g id="r-dog" class="w-react-t">${sn || c.wet || c.cold ? `<circle cx="334.4" cy="1181.6" r="1.9" fill="${X.F.fur}"/><circle cx="335.2" cy="1181.2" r=".4" fill="${K.ink}"/><ellipse cx="336.2" cy="1182" rx=".9" ry=".7" fill="${X.F.fur}"/>` : X.dog(345, 1188, 'lie', true)}</g>`,
        'village',
        1,
      );
    if (A.rabbits && st('fields') >= 1)
      push(
        1004,
        `<g id="r-rabbit" class="w-react-t">${X.rabbit(340, 998, 0)}${X.rabbit(355, 1004, -1.3, true)}</g>`,
        'fields',
        1,
      );
    if (A.cows && st('fields') >= 2)
      push(
        852,
        `<g id="r-cow" class="w-react-t">${X.cow(228, 846, 0)}${X.cow(266, 852, -2.2, true)}${s === 'spring' ? X.cow(286, 842, -1, false, true) : ''}</g>`,
        'fields',
        2,
      );
    if (A.lambs) push(924, X.lamb(240, 922, -0.4) + X.lamb(258, 918, -1.6, true), 'fields', 2);
    if (A.chicks)
      push(
        1388,
        X.chick(266, 1384, 0) + X.chick(259, 1387, -0.7) + X.chick(272, 1387, -1.4),
        'village',
        2,
      );
    if (A.sparrows === 'roof')
      push(
        1338.5,
        `<g id="r-birds" class="w-react-t">${X.sparrow(314, 1304.4, 0)}${X.sparrow(323, 1303.6, -1.1, true)}</g>`,
        'village',
        1,
      );
    if (A.sparrows === 'feeder')
      push(
        1395.5,
        `<g id="r-birds" class="w-react-t">${X.sparrow(280.6, 1379, 0)}${X.sparrow(288, 1379, -0.9, true)}${X.sparrow(276, 1395, -1.8)}</g>`,
        'village',
        1,
      );
    if (A.swallows === 'roost')
      push(
        1356.5,
        roostBird(354, 1332) + roostBird(360, 1331.6) + roostBird(366, 1332),
        'village',
        1,
      );
    if (A.pigeons && st('town') >= 1)
      push(
        294,
        X.pigeon(292, 286, 0) + X.pigeon(302, 291, -1.2, true) + X.pigeon(286, 294, -2),
        'town',
        1,
      );
    if (A.squirrel)
      push(
        1046,
        X.squirrel(372, 1046) + `<circle cx="378" cy="1046" r=".9" fill="#8E6634"/>`,
        'village',
        1,
      );
    if (A.fishJump && st('river') >= 1)
      push(
        522,
        `<g id="r-fish" class="w-react-t">${X.fish(160, 512, -2)}${X.fish(270, 506, -5.5)}${X.fish(296, 522, 0)}</g>`,
        'river',
        1,
      );
    if (A.dragonflies && st('river') >= 1 && rich())
      push(
        556,
        X.dragonfly(112, 548, 0) + X.dragonfly(254, 556, -2.3) + X.dragonfly(318, 552, -4.1),
        'river',
        1,
      );
    if (A.moths && rich())
      push(
        1312,
        LAMPS.slice(5)
          .map(([x, y], i) => X.moth(x + 1, y - 7, -i * 0.9) + X.moth(x - 2, y - 4, -i * 0.9 - 1.6))
          .join(''),
        'village',
        1,
      );
    if (A.rooster) push(1238.5, X.rooster(66, 1234), 'village', 1);
    if (A.nestReturn && A.storkNest) push(1300, nestReturn(), 'village', 1);
  }

  /** Flower bed by the lane: tulips in spring, mixed blooms in summer, asters in autumn, straw mulch or snow in winter. */
  function flowerBed(x: number, y: number) {
    const A = sceneLife(W).amb,
      sn = snowy(),
      s = W.wx.season;
    let f = `<ellipse cx="${x}" cy="${y}" rx="17" ry="5" fill="${X.F.soilS}"/><ellipse cx="${x}" cy="${y - 0.8}" rx="16" ry="4.4" fill="${sn ? '#FBFBF8' : X.F.soil}"/>`;
    const pts = [
      [-11, 0],
      [-6, -2],
      [-1, 1],
      [4, -1.6],
      [9, 0.6],
      [13, -1],
      [-8.6, 2],
      [1.6, 2.4],
      [7, 2.4],
    ] as const;
    if (!sn && A.tulips)
      f += pts
        .map(([dx, dy], i) => X.tulip(x + dx, y + dy + 1, nth(X.FLOWERS, nth([0, 4, 1, 3], i % 4))))
        .join('');
    else if (!sn && s === 'summer')
      f += pts.map(([dx, dy], i) => X.bloom(x + dx, y + dy, nth(X.FLOWERS, i % 5), 0.8)).join('');
    else if (!sn && s === 'autumn')
      f += pts
        .map(([dx, dy], i) =>
          X.bloom(x + dx, y + dy, i % 2 ? ['#9C8CC9', '#7D6EAD'] : ['#E5BD5C', '#C99A3A'], 0.7),
        )
        .join('');
    else if (!sn)
      f += pts
        .slice(0, 6)
        .map(
          ([dx, dy]) =>
            `<path d="M${x + dx - 1.6} ${y + dy}h3.2" stroke="${X.F.straw}" stroke-width="1.1" stroke-linecap="round"/>`,
        )
        .join('');
    if (!sn && (A.tulips || s === 'summer'))
      f += `<g class="p-flyaway">${X.butterfly(x + 2, y - 6, K.yel, 0)}</g>`; // flies off when the bed is tapped
    return f;
  }
  const drips = (x: number, y: number) =>
    `<g class="p-drip">${[-8, -1, 6].map((dx, i) => `<rect x="${x + dx}" y="${y + 7.6}" width=".6" height="1.8" rx=".3" fill="#9DB6C4" style="--d:${-i * 0.33}s"/>`).join('')}</g>`;

  /* ================================================================== Phase 4.3 — winter storytelling
   * Ordinary winter: snow-dusted wildlife (hares, a fox, robins at the feeder). Festive winter (preview: Lab →
   * festive, or ?festive=on; auto = 1 Dec – 6 Jan): two decorated trees, fairy lights on three houses and the
   * market, wreaths on two doors, a few presents, and Santa hats on just one hare and one robin. */
  const festive = () =>
    W.wx.season === 'winter' &&
    (W.festive === 'on' ||
      (W.festive === 'auto' &&
        (() => {
          const d = new Date();
          return d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6);
        })()));
  /** The three houses that carry fairy lights along their eaves. */
  const EAVE_HOUSES = [nth(V_HOUSES, 0), nth(V_HOUSES, 2), nth(V_HOUSES, 3)];
  const XMAS = [
    [252, 1374, 1.5],
    [108, 298, 1.2],
  ] as const;
  const FAIRY_C = ['#FFD86B', '#FF9E5E', '#FFF1B8', '#E86A55'];
  /** Bulb positions of every festive light string (also used by the night glow layer). */
  function festivePts() {
    const sag = (x0: number, x1: number, y: number, dip: number, n: number): Point[] =>
      Array.from({ length: n + 1 }, (_, i) => {
        const t = i / n;
        return [rd(x0 + (x1 - x0) * t), rd(y + dip * Math.abs(Math.sin(Math.PI * 2 * t)))];
      });
    const eaves = EAVE_HOUSES.map(([x, y]) => sag(x - 13, x + 13, y + 10 - 12 + 2.6, 1.8, 8));
    const trees = XMAS.map(([x, y, k]) =>
      (
        [
          [-6.5, -7, 6.5, -5],
          [-5, -13.5, 5, -12],
          [-3.4, -19.5, 3, -18.6],
        ] as const
      ).map(([a, b, c]) => sag(x + a * k, x + c * k, y + b * k, 1.2 * k, 4)),
    );
    return { eaves, trees, market: sag(334, 388, 268, 2.2, 12) };
  }
  const bulbs = (pts: readonly Point[]) =>
    pts
      .map(
        ([x, y], i) =>
          `<circle class="w-fairy${i % 3 ? '' : ' is-tw'}" cx="${x}" cy="${y}" r="1.25" fill="${nth(FAIRY_C, i % 4)}" style="--d:${(-(i * 0.53) % 3).toFixed(2)}s"/>`,
      )
      .join('');
  const wire = (pts: readonly Point[]) =>
    `<path d="M${pts.map((p) => p.join(' ')).join('L')}" stroke="#3B4A3C" stroke-width=".35" fill="none" opacity=".7"/>`;
  const santaHat = (x: number, y: number, k = 1) =>
    `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-2 0Q-.4 -4.8 3 -3.4 1.6 -1.8 2.1 0Z" fill="#D8433A"/><path d="M-.6 -1.6Q.6 -3.6 2.4 -3.3" stroke="#B5332C" stroke-width=".5" fill="none"/><rect x="-2.5" y="-.7" width="5" height="1.4" rx=".7" fill="#FBFBF8"/><circle cx="3.1" cy="-3.4" r=".8" fill="#FBFBF8"/></g>`;
  function xmasTree(x: number, y: number, k: number, pts: readonly (readonly Point[])[]) {
    const T = (by: number, w: number, h: number) => {
      const L = rd(x - w * k),
        Rr = rd(x + w * k),
        B = rd(y + by * k),
        Tp = rd(y + (by - h) * k);
      return (
        `<path d="M${L} ${B}L${x} ${Tp}L${Rr} ${B}Z" fill="#2B654B"/><path d="M${L} ${B}L${x} ${Tp}L${rd(x - w * 0.12 * k)} ${B}Z" fill="#3D825D"/>` +
        `<path d="M${rd(x - w * 0.45 * k)} ${rd(y + (by - h * 0.5) * k)}L${x} ${Tp}L${rd(x + w * 0.45 * k)} ${rd(y + (by - h * 0.5) * k)}Q${x} ${rd(y + (by - h * 0.38) * k)} ${rd(x - w * 0.45 * k)} ${rd(y + (by - h * 0.5) * k)}Z" fill="#FCFCFA"/>`
      );
    };
    const balls = (
      [
        [-4.6, -5.6, '#D8433A'],
        [3.6, -8.4, '#FFC83D'],
        [-2.4, -11.2, '#2A8C86'],
        [3, -14, '#D8433A'],
        [-1.6, -17.4, '#FFC83D'],
        [5.4, -4.6, '#2A8C86'],
      ] as const
    )
      .map(
        ([dx, dy, c]) =>
          `<circle cx="${rd(x + dx * k)}" cy="${rd(y + dy * k)}" r="${rd(1.05 * k)}" fill="${c}"/><circle cx="${rd(x + dx * k - 0.35)}" cy="${rd(y + dy * k - 0.35)}" r="${rd(0.32 * k)}" fill="#fff" opacity=".8"/>`,
      )
      .join('');
    const gifts = (
      [
        [-7, '#D8433A', '#FFC83D'],
        [-3.2, '#2A8C86', '#FBF8F3'],
        [5.6, '#FFC83D', '#D8433A'],
      ] as const
    )
      .map(([dx, c, rb], i) => {
        const gw = (i === 1 ? 3.4 : 2.8) * k,
          gx = rd(x + dx * k);
        return `<rect x="${gx}" y="${rd(y - gw + 0.6)}" width="${rd(gw)}" height="${rd(gw)}" rx=".4" fill="${c}"/><path d="M${rd(gx + gw / 2)} ${rd(y - gw + 0.6)}v${rd(gw)}M${gx} ${rd(y - gw / 2 + 0.6)}h${rd(gw)}" stroke="${rb}" stroke-width=".6"/>`;
      })
      .join('');
    return (
      `<g class="w-xmas"><ellipse cx="${rd(x + 2)}" cy="${rd(y + 0.8)}" rx="${rd(11 * k)}" ry="${rd(2.4 * k)}" fill="#1E2A3B" opacity=".14"/><ellipse cx="${x}" cy="${rd(y + 0.4)}" rx="${rd(9 * k)}" ry="${rd(2 * k)}" fill="#FCFCFA"/>` +
      `<rect x="${rd(x - 1.3 * k)}" y="${rd(y - 3 * k)}" width="${rd(2.6 * k)}" height="${rd(3 * k)}" fill="#7A5030"/>` +
      T(-2.4, 9.4, 10) +
      T(-8.6, 7.4, 9.4) +
      T(-14.4, 5.4, 8.6) +
      pts.map(wire).join('') +
      balls +
      pts.map(bulbs).join('') +
      `<path class="w-xstar" d="M${x} ${rd(y - 25.6 * k)}l${rd(1 * k)} ${rd(2 * k)} ${rd(2.2 * k)}.3-${rd(1.6 * k)} ${rd(1.5 * k)}.4 ${rd(2.2 * k)}-${rd(2 * k)}-${rd(1 * k)}-${rd(2 * k)} ${rd(1 * k)}.4-${rd(2.2 * k)}-${rd(1.6 * k)}-${rd(1.5 * k)} ${rd(2.2 * k)}-.3Z" fill="#FFD86B" stroke="#E2A72A" stroke-width=".4"/>` +
      gifts +
      `</g>`
    );
  }
  const wreath = (x: number, y: number) =>
    `<g class="w-wreath"><circle cx="${x}" cy="${y}" r="2.1" fill="none" stroke="#2B654B" stroke-width="1.7"/><circle cx="${x}" cy="${y}" r="2.1" fill="none" stroke="#4C9468" stroke-width=".7" stroke-dasharray=".9 1.1"/>` +
    `<circle cx="${rd(x - 1.4)}" cy="${rd(y - 1.2)}" r=".4" fill="#D8433A"/><circle cx="${rd(x + 1.6)}" cy="${rd(y - 0.6)}" r=".4" fill="#D8433A"/><path d="M${rd(x - 1.4)} ${rd(y + 2.4)}l1.4-1 1.4 1-.5 1.4-.9-.8-.9.8Z" fill="#D8433A"/></g>`;
  function hare(x: number, y: number, o: Critter = {}) {
    const f = o.flip ? -1 : 1;
    return (
      `<g class="w-hare" style="--d:${o.d || 0}s"><g transform="translate(${x} ${y}) scale(${f} 1)"><ellipse cx=".4" cy=".5" rx="4" ry=".9" fill="#1E2A3B" opacity=".12"/>` +
      `<ellipse cx="-.5" cy="-2" rx="3.1" ry="2.3" fill="#C9BFB0"/><ellipse cx="-.9" cy="-2.5" rx="2.5" ry="1.7" fill="#E4DDD2"/><circle cx="-3.4" cy="-2.4" r="1" fill="#FFFFFF"/>` +
      `<g class="w-ears"><ellipse cx="1.7" cy="-6.5" rx=".55" ry="2" fill="#E4DDD2" transform="rotate(-14 1.7 -6.5)"/><ellipse cx="2.8" cy="-6.3" rx=".55" ry="1.9" fill="#C9BFB0" transform="rotate(12 2.8 -6.3)"/></g>` +
      `<circle cx="2.3" cy="-3.7" r="1.65" fill="#E4DDD2"/><circle cx="3" cy="-3.9" r=".32" fill="#1E2A3B"/><circle cx="3.85" cy="-3.3" r=".34" fill="#D99A9A"/>` +
      (o.hat ? santaHat(2.2, -5.1, 0.62) : '') +
      `</g></g>`
    );
  }
  const fox = (x: number, y: number) =>
    `<g class="w-fox"><g transform="translate(${x} ${y})"><ellipse cx="0" cy=".5" rx="5" ry="1" fill="#1E2A3B" opacity=".12"/>` +
    `<g class="w-foxtail"><path d="M-1.2 -.6q-6 1.2-6.6-3.6 2.8 1.6 5.4-.8Z" fill="#C9672F"/><circle cx="-7.2" cy="-3.6" r="1.1" fill="#FBF8F3"/></g>` +
    `<path d="M-2.2 0q-.4-4.8 1.6-6.4 2.8-.6 3.2 1.6l.6 4.8Z" fill="#D9783E"/><path d="M.6 -1q.4-3.2 1.6-4.4.9 1.7.4 4.4Z" fill="#F6EFE6"/>` +
    `<path d="M-.6 -6.4l.9-3.3 1.5 1.9 1.4-1.9.8 3.3q1.7 1.2 2.5 1.5-1.9 1.5-3.8 1.3-2.9 0-3.3-2.8Z" fill="#D9783E"/><path d="M2.6 -5.2q1.6.6 3.5.9-1.6 1.2-3.5.8Z" fill="#F6EFE6"/>` +
    `<circle cx="1.9" cy="-6.6" r=".35" fill="#1E2A3B"/><circle cx="6.1" cy="-4.4" r=".45" fill="#1E2A3B"/><path d="M-.2 -9.2l.5 1.4.9-.7Z" fill="#3A2416"/>` +
    // Opus: a knitted teal-and-gold scarf with a trailing end.
    `<path d="M-1.3 -4.3q2.4 1.4 4.6.2l.3 1.5q-2.5 1.2-5.2-.2Z" fill="#127370"/><path d="M-.4 -3.6l-1.2 3.4 1.5.3 1-3.2Z" fill="#127370"/><path d="M-.2 -3.9h1M1.6 -3.6h1M-1.1 -1.6l1 .2" stroke="#FFC83D" stroke-width=".5"/></g></g>`;
  const robin = (x: number, y: number, o: Critter = {}) =>
    `<g class="w-robin" style="--d:${o.d || 0}s"><g transform="translate(${x} ${y}) scale(${o.flip ? -1 : 1} 1)"><ellipse cx="0" cy=".4" rx="2" ry=".5" fill="#1E2A3B" opacity=".12"/>` +
    `<path d="M-2.6 -1.6l-1.4-.6 1.2 1.2Z" fill="#6B4E38"/><ellipse cx="-.3" cy="-1.8" rx="2" ry="1.6" fill="#7A5B43"/><ellipse cx=".6" cy="-1.5" rx="1.1" ry="1.1" fill="#D9583F"/><circle cx="1.2" cy="-3" r="1.05" fill="#7A5B43"/>` +
    `<circle cx="1.5" cy="-3.2" r=".22" fill="#1E2A3B"/><path d="M2.2 -3l.9.2-.9.3Z" fill="#E2A72A"/><path d="M-.4 -.4v.8M.4 -.4v.8" stroke="#6B4E38" stroke-width=".3"/>` +
    (o.hat ? santaHat(1.1, -3.7, 0.42) : '') +
    `</g></g>`;
  /** Winter vignettes for plusStatic's depth-sorted list. */
  /** Opus winter set dressing: snow-forest edges that frame the open land (deliberate rows, partly cut by the map
   *  edge, skipping fields, hives and houses), soft snowbanks with frost-lavender shadow, and a snowman. */
  const PINE_EDGES = [
    [8, 815, 895, 0, 1],
    [8, 945, 1065, 0, 1],
    [8, 1235, 1290, 0, 1],
    [392, 676, 1080, 1, 0],
    [392, 1150, 1225, 1, 0],
  ] as const;
  const DRIFTS = [
    [52, 1036, 26],
    [210, 930, 18],
    [372, 1092, 22],
    [132, 1238, 20],
    [246, 1006, 14],
    [86, 790, 16],
  ] as const;
  const drift = (x: number, y: number, w: number) =>
    `<ellipse cx="${rd(x + w * 0.12)}" cy="${rd(y + 0.6)}" rx="${rd(w * 1.05)}" ry="${rd(w * 0.16)}" fill="#AEB8E6" opacity=".5"/>` +
    `<path d="M${rd(x - w)} ${y}C${rd(x - w * 0.6)} ${rd(y - w * 0.34)} ${rd(x - w * 0.1)} ${rd(y - w * 0.42)} ${rd(x + w * 0.25)} ${rd(y - w * 0.3)}C${rd(x + w * 0.6)} ${rd(y - w * 0.2)} ${rd(x + w * 0.85)} ${rd(y - w * 0.1)} ${rd(x + w)} ${y}Z" fill="#FDFEFF"/>` +
    `<path d="M${rd(x + w * 0.1)} ${rd(y - w * 0.3)}C${rd(x + w * 0.5)} ${rd(y - w * 0.2)} ${rd(x + w * 0.8)} ${rd(y - w * 0.1)} ${rd(x + w)} ${y}H${rd(x + w * 0.2)}Z" fill="#DCE2F6"/>`;
  function storySnowman(x: number, y: number) {
    const hat = festive()
      ? santaHat(x + 0.4, y - 17.6, 1.25)
      : `<rect x="${rd(x - 3)}" y="${rd(y - 21.4)}" width="6" height="4.6" rx=".6" fill="#2A2F3D"/><rect x="${rd(x - 4.4)}" y="${rd(y - 17.2)}" width="8.8" height="1.3" rx=".6" fill="#2A2F3D"/><rect x="${rd(x - 3)}" y="${rd(y - 18.4)}" width="6" height="1" fill="#C8573F"/>`;
    return (
      `<g class="w-snowman"><ellipse cx="${rd(x + 2.5)}" cy="${rd(y + 0.6)}" rx="9" ry="2" fill="#AEB8E6" opacity=".55"/>` +
      `<path d="M${rd(x - 4)} ${rd(y - 9)}l-6 -4.4M${rd(x - 8.6)} ${rd(y - 12.6)}l-1.4 -1.6M${rd(x + 4)} ${rd(y - 9.4)}l5.6 -5" stroke="#7A5030" stroke-width=".9" stroke-linecap="round"/>` +
      `<circle cx="${x}" cy="${rd(y - 4.6)}" r="5.6" fill="#FDFEFF"/><path d="M${rd(x + 1)} ${rd(y - 9.6)}a5.6 5.6 0 0 1 0 10.4 5.6 5.6 0 0 0 0-10.4Z" fill="#D3DAF2"/>` +
      `<circle cx="${x}" cy="${rd(y - 12.4)}" r="4.2" fill="#FDFEFF"/><circle cx="${rd(x + 1.6)}" cy="${rd(y - 12)}" r="3" fill="#D3DAF2" opacity=".6"/>` +
      `<circle cx="${x}" cy="${rd(y - 18.2)}" r="3.2" fill="#FDFEFF"/>` +
      `<circle cx="${rd(x - 1.1)}" cy="${rd(y - 18.8)}" r=".45" fill="#1E2A3B"/><circle cx="${rd(x + 1.2)}" cy="${rd(y - 18.8)}" r=".45" fill="#1E2A3B"/><path d="M${x} ${rd(y - 17.9)}l3.4 .8-3.4.6Z" fill="#EE8A3A"/>` +
      `<circle cx="${x}" cy="${rd(y - 13)}" r=".5" fill="#1E2A3B"/><circle cx="${x}" cy="${rd(y - 11)}" r=".5" fill="#1E2A3B"/>` +
      `<path d="M${rd(x - 3.4)} ${rd(y - 15.6)}q3.4 1.6 6.8 0l.2 1.5q-3.6 1.6-7.2 0Z" fill="#127370"/><path d="M${rd(x + 1.6)} ${rd(y - 14.6)}l1 4.2 1.4-.3-.6-4.2Z" fill="#127370"/><path d="M${rd(x - 2)} ${rd(y - 15)}h1M${rd(x + 0.6)} ${rd(y - 15)}h1" stroke="#FFC83D" stroke-width=".55"/>` +
      hat +
      `</g>`
    );
  }
  /** Opus winter light: modelled snow instead of a flat white sheet — frost-lavender pools where forest edges and
   *  banks shade the ground, warm sunlit crests in the open, and a scatter of tiny glints that twinkle (static when
   *  calm or reduced motion, hidden in Lite). Drawn on the ground, under everything that stands up. */
  function snowLight() {
    const pool = (cx: number, cy: number, rx: number, ry: number, o = 1) =>
      WS.g(
        cy,
        `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#w-snsh)" opacity="${o}"/>`,
      );
    const sun = (cx: number, cy: number, rx: number, ry: number) =>
      WS.g(cy, `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#w-snsun)"/>`);
    const glints = scatter(77, 30, MW, MH - 700, (x, y) => distPoly(x, y + 660, ROUTE) > 26, 34)
      .map((p, i) =>
        WS.g(
          p.y + 657.6,
          `<path class="w-glint" style="--d:${-Number(((i * 1.37) % 5).toFixed(2))}s" d="M${rd(p.x)} ${rd(p.y + 657.6)}l.55 1.85 1.85.55-1.85.55-.55 1.85-.55-1.85-1.85-.55 1.85-.55Z" fill="#FFFFFF" stroke="#9DB0E6" stroke-width=".35"/>`,
        ),
      )
      .join('');
    return (
      `<defs><radialGradient id="w-snsh"><stop offset="0" stop-color="#AEB9E8" stop-opacity=".72"/><stop offset=".6" stop-color="#BFC9EE" stop-opacity=".34"/><stop offset="1" stop-color="#C9D1F1" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="w-snsun"><stop offset="0" stop-color="#FFF6E0" stop-opacity=".95"/><stop offset=".55" stop-color="#FFF9EC" stop-opacity=".5"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient></defs>` +
      // Shade pools only where something casts it (the forest edges); open land gets soft sunlit crests, never stripes.
      pool(0, 858, 74, 84) +
      pool(0, 1008, 70, 96) +
      pool(0, 1262, 60, 52) +
      pool(400, 878, 78, 236) +
      pool(400, 1188, 60, 74) +
      sun(214, 792, 120, 70) +
      sun(150, 1150, 104, 70) +
      sun(262, 1332, 96, 56) +
      sun(236, 300, 110, 62) +
      `<g class="w-glints">${glints}</g>`
    );
  }
  function winterScene(add: Add, townOpen: boolean) {
    let j = 0;
    // Two-deep forest edge: tall pines cut by the map edge, a smaller row stepping in where the land allows.
    PINE_EDGES.forEach(([x, y0, y1, right, front]) => {
      const dir = right ? -1 : 1;
      for (let y = y0; y <= y1; y += 16, j++) {
        const bx = x + dir * ((j % 3) * 5 - 8),
          by = y + (j % 3) * 2;
        add(by, X.conifer(bx, by, rd(1.5 + ((j * 7) % 5) * 0.13), j));
        if (front && j % 2 === 0) {
          const fy = by + 8;
          add(
            fy,
            X.conifer(x + dir * (17 + (j % 4) * 2.5), fy, rd(0.95 + ((j * 3) % 4) * 0.1), j + 41),
          );
        }
      }
    });
    DRIFTS.forEach(([x, y, w]) => {
      add(y - 2, drift(x, y, w));
    });
    add(1040, storySnowman(354, 1038), 'fields');
    add(
      1014,
      hare(332, 1008, { d: -1.2, hat: festive() }) + hare(346, 1014, { flip: true, d: -4.6 }),
      'fields',
    );
    add(824, fox(58, 822), 'fields');
    add(
      1397,
      robin(274, 1395, { d: -0.8 }) + robin(294, 1396, { flip: true, d: -2.9, hat: festive() }),
    );
    if (!festive()) return;
    const F = festivePts();
    XMAS.forEach(([x, y, k], i) => {
      if (!i || townOpen) add(y + 0.6, xmasTree(x, y, k, nth(F.trees, i)));
    });
    F.eaves.forEach((pts, i) => {
      const [, , hy] = [0, ...nth(EAVE_HOUSES, i)];
      add(hy + 10.3, wire(pts) + bulbs(pts));
    });
    if (!townOpen) return;
    add(296, wire(F.market) + bulbs(F.market));
    [nth(T_HOUSES, 1), nth(T_HOUSES, 4)].forEach(([x, y]) => {
      add(y + 10.3, wreath(x, y + 10 - 8.4));
    });
  }
  /** Night glow for the festive bulbs (drawn in the lights layer, above the night tint). */
  function festiveGlow() {
    if (!festive()) return '';
    const F = festivePts(),
      town = W.R.town.st !== 'locked',
      all = [
        ...F.eaves.flat(),
        ...nth(F.trees, 0).flat(),
        ...(town ? [...nth(F.trees, 1).flat(), ...F.market] : []),
      ];
    return (
      `<g class="w-festglow">${all
        .filter((_, i) => i % 2 === 0)
        .map(([x, y], i) =>
          WS.g(
            y,
            `<circle cx="${x}" cy="${y}" r="4.2" fill="${nth(FAIRY_C, i % 4)}" opacity=".34"/><circle cx="${x}" cy="${y}" r="1.4" fill="#FFF6D8"/>`,
          ),
        )
        .join('')}` +
      XMAS.filter((_, i) => !i || town)
        .map(([x, y, k]) =>
          WS.g(
            y,
            `<circle cx="${x}" cy="${rd(y - 24.6 * k)}" r="${rd(5 * k)}" fill="#FFD86B" opacity=".35"/>`,
          ),
        )
        .join('') +
      `</g>`
    );
  }

  /** Static scenery with identity (farmstead, barn, town hall, shop signs, fences, garden…), depth-sorted with the rest. */
  function plusStatic(R: Regions) {
    const A = sceneLife(W).amb,
      c = sceneLife(W).ctx,
      s = W.wx.season,
      sn = snowy(),
      lit = sceneLife(W).lit,
      it: [number, string][] = [];
    const open = (id: RegionId) => R[id].st !== 'locked',
      st = (id: RegionId) => R[id].stage;
    const add: Add = (y, svg, reg) => {
      if (svg) it.push([y, reg ? `<g class="w-vig" data-region="${reg}">${svg}</g>` : svg]);
    };
    const isLit = (id: string) => (lit.has(id) ? ' class="is-lit"' : '');
    // Village: a farmstead with a porch (tornác), laundry, kennel, pumpkins; the veg garden, woodpile, flower bed, feeder, dry-stone wall.
    add(
      1128,
      `<g id="h-farm"${isLit('h-farm')}>${bld(366, 1128, { roof: [K.terra, K.terraS], chimney: true, smoke: A.houseSmoke, boxes: true })}` +
        `${X.houseExtras(366, 1128, { rs: K.terraS, shutters: A.shutters, opening: W.shutOpening, shc: K.tealL, porch: true })}</g>`,
    );
    if (A.laundry) add(1160, X.laundry(324, 354, 1160), 'village');
    add(1184, X.kennel(334, 1184));
    if (A.pumpkins)
      add(1173, X.pumpkin(384, 1164) + X.pumpkin(376, 1170, 0.8) + X.pumpkin(391, 1173, 0.7));
    if (A.apples) add(1138, X.appleBasket(346, 1138));
    add(1238, X.wattle(10, 1238, 66, 1238));
    add(1274, X.wattle(10, 1274, 66, 1274));
    add(1346, X.woodpile(58, 1346, s === 'winter' || sn));
    add(1312, `<g id="r-bloom" class="w-react-t">${flowerBed(40, 1310)}</g>`);
    add(1392, X.feeder(284, 1392));
    add(1399.5, X.stoneWall(236, 1399, 296));
    if (A.bakeryOpen) add(1283, X.breadBasket(363, 1283));
    if (sn) winterScene(add, open('town'));
    // Fields: pasture fence, barn with a hay loft, bales, grain sacks at the mill, sunflowers (summer), sheaves (autumn).
    add(814, X.rails(198, 814, 302, 814));
    add(861, X.rails(198, 861, 302, 861));
    add(872, X.barn(166, 872, open('fields')));
    add(890, X.hayBale(148, 882) + X.hayBale(158, 890));
    add(826, X.sack(356, 820, 0) + X.sack(363, 826, 1));
    if (A.sunflowers)
      add(
        863,
        Array.from({ length: 9 }, (_, i) =>
          X.sunflower(rd(308 + i * 8.6), 860 + (i % 2) * 2, i),
        ).join(''),
        'fields',
      );
    if (s === 'autumn' && !sn)
      add(950, X.wheatSheaf(356, 936) + X.wheatSheaf(368, 944) + X.wheatSheaf(344, 950));
    // River: a small pier with a net frame, reeds and cattails along both banks, stepping stones by the bridge.
    add(574, X.pier(140, 574));
    add(590, X.netFrame(110, 590));
    add(
      576,
      (
        [
          [14, 574],
          [124, 568],
          [262, 576],
          [392, 562],
          [30, 472],
          [160, 474],
          [334, 490],
          [372, 472],
        ] as const
      )
        .map(([x, y], i) => X.cattail(x, y, i))
        .join(''),
      'river',
    );
    add(575, X.stones(176, 572) + X.stones(228, 575));
    // Town: the town hall (Városháza / Primăria), a notice board, hanging shop signs, planters, a bench, a low wall.
    add(352, `<g id="h-hall"${isLit('h-hall')}>${X.townHall(130, 352, open('town'))}</g>`);
    add(324, X.noticeBoard(84, 324));
    if (open('town'))
      T_HOUSES.forEach(([x, y, , awn], k) => {
        if (!awn) return;
        const yt = y + 10 - (14 + (k % 2) * 3);
        add(
          y + 10.2,
          X.shopSign(
            x + 12,
            yt + 1,
            X.ICON[nth(['cup', 'book', 'key'] as const, [0, 3, 5].indexOf(k))],
          ) + (c.wet ? drips(x, y) : ''),
        );
      });
    add(258, X.planter(206, 258, A));
    add(332, X.planter(258, 332, A));
    if (st('town') >= 3) add(286, X.benchArt(226, 286));
    add(450, X.stoneWall(98, 450, 150));
    // Foreground framing: seasonal bushes hugging the map edges.
    if (rich())
      (
        [
          ['l', -2, 1180],
          ['r', 402, 1000],
          ['l', -2, 776],
          ['r', 402, 664],
          ['r', 404, 1384],
        ] as const
      ).forEach(([sd, x, y]) => {
        add(y + 22, X.edgeBush(x, y, sd));
      });
    return it;
  }

  /** Ground-level additions (under everything that stands): far hills, footpaths, garden beds, meadows, micro-events. */
  function plusGround(R: Regions) {
    const A = sceneLife(W).amb,
      sn = snowy();
    const path = (d: string) =>
      `<path d="${d}" fill="none" stroke="#DCCB9E" stroke-width="7" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#EFE3C2" stroke-width="4.4" stroke-linecap="round" transform="translate(-.6 -.8)"/>`;
    // Far hills behind the camp: season-coloured silhouettes whose bases fade into the ground (no straight lower edge).
    const hc = groundC('camp', 1),
      hills =
        `<defs><linearGradient id="w-hillg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hc}"/><stop offset=".5" stop-color="${hc}" stop-opacity=".6"/><stop offset="1" stop-color="${hc}" stop-opacity="0"/></linearGradient></defs>` +
        `<g class="p-far"><path d="M0 46C40 20 80 18 120 32S200 8 250 24 340 14 400 30V104H0Z" fill="url(#w-hillg)" opacity=".5"/><path d="M0 60C50 40 100 44 150 52S240 34 300 46 370 42 400 50V122H0Z" fill="url(#w-hillg)" opacity=".7"/></g>`;
    // Footpaths follow the world point by point (world-space.ts path()), so where the world is stretched they still
    // join the building they lead from to the road.
    let s =
      hills +
      path(WS.path('M351 1275C334 1262 306 1236 278 1206')) +
      path(WS.path('M201 1324Q197 1290 186 1252')) +
      path(WS.path('M364 1132Q330 1136 292 1140')) +
      path(WS.path('M66 1276Q80 1296 100 1300')) +
      (R.town.st !== 'locked' ? path(WS.path('M130 354Q148 320 166 288')) : '');
    // Farmyard and sheep pasture as soft organic patches in the season's own tones (no summer-green or rectangle in snow).
    s +=
      WS.g(
        1150,
        `<ellipse cx="350" cy="1150" rx="46" ry="26" fill="${groundC('village', 1)}" opacity=".3"/>`,
      ) +
      WS.g(
        822,
        `<path d="M204 822C222 806 276 804 296 816S306 854 284 860 214 866 202 850 194 830 204 822Z" fill="${sn ? '#F7F9FE' : '#DDE7AE'}" opacity="${sn ? 0.9 : 0.8}"/>`,
      ) +
      WS.g(1242, X.vegGarden(12, 1242, 54, 28, A.veg, A));
    if (rich() && !sn)
      s +=
        WS.g(1054, X.meadow(176, 1054, 58, 26, 41, A)) +
        WS.g(734, X.meadow(312, 734, 46, 20, 43, A)) +
        WS.g(588, X.meadow(214, 588, 38, 16, 42, A));
    if (sn)
      s += WS.g(
        1066,
        `<ellipse cx="206" cy="1066" rx="38" ry="12" fill="#FBFBF8"/><ellipse cx="200" cy="1062" rx="26" ry="7" fill="#fff"/>`,
      ); // sledging slope
    if (A.footprints) s += footprints();
    if (rich() && W.wx.season === 'autumn' && !sn)
      s += trees()
        .filter((_, i) => i % 3 === 1)
        .slice(0, 18)
        .map((p, i) =>
          WS.g(
            p.y,
            `<ellipse cx="${rd(p.x - 5 + (i % 3) * 4)}" cy="${rd(p.y + 2 + (i % 2))}" rx="1.4" ry=".8" class="${i % 2 ? 'tB' : 'tC'}"/><ellipse cx="${rd(p.x + 6)}" cy="${rd(p.y + 1)}" rx="1.2" ry=".7" class="tD"/>`,
          ),
        )
        .join('');
    if (rich() && A.dew)
      s += (
        [
          [186, 1064],
          [214, 1070],
          [326, 744],
          [340, 748],
          [60, 1296],
          [28, 1290],
          [240, 1112],
          [150, 1180],
          [300, 960],
          [90, 880],
          [228, 596],
        ] as const
      )
        .map(([x, y], i) =>
          WS.g(
            y,
            `<g class="p-dew" style="--d:${(-i * 0.43).toFixed(2)}s"><path d="M${x} ${y - 1.8}l.5 1.3 1.3.5-1.3.5-.5 1.3-.5-1.3-1.3-.5 1.3-.5Z" fill="#fff"/></g>`,
          ),
        )
        .join('');
    if (rich() && !sn)
      s += (
        [
          [150, 1220],
          [250, 1150],
          [88, 1120],
          [330, 1012],
          [40, 960],
          [250, 700],
          [36, 640],
          [300, 420],
          [70, 260],
          [380, 1220],
          [130, 1020],
          [220, 990],
        ] as const
      )
        .map(([x, y], i) =>
          WS.g(
            y,
            `<g class="p-grass" style="--d:${(-i * 0.61).toFixed(2)}s"><path d="M${x} ${y}q-1-4-2.6-6M${x} ${y}q.4-4.6.2-7M${x} ${y}q1.6-3.6 3.2-5" stroke="${K.leafS}" stroke-opacity=".55" stroke-width=".9" fill="none" stroke-linecap="round"/></g>`,
          ),
        )
        .join('');
    return s;
  }
  function footprints() {
    const trail = (x0: number, y0: number, x1: number, y1: number) => {
      const n = Math.floor(Math.hypot(x1 - x0, y1 - y0) / 5),
        a = Math.atan2(y1 - y0, x1 - x0),
        px = -Math.sin(a),
        py = Math.cos(a);
      let s = '';
      for (let i = 0; i < n; i++) {
        const t = i / n,
          o = i % 2 ? 1.3 : -1.3;
        s += `<ellipse cx="${rd(x0 + (x1 - x0) * t + px * o)}" cy="${rd(y0 + (y1 - y0) * t + py * o)}" rx="1.1" ry=".7" fill="#C3CED6"/>`;
      }
      return WS.g(y0, s);
    };
    return (
      trail(60, 1354, 190, 1334) +
      trail(351, 1276, 296, 1300) +
      trail(66, 1278, 100, 1302) +
      trail(166, 424, 214, 404)
    );
  }
  /** Over the river surface: lilies (summer) and rain rings (wet weather). */
  function plusRiver(R: Regions) {
    const A = sceneLife(W).amb;
    let s = '';
    if (A.lilies && R.river.st !== 'locked')
      s += X.lily(140, 542, true) + X.lily(156, 536) + X.lily(60, 546, true) + X.lily(72, 541);
    if (A.riverRain)
      s += (
        [
          [60, 500],
          [130, 522],
          [252, 494],
          [292, 540],
          [352, 488],
          [110, 490],
          [24, 530],
        ] as const
      )
        .map(
          ([x, y], i) =>
            `<ellipse class="w-ripple" cx="${x}" cy="${y}" rx="4" ry="1.6" fill="none" stroke="#fff" stroke-width=".7" style="--d:${-i * 0.45}s"/>`,
        )
        .join('');
    return s;
  }
  /** Ground-fog wisps [x, y, rx, ry, angle]: staggered across the map, each only part of its width. */
  const FOG_WISPS = [
    [70, 1330, 96, 30, -4],
    [300, 1240, 110, 28, 3],
    [150, 1120, 100, 32, -2],
    [340, 1012, 90, 26, 5],
    [70, 930, 112, 30, -6],
    [260, 820, 104, 28, 2],
    [110, 700, 96, 26, -3],
    [330, 620, 100, 30, 4],
    [60, 402, 104, 28, -5],
    [290, 300, 112, 30, 3],
    [140, 156, 100, 26, -2],
  ] as const;
  /** Above everything: swallows wheeling over the village and fields; drifting ground-fog wisps on foggy mornings. */
  function plusTop(R: Regions) {
    const A = sceneLife(W).amb,
      c = sceneLife(W).ctx;
    let s = '';
    if (W.wx.condition === 'rain' || W.wx.condition === 'storm')
      s += roofDrips(R.town.st !== 'locked', WS.g);
    if (A.swallows === 'fly' && rich())
      s +=
        WS.g(1176, `<g class="w-vig" data-region="village">${orbit(214, 1176, 24, 0)}</g>`) +
        (R.fields.st !== 'locked'
          ? WS.g(716, `<g class="w-vig" data-region="fields">${orbit(126, 716, 30, -4)}</g>`)
          : '');
    // Ground fog (Opus): separate soft wisps lying in hollows at staggered places and angles, drifting slowly; never a
    // full-width band and never aligned with a region border.
    if (c.foggy)
      s +=
        `<defs><radialGradient id="p-fogw"><stop offset="0" stop-color="#F6F3EC" stop-opacity=".58"/><stop offset=".6" stop-color="#F6F3EC" stop-opacity=".24"/><stop offset="1" stop-color="#F6F3EC" stop-opacity="0"/></radialGradient></defs><g class="p-fogwisps">` +
        FOG_WISPS.map(([x, y, rx, ry, a], i) =>
          WS.g(
            y,
            `<ellipse class="p-fogwisp" style="--d:${(-i * 2.7).toFixed(1)}s;--dx:${i % 2 ? 9 : -9}px" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${a} ${x} ${y})" fill="url(#p-fogw)"/>`,
          ),
        ).join('') +
        `</g>`;
    return s;
  }
  /** The camp (behind the future-region fog): evergreens, log seats, a canoe and backpacks. */
  const campPlus = () =>
    (
      [
        [168, 64],
        [158, 112],
        [304, 84],
        [318, 44],
        [146, 30],
        [322, 128],
        [186, 156],
        [126, 80],
      ] as const
    )
      .map(([x, y], i) => X.conifer(x, y, 0.9 + (i % 3) * 0.15, i))
      .join('') +
    X.logSeat(204, 124) +
    X.logSeat(236, 126) +
    X.canoe(296, 152) +
    X.backpack(184, 98) +
    X.backpack(191, 100);

  const isVisible = (r: life.Resolution | null | undefined): boolean =>
    !!r && (r.place === 'out' || r.place === 'shelter');
  /** Where an inhabitant stands for a given result (no pathfinding: fixed spots and a midpoint home). */
  function lifePos(slot: Inhabitant, r: life.Resolution): Point {
    if (r.place === 'shelter') return slot.shelter || slot.at;
    if (r.act === 'homeward') {
      const [dx, dy] = homeVec(slot, slot.at);
      return [rd(slot.at[0] + dx * 0.45), rd(slot.at[1] + dy * 0.45)];
    }
    return slot.at;
  }
  /** Vector from a spot to the door; long walks are shortened to a few steps and a fade. */
  function homeVec(slot: Inhabitant, from: Point): Point {
    if (!slot.door) return slot.away || [8, 10];
    const dx = slot.door[0] - from[0],
      dy = slot.door[1] - from[1],
      len = Math.hypot(dx, dy);
    return len > 72 ? [rd((dx / len) * 18), rd((dy / len) * 18)] : [rd(dx), rd(dy)];
  }
  function lifeFolk(slot: Inhabitant, r: life.Resolution, pos: Point) {
    const pz = POSE[r.act] || { act: 'idle' },
      hk = slot.holds?.[r.act] || pz.hold;
    const facing =
      r.act === 'homeward' || r.act === 'errand' ? homeVec(slot, slot.at)[0] < 0 : slot.flip;
    const hold =
      slot.role === 'builder' && r.act === 'carry' ? HOLD['plank'] : (hk && HOLD[hk]) || '';
    return folk(
      pos[0],
      pos[1],
      Object.assign({}, slot.look, {
        act: pz.act,
        hold,
        bend: pz.bend,
        sit: pz.sit,
        gear: r.gear,
        flip: facing,
        d: slot.d || 0,
        umb: slot.umb,
        extra: pz.prop,
      }),
    );
  }
  /** Scene objects that belong to an activity (ball, leaf pile, puddle splash, picnic blanket, bench). */
  const leafPile = (x: number, y: number) =>
    `<g class="l-pile"><ellipse cx="${x + 1}" cy="${y + 0.6}" rx="8" ry="1.8" fill="${K.ink}" opacity=".1"/><path d="M${x - 7} ${y}q3-5 7-5.4 4 .4 7 5.4Z" fill="#D98B3E"/><path d="M${x} ${y - 5.4}q4 .4 7 5.4h-4q-1-3.6-3-5.4Z" fill="#B8692F"/>` +
    `<circle cx="${x - 3}" cy="${y - 2.4}" r="1" fill="${K.yel}"/><circle cx="${x + 2.6}" cy="${y - 3.4}" r=".9" fill="${K.coral}"/></g>`;
  const snowman = (x: number, y: number) =>
    `<g class="l-snowman"><ellipse cx="${x + 2}" cy="${y + 0.6}" rx="7" ry="1.6" fill="${K.ink}" opacity=".12"/><circle cx="${x}" cy="${y - 4.4}" r="4.8" fill="#FBFBF8"/><path d="M${x + 1.4} ${y - 9}a4.8 4.8 0 0 1 0 9.2 6 6 0 0 0 0-9.2Z" fill="#D9E2E6"/>` +
    `<circle cx="${x}" cy="${y - 11.6}" r="3.3" fill="#FBFBF8"/><path d="M${x + 1} ${y - 14.6}a3.3 3.3 0 0 1 0 6 4 4 0 0 0 0-6Z" fill="#D9E2E6"/><path d="M${x + 1} ${y - 11.4}l3.4 .8-3.4.6Z" fill="${K.coral}"/>` +
    `<circle cx="${x - 0.4}" cy="${y - 12.4}" r=".5" fill="${K.ink}"/><circle cx="${x + 1.6}" cy="${y - 12.6}" r=".5" fill="${K.ink}"/><path d="M${x - 3.2} ${y - 14.4}h6.4l-.6-1.2h-5.2Z" fill="${K.ink}"/><path d="M${x - 2.2} ${y - 15.6}v-2.6h4.4v2.6Z" fill="${K.ink}"/>` +
    `<path d="M${x - 2.6} ${y - 8.8}h5.2v1.4h-5.2Z" fill="${K.coral}"/><path d="M${x - 4.6} ${y - 6}l-3.4-2.4M${x + 4.6} ${y - 6}l3.4-2.6" stroke="${K.woodS}" stroke-width=".7" stroke-linecap="round"/></g>`;
  const splash = (x: number, y: number) =>
    `<ellipse cx="${x}" cy="${y}" rx="7" ry="2.2" fill="#9DB6C4" opacity=".8"/><ellipse class="w-ripple" cx="${x}" cy="${y}" rx="5" ry="1.6" fill="none" stroke="#fff" stroke-width=".7"/>`;
  /** The elder's bench, by the doorstep of their house (clear of the bakery's surprise button). */
  const BENCH: Point = [374, 1366];
  const bench = () =>
    `<rect x="${BENCH[0] - 9}" y="${BENCH[1]}" width="18" height="2.4" rx="1" fill="${K.wood}"/><path d="M${BENCH[0] - 7} ${BENCH[1] + 2.4}v4M${BENCH[0] + 7} ${BENCH[1] + 2.4}v4" stroke="${K.woodS}" stroke-width="1.4"/>`;
  function picnicArt(r: life.Resolution) {
    const [x, y] = LIFE_BY.picnic.at;
    return (
      `<g class="l-picnic"><path d="M${x - 14} ${y - 3}h28l4 7h-36Z" fill="${K.cream}"/>` +
      [0, 2, 4]
        .map(
          (i) =>
            `<path d="M${x - 14 + i * 5.6 + (i ? 0.8 : 0)} ${y - 3}h2.8l1.4 7h-3Z" fill="${K.coral}" opacity=".85"/>`,
        )
        .join('') +
      `<path d="M${x + 4} ${y - 1}h6l-1 3.6h-4Z" fill="${K.wood}"/><circle cx="${x + 6}" cy="${y - 1.6}" r="1.2" fill="${K.coral}"/><circle cx="${x + 8.2}" cy="${y - 1.4}" r="1.1" fill="#6FA36A"/>` +
      folk(x - 8, y + 2, { skin: 2, top: TOPS[1], sit: true, act: 'talk', gear: r.gear, d: -0.2 }) +
      folk(x + 14, y + 2, {
        skin: 4,
        top: TOPS[6],
        sit: true,
        act: 'talk',
        flip: true,
        bun: true,
        gear: r.gear,
        d: -1.1,
      }) +
      `</g>`
    );
  }
  function activityExtras(slot: Inhabitant, r: life.Resolution) {
    const [x, y] = lifePos(slot, r);
    const pe = plusExtras(slot, r, [x, y]);
    if (pe) return pe;
    if (r.act === 'puddle') return splash(x + 2, y + 1);
    if (r.act === 'leaves' && slot.id === 'kidA') return leafPile(204, 1350);
    if (r.act === 'sweep') return leafPile(x + 13, y + 2);
    if (r.act === 'splash')
      return `<circle class="w-ripple" cx="${x - 4}" cy="${y - 1}" r="3" fill="none" stroke="#fff" stroke-width=".7"/>`;
    return '';
  }
  /** Animated walk in or out of a door, or a short shift between two spots. Skipped when motion is reduced. */
  const moveWrap = (cls: string, [dx, dy]: readonly [number, number], svg: string) =>
    `<g class="l-move ${cls}" style="--dx:${dx}px;--dy:${dy}px">${svg}</g>`;
  /**
   * Build depth-sorted items for every inhabitant (plus the animals and scene objects whose presence the
   * simulation decides). Returns [[groundY, svg], ...].
   */
  function lifeItems(R: Regions) {
    const L = sceneLife(W),
      A = L.amb,
      prev = W.lifePrev,
      red = reduced(),
      items: [number, string][] = [],
      groups: Record<string, { y: number; reg: RegionId; min: number; svg: string }> = {};
    const st = (id: RegionId) => R[id].stage;
    const arrivingFor = (reg: RegionId, min: number) =>
      !red && (W.fresh.grown.includes(reg) || W.fresh.opened.includes(reg)) && st(reg) === min;
    const push: Push = (y, svg, reg, min, group, cls = '') => {
      if (!svg) return;
      if (group) {
        const g = (groups[group] = groups[group] || { y, reg, min, svg: '' });
        g.svg += svg;
        g.y = Math.max(g.y, y);
        return;
      }
      items.push([
        y,
        `<g class="w-vig${arrivingFor(reg, min) ? ' is-arriving' : ''}${cls ? ' ' + cls : ''}" data-region="${reg}">${svg}</g>`,
      ]);
    };
    W.lanterns = [];
    LIFE.forEach((slot) => {
      if (slot.special) return;
      const r = L.res[slot.id],
        p = prev?.[slot.id];
      let svg = '',
        y = 0,
        mv: Move | null = null,
        shown: life.Resolution | null = null,
        at: Point | null = null;
      if (isVisible(r)) {
        const pos = lifePos(slot, r);
        svg = plusStroll(slot, r, lifeFolk(slot, r, pos) + activityExtras(slot, r));
        y = pos[1];
        shown = r;
        at = pos;
        if (!red && p?.place === 'in') mv = ['is-coming-out', homeVec(slot, pos)];
        else if (!red && p && isVisible(p)) {
          const pp = lifePos(slot, p);
          if (pp[0] !== pos[0] || pp[1] !== pos[1])
            mv = ['is-shifting', [rd(pp[0] - pos[0]), rd(pp[1] - pos[1])]];
        }
      } else if (!red && p && isVisible(p) && (r.place === 'in' || r.place === 'absent')) {
        // Was outside a moment ago: walk to the door (or a few steps away) and fade.
        const pos = lifePos(slot, p);
        svg = lifeFolk(slot, p, pos);
        y = pos[1];
        shown = p;
        at = pos;
        mv = ['is-going-in', homeVec(slot, pos)];
      }
      if (mv) svg = moveWrap(mv[0], mv[1], svg);
      // A carried lantern also lights the light layer (above the night tint) and moves with its walker.
      if (shown && at && shown.act === 'homeward')
        W.lanterns.push({
          x: rd(at[0] + (homeVec(slot, slot.at)[0] < 0 ? -3.4 : 3.4)),
          y: rd(at[1] - 2.4),
          mv,
        });
      push(y, svg, slot.region, slot.min, slot.group);
    });
    // Kids: the ball only while both are playing ball; the group stays tappable.
    const kA = L.res.kidA,
      kB = L.res.kidB;
    const kids = groups['kids'];
    if (kids) {
      const ball =
        kA.act === 'ball' && kB.act === 'ball'
          ? `<g class="w-ball"><circle cx="204" cy="1346" r="2.4" fill="${K.coral}"/><path d="M201.8 1346h4.4" stroke="#fff" stroke-width=".8"/></g>`
          : '';
      kids.svg = `<g class="w-react-t" id="r-kids">${kids.svg}${ball}</g>`;
    }
    Object.values(groups).forEach((g) =>
      items.push([
        g.y,
        `<g class="w-vig${arrivingFor(g.reg, g.min) ? ' is-arriving' : ''}" data-region="${g.reg}">${g.svg}</g>`,
      ]),
    );
    // Special inhabitants and scene objects.
    if (isVisible(L.res.picnic)) push(1008, picnicArt(L.res.picnic), 'fields', 2);
    if (st('village') >= 3) push(BENCH[1], bench(), 'village', 3);
    if (A.snowman && st('village') >= 2) push(1378, snowman(204, 1378), 'village', 2);
    if (A.leafPiles && st('village') >= 1 && L.res.garden.act !== 'sweep')
      push(1372, leafPile(30, 1372), 'village', 1);
    if (A.seedlings && st('village') >= 1)
      push(
        1370,
        [0, 1, 2, 3]
          .map(
            (i) =>
              `<path d="M${6 + i * 6} 1372v-3m0 0q-1.6-1.4-2.4-.4m2.4.4q1.6-1.6 2.4-.6" stroke="${K.leafS}" stroke-width=".8" fill="none" stroke-linecap="round"/>`,
          )
          .join(''),
        'village',
        1,
      );
    // Animals: their presence follows the same context (night, storm, snow, season).
    if (A.hens)
      push(
        1374,
        hen(262, 1366, 0) + hen(276, 1374, -0.8, true) + hen(254, 1378, -1.6),
        'village',
        2,
      );
    if (A.sheep)
      push(
        912,
        sheep(220, 896, 0) + sheep(248, 906, -1.2, true) + sheep(230, 914, -2.4),
        'fields',
        2,
      );
    if (A.wader) push(548, `<g class="w-wade">${stork(44, 548, 'a-fish')}</g>`, 'river', 2);
    // Nocturnal life: an owl on the gate, a hedgehog in the yard, bats round the clock tower.
    if (A.owl) push(GATE[1] - 37, owl(GATE[0], GATE[1] - 37), 'village', 1);
    if (A.hedgehog && st('village') >= 2) push(1376, hedgehog(258, 1376), 'village', 2);
    if (A.bats && st('town') >= 1)
      push(TOWER[1] - 50, bats(TOWER[0] + 14, TOWER[1] - 56), 'town', 1);
    plusLife(R, push);
    if (STEPS_ON) polish(R, push);
    return items;
  }
  const owl = (x: number, y: number) =>
    `<g class="l-owl"><path d="M${x - 3.4} ${y}q-.4-7 3.4-7.6 3.8.6 3.4 7.6Z" fill="#8E6634"/><path d="M${x} ${y - 7.6}q3.8.6 3.4 7.6h-2.2q.6-5-1.2-7.6Z" fill="#6E4F28"/>` +
    `<path d="M${x - 3} ${y - 7.4}l.6-2 1.2 1.6M${x + 3} ${y - 7.4}l-.6-2-1.2 1.6" fill="#6E4F28"/><g class="l-owl-eyes"><circle cx="${x - 1.4}" cy="${y - 5.4}" r="1.3" fill="${K.yel}"/><circle cx="${x + 1.4}" cy="${y - 5.4}" r="1.3" fill="${K.yel}"/>` +
    `<circle cx="${x - 1.3}" cy="${y - 5.3}" r=".55" fill="${K.ink}"/><circle cx="${x + 1.5}" cy="${y - 5.3}" r=".55" fill="${K.ink}"/></g><path d="M${x - 0.5} ${y - 4.2}h1l-.5 1Z" fill="${K.ochre}"/></g>`;
  /** A roe deer (doe), side on: it lowers its head to graze now and then and flicks an ear (styles/path.css). */
  const deer = (x: number, y: number, flip: boolean) =>
    `<g class="w-deer"><g transform="translate(${x} ${y}) scale(${flip ? -1 : 1} 1)"><ellipse cx=".4" cy=".5" rx="6" ry="1.2" fill="${K.ink}" opacity=".12"/>` +
    `<path d="M-3.4 -4.4v4.2M-2.2 -4.2v4M2.4 -4.2v4M3.4 -4.4v4.2" stroke="#7E5230" stroke-width=".8" stroke-linecap="round"/>` +
    `<ellipse cx="0" cy="-5.2" rx="4.6" ry="2.4" fill="#B97A45"/><ellipse cx=".3" cy="-4.3" rx="3.2" ry="1" fill="#E2B98A" opacity=".8"/><ellipse cx="-4.5" cy="-5.8" rx=".9" ry=".75" fill="#FBF8F3"/>` +
    `<g class="w-deerhead"><path d="M2.8 -6.4 4.6 -9.8 6.2 -9.2 4.6 -5.4Z" fill="#B97A45"/><ellipse cx="6.2" cy="-9.9" rx="2" ry="1.2" fill="#B97A45"/>` +
    `<circle cx="7.9" cy="-9.7" r=".45" fill="${K.ink}"/><circle cx="5.9" cy="-10.3" r=".34" fill="${K.ink}"/><path class="w-deerear" d="M5.2 -10.7l-1-1.9 1.8 1Z" fill="#A8693A"/></g></g></g>`;
  /* Phase 8 world polish (only with the lesson path; the classic map stays as before): a few small clusters in the
   * emptiest meadows, made of the map's own pieces, and a few animals that keep the same hours as the rest of the
   * wildlife (life.ts ambient). Placed in design units, at least 30 units off the road and out of the fields. */
  function polish(R: Regions, push: Push) {
    const A = sceneLife(W).amb,
      sn = snowy(),
      put = (y: number, svg: string) => {
        push(y, svg, regionAt(y).id, 1);
      };
    (
      [
        [126, 1040, 0.6, 1],
        [146, 1030, 0.42, 2],
        [166, 1044, 0.3, 5],
        [264, 1104, 0.34, 6],
      ] as const
    ).forEach(([x, y, s, i]) => {
      put(y, treeArt({ x, y, s }, i, R));
    });
    put(1046, X.edgeBush(110, 1046, 'l', 0.45));
    put(1128, X.edgeBush(266, 1128, 'r', 0.4));
    put(1048, X.stones(186, 1048));
    put(1136, X.stones(276, 1136));
    put(908, X.stones(172, 906));
    put(912, X.logSeat(158, 912));
    if (rich() && !sn) put(926, X.meadow(170, 926, 14, 6, 53, A));
    if (A.deer) put(1046, deer(204, 1046, true));
    if (A.foxRoam) put(822, fox(34, 822));
    if (A.hedgehog) put(932, hedgehog(182, 932));
    if (A.rabbits) put(1144, X.rabbit(256, 1144, -0.8, true));
    if (A.sparrows === 'roof')
      put(822, X.sparrow(232, 821, -0.6) + X.sparrow(268, 822, -1.9, true));
  }
  const hedgehog = (x: number, y: number) =>
    `<g class="l-hog"><ellipse cx="${x + 0.6}" cy="${y + 0.3}" rx="5" ry="1.1" fill="${K.ink}" opacity=".14"/><path d="M${x - 4.6} ${y}q.4-5 4.6-5 3.8 0 4.4 3.4l1.8 1.2-1.8.4Z" fill="#7A5A3A"/>` +
    `<path d="M${x - 4.6} ${y}q.6-3.4 3-4.4M${x - 2.4} ${y - 4.4}l-.6-1.4M${x} ${y - 5}v-1.4M${x + 2.4} ${y - 4.4}l.6-1.4" stroke="#5A3F27" stroke-width=".7" fill="none"/><circle cx="${x + 6.6}" cy="${y - 0.4}" r=".5" fill="${K.ink}"/><circle cx="${x + 4.4}" cy="${y - 1.8}" r=".4" fill="${K.ink}"/></g>`;
  const bats = (x: number, y: number) =>
    `<g class="l-bats">${(
      [
        [0, 0, 0],
        [12, 6, -0.4],
        [-6, 12, -0.9],
      ] as const
    )
      .map(
        ([dx, dy, d]) =>
          `<g class="l-bat" style="--d:${d}s"><path d="M${x + dx - 4} ${y + dy}q2-2 4 0 2-2 4 0-2 .2-4 1.4-2-1.2-4-1.4Z" fill="${K.ink}"/></g>`,
      )
      .join('')}</g>`;

  /** Lights in homes whose occupants are indoors when it is dark, wet, foggy or wintry. */
  function litHomes() {
    const L = sceneLife(W),
      c = L.ctx,
      dim = c.phase !== 'day' || c.wet || c.foggy || c.season === 'winter',
      lit = new Set<string>();
    if (!dim) return lit;
    LIFE.forEach((s) => {
      if (s.home && L.res[s.id].place === 'in') lit.add(s.home);
    });
    if (L.amb.bakeryOpen) lit.add('b-bakery');
    lit.add('h-farm');
    if (W.R.town.st !== 'locked') lit.add('h-hall');
    return lit;
  }

  /** One pass per render: context → every inhabitant → ambient life. Pure apart from remembering the last result. */
  function simulate() {
    const w = W.wx,
      stages: Record<string, number> = {};
    REGIONS.forEach((r) => {
      stages[r.id] = W.R[r.id].stage;
    });
    const ctx = life.context({
      phase: timeNow(),
      season: w.season,
      condition: w.condition,
      tempC: w.tempC,
      windKmh: w.windKmh,
      stages,
      bridgeDone: W.bridge.built >= PLANKS,
    });
    /** LIFE holds every id once, so the record is complete. */
    const res = Object.fromEntries(LIFE.map((s) => [s.id, life.resolve(s, ctx)])) as Record<
      LifeId,
      life.Resolution
    >;
    W.lifePrev = W.life ? W.life.res : null;
    const podi = life.podi(ctx);
    W.life = {
      ctx,
      res,
      amb: life.ambient(ctx),
      podi: podi === 'idle' ? SEASON_PODI[ctx.season] || 'idle' : podi,
      lit: new Set<string>(),
    }; // Plus: seasonal reactions
    W.life.lit = litHomes();
  }
  function mapArt() {
    const R = W.R,
      cur = currentIdx(),
      b = W.bridge,
      townOpen = R.town.st !== 'locked',
      riverOpen = R.river.st !== 'locked';
    // The classic map keeps its road as it was drawn; the path map's road has the stones as points (world-space.ts).
    const full = WS.plain ? smooth(WS.ROUTE) : WS.road(),
      done = WS.plain ? smooth(WS.ROUTE.slice(0, roadTo(cur) + 1)) : WS.road(roadTo(cur));
    const SN = snowy(),
      SEA = W.wx.season;
    // Tufts: grass in the green seasons; in snow, soft drifts with a lavender shadow and the odd exposed tuft.
    const tuft = (x: number, y: number, c: string, i: number) =>
      SN
        ? `<path d="M${rd(x - 6)} ${rd(y + 1)}q3-3.6 6.5-3 2.4-1.6 5.5 3Z" fill="${c}"/><path d="M${rd(x - 5.4)} ${rd(y + 0.4)}q3-3.4 6.2-2.8 2-1.2 4.6 2.6Z" fill="#FFFFFF"/>` +
          (i % 5 === 0
            ? `<path d="M${x + 2} ${rd(y - 1)}q.6-2.6 1.6-3.4M${x + 3} ${rd(y - 1)}q1-2 2.2-2.4" stroke="#9AA77A" stroke-width=".8" fill="none" stroke-linecap="round"/>`
            : '')
        : `<path d="M${x - 3} ${rd(y)}q1.6-4 3-5 .6 2.6 0 5 1.4-3.6 3-4-.6 3-1 4Z" fill="${c}"/>`;
    const tufts = (y0: number, y1: number, c: string, seed: number) =>
      scatter(seed, 26, MW, y1 - y0, (x, y) => distPoly(x, y + y0, ROUTE) > 22, 30)
        .map((p, i) => WS.g(p.y + y0, tuft(p.x, p.y + y0, c, i)))
        .join('');
    const field = ([x, y, w, h, r]: (typeof FIELDS)[number], i: number) => {
      const wheat = i % 2 === 0,
        FC = SN
          ? ['#FAFBFE', '#E3E9F8', '#F7F9FD', '#DEE5F6']
          : SEA === 'spring'
            ? ['#BEE384', '#90C65A', '#DCC69A', '#B49565']
            : SEA === 'autumn'
              ? ['#F3BD52', '#D08A2C', '#DDB878', '#B5894A']
              : SEA === 'winter'
                ? ['#E0D3A4', '#C2B07A', '#C9CFA2', '#A9B27E']
                : ['#F5CF5E', '#DCA53A', '#A8CF66', '#86B44B'];
      const lit = wheat ? FC[0] : FC[2],
        sh = wheat ? FC[1] : FC[3];
      // Opus winter: a field under snow is a shallow hollow (no raised card) with wind-carved furrow ridges, stubble
      // poking through every other ridge and a half-buried split-rail fence along its near edge.
      if (SN) {
        let f = `<rect x="${x - 2}" y="${y - 1}" width="${w + 4}" height="${h + 3}" rx="24" fill="#D9E0F4"/><rect x="${x + 2}" y="${y + 2}" width="${w - 4}" height="${h - 4}" rx="21" fill="#F6F8FE"/>`;
        const seg = rd((w - 24) / 4);
        for (let k = 15, n = 0; k < h - 14; k += 13, n++) {
          const d = `M${x + 12} ${y + k}q${rd(seg / 2)} -3 ${seg} 0t${seg} 0t${seg} 0t${seg} 0`;
          f +=
            `<path d="${d}" stroke="#D3DAF2" stroke-width="3.4" fill="none" stroke-linecap="round" transform="translate(${n % 2 ? 3 : -3} 1.3)"/>` +
            `<path d="${d}" stroke="#FFFFFF" stroke-width="1.7" fill="none" stroke-linecap="round" transform="translate(${n % 2 ? 3 : -3} -.7)"/>` +
            (n % 2
              ? `<path d="${d}" stroke="#A88E60" stroke-width="2.4" stroke-dasharray=".9 7.4" fill="none" transform="translate(4 -1.6)" opacity=".75"/>`
              : '');
        }
        const fy = y + h - 4;
        let posts = '';
        for (let px = x + 12; px <= x + w - 10; px += 19)
          posts += `<rect x="${rd(px - 1.1)}" y="${rd(fy - 8)}" width="2.3" height="8.4" rx=".8" fill="#7E5F42"/><path d="M${rd(px - 1.5)} ${rd(fy - 8.3)}h3.1" stroke="#FDFEFF" stroke-width="1.7" stroke-linecap="round"/>`;
        f +=
          `<path d="M${x + 12} ${rd(fy - 4.8)}H${x + w - 10}" stroke="#94734F" stroke-width="1.3"/><path d="M${x + 12} ${rd(fy - 5.7)}H${x + w - 10}" stroke="#FDFEFF" stroke-width="1.1" stroke-linecap="round"/>` +
          posts +
          `<path d="M${x + 4} ${fy + 1}q${rd(w * 0.25)} -5 ${rd(w * 0.5)} -2.4t${rd(w * 0.5 - 8)} -.6V${fy + 4}H${x + 4}Z" fill="#FFFFFF"/><path d="M${x + 8} ${fy + 3.6}H${x + w - 6}" stroke="#D3DAF2" stroke-width="1.6" stroke-linecap="round"/>`;
        return `<g transform="rotate(${r} ${x + w / 2} ${y + h / 2})">${f}</g>`;
      }
      let rows = '';
      for (let k = 10; k < h - 4; k += 12)
        rows +=
          `<rect x="${x + 6}" y="${y + k}" width="${w - 12}" height="4.4" rx="2.2" fill="${sh}"/>` +
          (SEA === 'spring' && !wheat
            ? `<path d="M${x + 10} ${y + k + 2.2}h${w - 20}" stroke="#8FC064" stroke-width="1.4" stroke-dasharray="1.6 3.4" stroke-linecap="round"/>`
            : '');
      return `<g transform="rotate(${r} ${x + w / 2} ${y + h / 2})"><rect x="${x}" y="${y + 3}" width="${w}" height="${h}" rx="16" fill="${sh}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="${lit}"/>${rows}</g>`;
    };
    // Ground (Opus): ONE continuous painted field instead of a band per region. Its colour drifts along a single vertical
    // gradient whose stops sit at region centres (each transition spans the whole distance between two centres), and
    // large, softly rotated mottling patches in the local shade and a warm light break it up like a hand-painted wash.
    // No region rectangles, no wavy borders, no seams in any season, light or weather.
    const GSTOP = [
      [0, 'camp'],
      [100, 'camp'],
      [320, 'town'],
      [550, 'river'],
      [850, 'fields'],
      [1220, 'village'],
      [1400, 'village'],
    ] as const;
    const mott = scatter(91, 30, MW, MH, () => true, 110)
      .map((p, i) => {
        const lt = i % 3 === 0,
          a = ((i * 29) % 40) - 20;
        return WS.g(
          p.y,
          `<ellipse cx="${p.x}" cy="${p.y}" rx="${72 + ((i * 37) % 64)}" ry="${34 + ((i * 23) % 30)}" fill="url(#w-mot-${lt ? 'l' : regionAt(p.y).id})" transform="rotate(${a} ${p.x} ${p.y})"/>`,
        );
      })
      .join('');
    let s =
      `<defs><linearGradient id="w-ground" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${WS.WH}">${GSTOP.map(([y, id]) => `<stop offset="${rd(WS.wy(y) / WS.WH)}" stop-color="${groundC(id, 0)}"/>`).join('')}</linearGradient>` +
      REGIONS.map(
        (r) =>
          `<radialGradient id="w-mot-${r.id}"><stop offset="0" stop-color="${groundC(r.id, 1)}" stop-opacity="${SN ? 0.3 : 0.26}"/><stop offset=".55" stop-color="${groundC(r.id, 1)}" stop-opacity="${SN ? 0.14 : 0.12}"/><stop offset="1" stop-color="${groundC(r.id, 1)}" stop-opacity="0"/></radialGradient>`,
      ).join('') +
      `<radialGradient id="w-mot-l"><stop offset="0" stop-color="${SN ? '#FFFFFF' : '#FFFBE6'}" stop-opacity="${SN ? 0.7 : 0.34}"/><stop offset="1" stop-color="${SN ? '#FFFFFF' : '#FFFBE6'}" stop-opacity="0"/></radialGradient></defs>` +
      `<rect x="-20" y="-20" width="${MW + 40}" height="${WS.WH + 40}" fill="url(#w-ground)"/>` +
      mott +
      (SN ? snowLight() : '') +
      tufts(1050, 1390, groundC('village', 1), 31) +
      tufts(670, 1030, groundC('fields', 1), 32) +
      tufts(210, 430, groundC('town', 1), 33) +
      tufts(566, 664, groundC('river', 1), 34) +
      tufts(14, 204, groundC('camp', 1), 35) +
      WS.g(
        282,
        SN
          ? `<ellipse cx="320" cy="282" rx="74" ry="42" fill="#CFD8F0"/><ellipse cx="320" cy="279" rx="70" ry="38" fill="#F7F8FC"/>`
          : `<ellipse cx="320" cy="282" rx="74" ry="42" fill="#D6C196"/><ellipse cx="320" cy="279" rx="70" ry="38" fill="#ECDDB8"/>`,
      ) +
      FIELDS.map((f, i) => WS.g(f[1], field(f, i))).join('') +
      plusGround(R) +
      (HAM ? HAM.ground(R) : '');
    // River: shade body, lit band under the north bank, soft bank edges, flowing highlights.
    const WC = SN
      ? ['#2F7F94', '#4E9FB0', '#C9EBF3']
      : SEA === 'spring'
        ? ['#3A94A0', '#58B8B8', '#B0E6D9']
        : SEA === 'autumn'
          ? ['#3A8590', '#57A4A6', '#A8D8CB']
          : SEA === 'winter'
            ? ['#3A8597', '#5AA5B2', '#BFE3EA']
            : [K.waterS, K.water, K.waterL];
    s += WS.g(
      RIVER_Y,
      `<path d="M0 476C80 448 150 464 200 472S322 496 400 462V558C330 582 262 562 200 558S80 540 0 566Z" fill="${groundC('river', 1)}"/>` +
        `<path d="M0 480C80 452 150 468 200 476S322 500 400 466V552C330 576 262 556 200 552S80 534 0 560Z" fill="${WC[0]}"/>` +
        `<path d="M0 480C80 452 150 468 200 476S322 500 400 466V530C330 552 262 534 200 530S80 514 0 538Z" fill="${WC[1]}"/>` +
        `<path d="M0 486C80 458 150 474 200 482S322 506 400 472" stroke="${WC[2]}" stroke-width="3" fill="none"/>` +
        // Winter: thin shelf ice and snowy lips along both banks; the middle keeps flowing.
        // Winter (Opus): natural shelf ice growing out from both banks — broken into floes, a frost-blue lip on the water
        // side, a few cracks and highlights; the middle of the river keeps flowing dark and cold.
        (SN
          ? (() => {
              const NB = 'M0 480C80 452 150 468 200 476S322 500 400 466',
                SB = 'M400 552C330 576 262 556 200 552S80 534 0 560';
              const dash =
                'stroke-dasharray="64 10 38 16 92 8 54 22 70 12" stroke-linecap="round" fill="none"';
              const shelf = (d: string, dy: number) =>
                `<path d="${d}" stroke="#7FB3C8" stroke-width="18" ${dash} transform="translate(0 ${dy * 1.15})" opacity=".55"/>` +
                `<path d="${d}" stroke="#EAF5FB" stroke-width="17" ${dash}/>` +
                `<path d="${d}" stroke="#FFFFFF" stroke-width="2.2" ${dash} transform="translate(0 ${-dy * 0.35})" opacity=".9"/>` +
                `<path d="${d}" stroke="#A9D2E4" stroke-width="1.1" stroke-dasharray="3 9 1.5 14" fill="none" transform="translate(0 ${dy * 0.55})"/>`;
              return shelf(NB, 7) + shelf(SB, -7);
            })()
          : '') +
        (
          [
            ['M-20 504c40-8 70 6 110 0s70-8 110 0 70 6 110 0 60-6 90-2', 7],
            ['M-30 524c40-6 70 6 110 0s70-8 110 0 70 6 110 0 60-6 90-2', 9.5],
            ['M-10 542c40-8 70 4 110-2s70-6 110 0 70 6 110 0', 8],
          ] as const
        )
          .map(
            ([d, sp], i) =>
              `<path class="w-flow" d="${d}" stroke="#fff" stroke-opacity="${SN ? 0.35 : 0.6}" stroke-width="2" fill="none" stroke-linecap="round" style="--sp:${SN ? sp * 1.6 : W.wx.condition === 'rain' || W.wx.condition === 'storm' ? sp * 0.55 : sp}s;--d:${-i * 2}s"/>`,
          )
          .join('') +
        `<g fill="${K.leafS}">${(
          [
            [24, 470],
            [36, 466],
            [118, 470],
            [300, 486],
            [348, 474],
            [70, 560],
            [90, 556],
            [292, 566],
            [360, 548],
          ] as const
        )
          .map(
            ([x, y]) =>
              `<path d="M${x} ${y}l-2 -8M${x} ${y}l2 -9M${x} ${y}l4 -7" stroke="${K.leafS}" stroke-width="1.6" stroke-linecap="round"/>`,
          )
          .join('')}</g>` +
        (riverOpen && sceneLife(W).amb.ducks
          ? `<g class="w-ducks w-react-t" id="r-ducks">${duck(96, 520, 0)}${sceneLife(W).amb.ducklings ? X.duckling(89, 521.6, 0) + X.duckling(85, 522.8, 0) + X.duckling(81, 521.8, 0) : ''}${duck(84, 528, -1.2, K.yelS)}${duck(110, 528, -2.2, K.coral)}</g>`
          : ''),
    );
    // Road: warm two-tone dirt path; progress in teal on top.
    // Winter: soft snowbanks along the road, a packed-snow surface and a trail of small footprints; route stays clear.
    s +=
      (SN
        ? `<path d="${full}" fill="none" stroke="#C3CDEB" stroke-width="33" stroke-linecap="round" stroke-linejoin="round" transform="translate(1 2)"/>` +
          `<path d="${full}" fill="none" stroke="#FFFFFF" stroke-width="31" stroke-linecap="round" stroke-linejoin="round" transform="translate(-1.6 -2)"/>` +
          `<path d="${full}" fill="none" stroke="#C9CFE6" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>` +
          `<path d="${full}" fill="none" stroke="#EADFCB" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" transform="translate(-1 -1.4)"/>` +
          `<path d="${full}" fill="none" stroke="#C4B394" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="1.4 5.6" transform="translate(3.4 -.6)" opacity=".8"/>`
        : `<path d="${full}" fill="none" stroke="#C99F62" stroke-width="23" stroke-linecap="round" stroke-linejoin="round" transform="translate(.8 1.4)" opacity=".55"/>` +
          `<path d="${full}" fill="none" stroke="#D6B47A" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>` +
          `<path d="${full}" fill="none" stroke="#F6E4B6" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" transform="translate(-1 -1.4)"/>` +
          `<path d="${full}" fill="none" stroke="#FFF6DA" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="18 26" transform="translate(-3.2 -3.4)" opacity=".7"/>`) +
      `<path d="${done}" fill="none" stroke="${K.teal}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` +
      (sceneLife(W).ctx.wet
        ? `<path class="l-wetroad" d="${full}" fill="none" stroke="#FFFFFF" stroke-opacity=".2" stroke-width="3" stroke-linecap="round" stroke-dasharray="14 9" transform="translate(-2 -2.4)"/>`
        : '') +
      puddles() +
      WS.g(RIVER_Y, plusRiver(R)) +
      WS.g(RIVER_Y, bridgeMap(b));
    // Everything that stands up is depth-sorted by its ground line, so near things overlap far things.
    W.shutOpening = !reduced() && W.lastShut === 'closed' && sceneLife(W).amb.shutters === 'open';
    W.lastShut = sceneLife(W).amb.shutters;
    const items: [number, string][] = [],
      A = sceneLife(W).amb,
      lit = sceneLife(W).lit,
      res = sceneLife(W).res,
      litC = (id: string) => (lit.has(id) ? ' class="is-lit"' : '');
    V_HOUSES.forEach(([x, y], k) =>
      items.push([
        y + 10,
        `<g id="h-v${k}"${litC(`h-v${k}`)}>${bld(x, y + 10, { roof: roofFor('village', k), chimney: k % 2 === 0, smoke: A.houseSmoke, boxes: k % 3 === 1, w: k === 6 ? 28 : 24 })}` +
          `${X.houseExtras(x, y + 10, { rs: roofFor('village', k)[1], shutters: [0, 2, 4].includes(k) ? A.shutters : null, opening: W.shutOpening, shc: nth([K.tealL, K.coral, K.ochreS], k % 3), porch: k === 1 || k === 3 })}</g>`,
      ]),
    );
    T_HOUSES.forEach(([x, y, , awn], k) =>
      items.push([
        y + 10,
        `<g id="h-t${k}"${litC(`h-t${k}`)}>` +
          bld(x, y + 10, {
            smoke: A.houseSmoke,
            roof: roofFor('town', k, townOpen),
            wall: townOpen ? [K.wall, K.wallS] : [K.grey, K.greyS],
            h: 14 + (k % 2) * 3,
            chimney: townOpen && k % 3 === 2,
            extra: awn
              ? `<path d="M${x - 11} ${y + 3}h22l-1.4 4h-19.2Z" fill="${townOpen ? K.cream : K.grey}"/>` +
                (townOpen
                  ? [0, 1, 2]
                      .map(
                        (i) =>
                          `<path d="M${x - 11 + i * 7.4} ${y + 3}h3.7l-.4 4h-3.7Z" fill="${k % 2 ? K.teal : K.coral}"/>`,
                      )
                      .join('')
                  : '')
              : '',
          }) +
          `</g>`,
      ]),
    );
    items.push(
      [
        BAKERY[1] + 10,
        `<g id="b-bakery" class="w-bump${lit.has('b-bakery') ? ' is-lit' : ''}">${bakery(A.bakeryOpen)}</g>`,
      ],
      [WELL[1] + 4, `<g id="b-well" class="w-bump">${well()}</g>`],
      [MILL[1] + 2, `<g id="r-mill" class="w-react-t">${mill(R.fields.st !== 'locked')}</g>`],
      [HIVES[1] + 20, `<g id="b-hives" class="w-bump">${hives(A.bees)}</g>`],
      [CROW[1] + 3, `<g id="b-crow" class="w-bump">${crow()}</g>`],
      [
        556,
        `<g id="b-moor"><path d="M337 509Q344 530 346 552" stroke="${K.woodS}" stroke-width=".7" fill="none"/><ellipse cx="348" cy="558" rx="4" ry="1.2" fill="${K.ink}" opacity=".14"/><rect x="344.6" y="546" width="3" height="12" rx="1.2" fill="${K.wood}"/><rect x="346.2" y="546" width="1.4" height="12" fill="${K.woodS}"/></g>`,
      ],
      [
        BOAT[1] + 2,
        `<g id="b-boat">${boat(riverOpen && isVisible(res.fisher), res.fisher.gear)}</g>`,
      ],
      [SIGN[1] + 4, `<g id="b-sign" class="w-bump">${sign()}</g>`],
      [TOWER[1] + 2, `<g id="r-bell" class="w-react-t">${tower(townOpen)}</g>`],
      [FOUNTAIN[1] + 7, `<g id="b-fountain" class="w-bump">${fountain(townOpen)}</g>`],
      [
        STALLS[1] + 8,
        `<g id="b-market" class="w-bump">${stalls(townOpen, ['setup', 'sell', 'sellBusy'].includes(res.seller.act), res.seller.act === 'sellBusy', W.wx.season)}</g>`,
      ],
      [GATE[1] + 1, gate()],
      [NEST[1] + 2, nest(R.village.stage)],
      ...HAY.map((h): [number, string] => [h[1], haystack(h)]),
      ...POPLARS.map((p, i): [number, string] => [p[1], poplar(p, i)]),
      ...LAMPS.map((l, i): [number, string] => [
        l[1] + 6,
        i
          ? lamp([l[0], l[1] + 6])
          : `<g id="r-lamp" class="w-react-t">${lamp([l[0], l[1] + 6])}</g>`,
      ]),
      ...trees().map((p, i): [number, string] => [p.y, treeArt(p, i, R)]),
      ...plusStatic(R),
      ...lifeItems(R),
    );
    // Sorted in world units (the same order as in design units); the path map's hamlets add their own standing pieces.
    const sorted = items
      .map(([y, svg]): [number, string] => [WS.wy(y), WS.g(y, svg)])
      .concat(HAM ? HAM.items(R) : []);
    s +=
      flowers(R) +
      sorted
        .sort((a, b2) => a[0] - b2[0])
        .map((i) => i[1])
        .join('') +
      plusTop(R) +
      WS.g(96, camp());
    return (
      s +
      WS.g(1032, label(20, 1032, t('r_village'), 'start')) +
      WS.g(652, label(20, 652, t('r_fields'), 'start')) +
      WS.g(632, label(346, 632, t('r_river'))) +
      WS.g(455, label(300, 455, t('r_town'))) +
      fog(R)
    );
  }
  const tent = (x: number, y: number) =>
    `<path d="M${x - 12} ${y + 8}L${x} ${y - 10}L${x + 12} ${y + 8}Z" fill="${K.yel}"/><path d="M${x} ${y - 10}L${x + 12} ${y + 8}H${x + 3}Z" fill="${K.yelS}"/><path d="M${x - 2} ${y + 8}L${x} ${y}L${x + 2} ${y + 8}Z" fill="${K.ink}" opacity=".5"/>`;
  /** Camp fire: stone ring, crossed logs, three flickering flame tongues, glowing embers and a few rising sparks. */
  function campfire(x: number, y: number) {
    const tongue = (dx: number, h: number, w: number, c: string, d: number) =>
      `<path class="l-flame" style="--d:${d}s" d="M${x + dx - w} ${y + 2}Q${x + dx - w} ${y - h * 0.5} ${x + dx} ${y - h}Q${x + dx + w} ${y - h * 0.5} ${x + dx + w} ${y + 2}Z" fill="${c}"/>`;
    return (
      `<circle cx="${x}" cy="${y}" r="11" fill="none" stroke="${K.stoneS}" stroke-width="3" stroke-dasharray="4 3"/>` +
      `<path d="M${x - 7} ${y + 4}L${x + 7} ${y - 1}M${x - 7} ${y - 1}L${x + 7} ${y + 4}" stroke="${K.woodS}" stroke-width="2.4" stroke-linecap="round"/>` +
      `<g class="l-embers"><circle cx="${x - 3}" cy="${y + 3}" r="1.3" fill="${K.coral}"/><circle cx="${x + 2.6}" cy="${y + 3.4}" r="1.1" fill="${K.yel}"/><circle cx="${x}" cy="${y + 4}" r="1" fill="${K.coral}"/></g>` +
      tongue(0, 13, 4.4, K.coral, 0) +
      tongue(-2.4, 9, 3, K.yel, -0.3) +
      tongue(2.6, 8, 2.6, K.yel, -0.55) +
      tongue(0, 6, 1.8, '#FFF3C4', -0.15) +
      `<g class="l-sparks">${(
        [
          [-2, -0.2],
          [1.5, -0.9],
          [3, -1.6],
          [-1, -2.3],
        ] as const
      )
        .map(
          ([dx, d]) =>
            `<circle cx="${x + dx}" cy="${y - 8}" r=".7" fill="#FFE7A6" style="--d:${d}s"/>`,
        )
        .join('')}</g>`
    );
  }
  function camp() {
    return (
      `<circle cx="232" cy="96" r="70" fill="#E4E2CC"/>` +
      campPlus() +
      tent(206, 76) +
      tent(248, 68) +
      tent(262, 112) +
      campfire(226, 104) +
      `<path d="M284 48v-30" stroke="${K.teal}" stroke-width="3" stroke-linecap="round"/><path class="w-flag" d="M284 18l22 8-22 8Z" fill="${K.yel}"/>`
    );
  }

  /* ================================================================== animated layers (decorative): art/atmosphere.js
   * Lighting, night sky, fauna and weather effects drawn over the map. */
  const { mapLayers } = createAtmosphere({ W, reduced, festiveGlow, trees, ws: WS });

  /* The lived-in countryside of the path map: composed little scenes in the land the path stretched (hamlets.ts,
   * core/domain/map/hamlets.ts). Off on the classic map (createHamlets returns null on the plain map). */
  const HAM = createHamlets({ W, ws: WS, kit: KIT, X, lamp, treeArt, rich });

  /* Tappable reactions: each only while its subject is there; no XP, achievements or progression. */
  const REACT: readonly React[] = [
    { id: 'mill', at: [MILL[0], MILL[1] - 22], reg: 'fields', min: 1 },
    { id: 'bell', at: [TOWER[0], TOWER[1] - 22], reg: 'town', min: 1 },
    {
      id: 'stork',
      at: [NEST[0], NEST[1] - 34],
      reg: 'village',
      min: 1,
      when: () => sceneLife(W).amb.storkNest,
    },
    { id: 'ducks', at: [96, 518], reg: 'river', min: 1, when: () => sceneLife(W).amb.ducks },
    {
      id: 'kids',
      at: [204, 1344],
      reg: 'village',
      min: 2,
      when: () => isVisible(sceneLife(W).res.kidA) || isVisible(sceneLife(W).res.kidB),
    },
    {
      id: 'dog',
      reg: 'village',
      min: 1,
      at: () => (dogOut() ? [228, 1268] : [340, 1176]),
      when: () => dogOut() || sceneLife(W).amb.kennelDog,
    },
    { id: 'cat', reg: 'village', min: 1, at: () => CAT_AT[sceneLife(W).amb.cat] },
    {
      id: 'birds',
      reg: 'village',
      min: 1,
      at: () => (sceneLife(W).amb.sparrows === 'feeder' ? [284, 1374] : [318, 1296]),
      when: () => !!sceneLife(W).amb.sparrows,
    },
    { id: 'cow', reg: 'fields', min: 2, at: [246, 836], when: () => sceneLife(W).amb.cows },
    { id: 'rabbit', reg: 'fields', min: 1, at: [348, 994], when: () => sceneLife(W).amb.rabbits },
    { id: 'fish', reg: 'river', min: 1, at: [266, 498], when: () => sceneLife(W).amb.fishJump },
    {
      id: 'bloom',
      reg: 'village',
      min: 1,
      at: [40, 1302],
      when: () => !snowy() && (sceneLife(W).amb.tulips || W.wx.season === 'summer'),
    },
    {
      id: 'lamp',
      reg: 'town',
      min: 1,
      at: [224, 412],
      when: () => sceneLife(W).ctx.phase === 'dusk' || sceneLife(W).ctx.phase === 'night',
    },
    {
      id: 'wave',
      reg: 'village',
      min: 1,
      at: [44, 1248],
      when: () => isVisible(sceneLife(W).res.veg),
    },
  ];
  /** The reactions on the map now (book.js mapExtras): in a region grown far enough, while their subject is there. */
  function reactions(): Reaction[] {
    return REACT.filter((r) => W.R[r.reg].stage >= r.min && (!r.when || r.when())).map((r) => ({
      id: r.id,
      at: typeof r.at === 'function' ? r.at() : r.at,
    }));
  }

  /** Design Lab readout of the living world (book.js lifePanel): who is where, and why. */
  function lifeReadout(): LifeReadout {
    const L = sceneLife(W),
      n = { out: 0, shelter: 0, in: 0 },
      rows: { label: string; place: life.Place; act: string }[] = [];
    let weather: life.Why | null = null;
    LIFE.forEach((s) => {
      const r = L.res[s.id];
      if (r.place === 'absent') return;
      n[r.place]++;
      if (['storm', 'wind', 'rain', 'snow', 'fog'].includes(r.why) && r.place !== 'out')
        weather = weather || r.why;
      if (s.label === null) return;
      rows.push({ label: s.label || 'role_' + s.role, place: r.place, act: r.act });
    });
    return { ...n, weather, night: L.ctx.phase === 'night', rows };
  }

  const CINE = createCinematicScene({ kit: KIT, poplar, tower, treeArt, flowerColours: FLOWER_C });
  /** The bridge cinematic's planes, in the map's own world (same kit, trees and weather). */
  const cineScene = (wx: WeatherSnapshot) => CINE.cineScene(wx, W.R);

  return { mapArt, mapLayers, simulate, reactions, lifeReadout, cineScene };
}
