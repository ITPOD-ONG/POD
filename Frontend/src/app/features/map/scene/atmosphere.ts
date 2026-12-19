/*
 * The animated layers drawn over the map picture (prototype art/atmosphere.js, ported verbatim and checked against it
 * by the map parity tests): lighting (lit windows, lamp pools, street lanterns, lanterns carried home, moonlight on the
 * river, fireflies, golden bursts where new planks land), the night sky, fauna (clouds, butterflies, migrating birds,
 * leaves) and the weather effects (snowfall, rain, fog bands, wind gusts, storm glow, rain dripping from the eaves).
 * Decorative only; flat SVG and CSS, no filters.
 *
 *   createAtmosphere({ W, reduced, festiveGlow, trees, ws }) → { mapLayers }   ws: the visit's world space
 *     mapLayers()  every layer for the current world state (time, season, weather, open regions, life ambience)
 *   FLIES, BFLY, snowFlakes(), rainDrops(storm), roofDrips(townOpen, g)  seeded drawings (the same every render);
 *     g(groundY, svg) moves a drawing with its ground line (world space), identity by default
 */
import { sceneLife, type SceneWorld } from './scene-world';
import type { Point, ScatterPoint } from '../../../core/domain/map/geometry';
import type { RegionId } from '../../../core/domain/map/world-map';
import type { WorldSpace } from '../../../core/domain/map/world-space';
import {
  MW,
  MH,
  V_HOUSES,
  T_HOUSES,
  BAKERY,
  MILL,
  FOUNTAIN,
  LAMPS,
  regionAt,
} from '../../../core/domain/map/world-map';
import { PLANKS } from '../../../core/domain/map/map-progress';
import { rd } from '../art/draw-kit';

const FLIES: readonly Point[] = [
  [60, 1250],
  [250, 1300],
  [160, 1180],
  [40, 880],
  [300, 960],
  [120, 720],
  [340, 690],
  [80, 620],
  [300, 600],
  [120, 400],
  [300, 260],
  [200, 380],
];
const BFLY: readonly (readonly [RegionId, number, number, string])[] = [
  ['village', 30, 1240, '#FFC83D'],
  ['village', 250, 1340, '#E2725B'],
  ['fields', 60, 790, '#8E7CC3'],
  ['fields', 330, 960, '#FBF8F3'],
  ['town', 330, 300, '#FFC83D'],
  ['river', 110, 610, '#E2725B'],
];
/** Rain (Phase 4.2): a few dozen short, thin, individually timed drops spread over the whole map (fixed pseudo-random
 *  layout, so re-renders do not reshuffle them) plus a handful of slightly closer drops. Each drop fades in, falls a
 *  short way and fades out: no full-screen stripe pattern. Sits above the characters, below chests and labels. */
/** Snowfall (Opus): three depths of seeded flakes — many fine far flakes drifting slowly, a middle layer, a few large
 *  soft near flakes — plus a handful of turning six-armed crystals. Every flake sways along its own wobbling path
 *  with its own timing (no sheet moving in step). Calm / reduced motion hold them still; Lite keeps the far layer. */
function snowFlakes() {
  let seed = 5;
  const r = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  // [layer, count, size, size var, duration, duration var, fall, sway, opacity, opacity var]
  const L: readonly (readonly [
    string,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ])[] = [
    ['f', 100, 2.6, 1.3, 12, 5, 120, 16, 0.66, 0.2],
    ['m', 64, 4, 1.6, 9, 3, 160, 24, 0.86, 0.1],
    ['n', 16, 6.8, 2.6, 6.6, 2, 220, 34, 0.92, 0.06],
  ];
  const flakes = L.map(([k, n, s, sv, t, tv, f, w, o, ov]) =>
    Array.from(
      { length: n },
      () =>
        `<i class="sf-${k}" style="left:${(r() * 102 - 1).toFixed(1)}%;top:${(r() * 98 - 6).toFixed(1)}%;--s:${(s + r() * sv).toFixed(1)}px;--t:${(t + r() * tv).toFixed(1)}s;--d:${(-r() * 14).toFixed(1)}s;--f:${f}px;--w:${((r() - 0.4) * w * 2).toFixed(0)}px;--o:${(o + r() * ov).toFixed(2)}"></i>`,
    ).join(''),
  ).join('');
  const xtal = `<svg viewBox="-6 -6 12 12"><g stroke="currentColor" stroke-width="1.05" stroke-linecap="round" fill="none">${[0, 60, 120].map((a) => `<path transform="rotate(${a})" d="M0 -5V5M-1.7 -3.7 0 -2.2 1.7 -3.7M-1.7 3.7 0 2.2 1.7 3.7"/>`).join('')}</g></svg>`;
  const xtals = Array.from(
    { length: 10 },
    () =>
      `<b class="sf-x" style="left:${(r() * 94 + 3).toFixed(1)}%;top:${(r() * 90).toFixed(1)}%;--t:${(9 + r() * 4).toFixed(1)}s;--d:${(-r() * 12).toFixed(1)}s;--f:190px;--w:${((r() - 0.5) * 56).toFixed(0)}px;--o:.95">${xtal}</b>`,
  ).join('');
  return `<div class="w-snowfront" aria-hidden="true">${flakes}${xtals}</div>`;
}
/** Rain (Opus): three depths of drops — many fine far streaks, a middle layer and a few long, soft near streaks — that
 *  fall along their own slant, plus small splash rings popping on the ground. Storms are denser, steeper and faster.
 *  Seeded layout (re-renders never reshuffle it); sits above the characters, below chests and labels. */
function rainDrops(storm: boolean) {
  let seed = storm ? 11 : 7;
  const r = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  // [layer, count, length, length var, duration, duration var, opacity, opacity var]
  const L: readonly (readonly [string, number, number, number, number, number, number, number])[] =
    storm
      ? [
          ['f', 140, 11, 5, 0.58, 0.2, 0.4, 0.16],
          ['m', 88, 17, 6, 0.46, 0.12, 0.56, 0.16],
          ['n', 26, 30, 8, 0.36, 0.08, 0.62, 0.12],
        ]
      : [
          ['f', 100, 10, 5, 0.72, 0.24, 0.38, 0.14],
          ['m', 56, 15, 6, 0.56, 0.14, 0.52, 0.14],
          ['n', 14, 26, 8, 0.44, 0.1, 0.58, 0.12],
        ];
  const drops = L.map(([k, n, h, hv, t, tv, o, ov]) =>
    Array.from(
      { length: n },
      () =>
        `<i class="rd-${k}" style="left:${(r() * 104 - 2).toFixed(1)}%;top:${(r() * 98 - 2).toFixed(1)}%;--h:${(h + r() * hv).toFixed(1)}px;--t:${(t + r() * tv).toFixed(2)}s;--d:${(-r() * 4).toFixed(2)}s;--o:${(o + r() * ov).toFixed(2)}"></i>`,
    ).join(''),
  ).join('');
  const splashes = Array.from(
    { length: storm ? 48 : 32 },
    () =>
      `<b class="rs" style="left:${(r() * 94 + 3).toFixed(1)}%;top:${(r() * 96 + 2).toFixed(1)}%;--t:${(1.1 + r() * 1.3).toFixed(2)}s;--d:${(-r() * 2.6).toFixed(2)}s"></b>`,
  ).join('');
  return `<div class="w-wxfront${storm ? ' is-storm' : ''}" aria-hidden="true">${drops}${splashes}</div>`;
}
/** Rain on the houses: drops gather at the eaves and fall to the ground with a tiny splash (drawn above the houses). */
function roofDrips(townOpen: boolean, g: WorldSpace['g'] = (_y, svg) => svg) {
  // [x, eave y, fall to the ground, half width] — eave = wall top + 1.5 as drawn by bld().
  const eaves = V_HOUSES.map(([x, y], k): readonly [number, number, number, number] => [
    x,
    y - 0.5,
    10.6,
    k === 6 ? 14 : 12,
  ]).concat(
    [
      [BAKERY[0] + 4, BAKERY[1] - 3.5, 13.6, 15],
      [366, 1117.5, 10.6, 12],
    ],
    townOpen
      ? T_HOUSES.map(([x, y], k): readonly [number, number, number, number] => [
          x,
          y - 2.5 - (k % 2) * 3,
          12.6 + (k % 2) * 3,
          12,
        ])
      : [],
  );
  return (
    `<g class="w-drips">` +
    eaves
      .map(([x, ye, fall, hw], i) =>
        [-1, 1]
          .map((sd, j) => {
            const dx = rd(x + sd * (hw - 2.6)),
              d = (-((i * 1.37 + j * 0.71) % 2.4)).toFixed(2),
              t = (1.5 + ((i + j) % 3) * 0.35).toFixed(2);
            return g(
              ye,
              `<g style="--d:${d}s;--t:${t}s;--f:${fall}px"><circle class="w-drip" cx="${dx}" cy="${rd(ye + 1.2)}" r=".75" fill="#EAF3FA"/><ellipse class="w-dripring" cx="${dx}" cy="${rd(ye + fall + 1)}" rx="2.6" ry=".9" fill="none" stroke="#EAF3FA" stroke-width=".55"/></g>`,
            );
          })
          .join(''),
      )
      .join('') +
    `</g>`
  );
}

/**
 * @param {object} deps
 * @param {object} deps.W                world state (regions, life, weather, fresh planks, lanterns)
 * @param {() => boolean} deps.reduced   reduced-motion check
 * @param {() => string} deps.festiveGlow  the festive lights' glow (book.js, winter storytelling)
 * @param {() => object[]} deps.trees    the map's trees (book.js), for falling leaves
 * @param {object} deps.ws               world space (world-space.ts): lights and effects move with what they light
 */
export function createAtmosphere({
  W,
  reduced,
  festiveGlow,
  trees,
  ws,
}: {
  W: SceneWorld;
  reduced: () => boolean;
  festiveGlow: () => string;
  trees: () => readonly ScatterPoint[];
  ws: WorldSpace;
}) {
  const { g, WH, at } = ws;
  function mapLayers() {
    const R = W.R,
      open = (id: RegionId): boolean => R[id].st === 'now' || R[id].st === 'done';
    /* Atmospheric lighting (Living Picture-Book). Everything here is flat SVG/CSS: radial-gradient glows,
     * transform/opacity loops only, no filters or blur. Lights follow time, season, weather, region
     * (only opened regions are lit), NPC activity (lanterns, lit homes) and progression (bridge glow). */
    const L = sceneLife(W),
      cx0 = L.ctx,
      A = L.amb,
      tm = cx0.phase,
      cond = cx0.condition;
    const switching =
      !!W.lastPhase && W.lastPhase !== tm && (tm === 'dusk' || tm === 'night') && !reduced();
    W.lastPhase = tm;
    const glowAt = (x: number, y: number, r: number, core = 1.8) =>
      `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#w-glow)"/><circle cx="${x}" cy="${y}" r="${core}" fill="#FFE7A6"/>`;
    const win = ([x, y]: readonly [number, number, ...number[]]): Point[] => [
      [x - 6.5, y + 3],
      [x + 7.4, y + 3],
    ];
    // Windows: each a little different in warmth; some flicker very slowly; at dusk only some are lit yet.
    const wins: Point[] = [...V_HOUSES.flatMap(win), [BAKERY[0] - 3, BAKERY[1] + 1] as Point]
      .concat(open('town') ? T_HOUSES.flatMap(win) : [])
      .concat(open('fields') ? [[MILL[0], MILL[1] - 13] as Point] : [])
      .concat(win([366, 1118]))
      .concat(
        open('town')
          ? ([
              [116, 338],
              [126, 338],
              [136, 338],
              [146, 338],
            ] as Point[])
          : [],
      );
    const winG = wins
      .map(([x, y], i) =>
        g(
          y,
          `<g class="l-win${i % 3 === 0 ? ' is-late' : ''}${i % 4 === 1 ? ' is-flicker' : ''}" style="--b:${(0.62 + ((i * 37) % 38) / 100).toFixed(2)};--i:${i % 14}">${glowAt(x, y, 11)}</g>`,
        ),
      )
      .join('');
    // Opus: lamplight spilling from lit homes and street lanterns onto the ground in front of them (warm on blue snow at
    // night), so the night reads cozy rather than uniformly cold. Ground lines match the eaves/drip geometry (+10).
    const homes: Point[] = (
      [...V_HOUSES, [366, 1118], ...(open('town') ? T_HOUSES : [])] as readonly (readonly [
        number,
        number,
        ...number[],
      ])[]
    )
      .map(([x, y]): Point => [x, y + 15])
      .concat([[BAKERY[0] + 2, BAKERY[1] + 15]]);
    const pools =
      `<g class="l-pools">` +
      homes
        .map(([x, y], i) =>
          g(
            y,
            `<ellipse cx="${x}" cy="${y}" rx="${21 + (i % 3) * 3}" ry="7.5" fill="url(#l-pool)"/>`,
          ),
        )
        .join('') +
      LAMPS.slice(5)
        .concat(open('town') ? LAMPS.slice(0, 5) : [])
        .map(([x, y]) =>
          g(y, `<ellipse cx="${x}" cy="${y + 1.5}" rx="14" ry="5" fill="url(#l-pool)"/>`),
        )
        .join('') +
      `</g>`;
    // Street lanterns: halo (wider in fog), and a warm reflection on wet ground after dark.
    const wetDark = cx0.wet && tm !== 'day';
    const lampG =
      LAMPS.slice(5)
        .concat(open('town') ? LAMPS.slice(0, 5) : [])
        .map(([x, y], i) =>
          g(
            y,
            `<g class="l-lamp" style="--i:${i}"><g class="l-halo">${glowAt(x, y - 4, 15, 2)}</g>` +
              (wetDark
                ? `<ellipse class="l-refl" cx="${x + 1}" cy="${y + 11}" rx="2.2" ry="6.5" fill="#FFD873"/>`
                : '') +
              `</g>`,
          ),
        )
        .join('') +
      (open('town')
        ? g(
            FOUNTAIN[1],
            `<g class="l-lamp"><g class="l-halo">${glowAt(FOUNTAIN[0], FOUNTAIN[1] + 2, 14)}</g></g>`,
          )
        : '');
    // Lanterns carried home at dusk (positions and moves recorded by lifeItems, so glow and walker stay together).
    const lanterns = W.lanterns
      .map((l) => {
        const lg = `<g class="l-lantern"><circle cx="${l.x}" cy="${l.y}" r="9" fill="url(#w-glow)"/><circle cx="${l.x}" cy="${l.y}" r="1.2" fill="#FFF3C4"/></g>`;
        return g(
          l.y,
          l.mv
            ? `<g class="l-move ${l.mv[0]}" style="--dx:${l.mv[1][0]}px;--dy:${l.mv[1][1]}px">${lg}</g>`
            : lg,
        );
      })
      .join('');
    // Moonlight: a shimmering path on the river (and a glint on the fountain) on clear or partly cloudy nights.
    const moonlit = tm === 'night' && ['sunny', 'wind', 'cloudy'].includes(cond);
    const moon = moonlit
      ? g(
          476,
          `<g class="l-moon${cond === 'cloudy' ? ' is-dim' : ''}"><ellipse class="l-moonpool" cx="301" cy="520" rx="30" ry="44" fill="url(#l-moonglow)"/>` +
            [
              [300, 494, 16],
              [294, 504, 12],
              [305, 514, 15],
              [297, 525, 10],
              [307, 536, 12],
              [300, 547, 7],
            ]
              .map(
                ([x, y, w], i) =>
                  `<ellipse style="--i:${i}" cx="${x}" cy="${y}" rx="${w}" ry="1.7" fill="#F4F7FF"/>`,
              )
              .join('') +
            (open('town')
              ? `<ellipse style="--i:3" cx="${FOUNTAIN[0] - 3}" cy="${FOUNTAIN[1] - 1.8}" rx="6" ry=".9" fill="#E4ECFF"/>`
              : '') +
            `</g>`,
        )
      : '';
    const fire = g(
      102,
      `<g class="l-fire"><circle cx="226" cy="102" r="30" fill="url(#w-glow)"/></g>`,
    );
    // Fireflies (summer nights only, never in wet, windy or foggy weather): wandering, softly pulsing.
    const FF: Point[] = [...FLIES, [180, 1240], [96, 1010], [330, 560], [60, 540]];
    const flies = !A.fireflies
      ? ''
      : FF.filter(([, y]) => {
          const r = regionAt(y);
          return r.future || open(r.id);
        })
          .map(([x, y], i) =>
            g(
              y,
              `<g class="l-ff" style="--d:${(-(i * 1.37) % 9).toFixed(2)}s;--dur:${7 + (i % 5)}s;--ax:${(i % 2 ? 1 : -1) * (4 + (i % 5))}px;--ay:${-3 - (i % 4) * 2}px;--bx:${((i % 3) - 1) * 6}px;--by:${i % 2 ? 2 : -2}px">` +
                `<g class="l-ff-pulse" style="--p:${(2.2 + (i % 4) * 0.55).toFixed(2)}s"><circle cx="${x}" cy="${y}" r="5.5" fill="url(#l-ffglow)"/><circle cx="${x}" cy="${y}" r=".9" fill="#FBFFD0"/></g></g>`,
            ),
          )
          .join('');
    // Progression: a golden bloom where new planks land (visible in daylight too).
    const bursts = W.fresh.planks
      .map((i, n) =>
        g(
          476,
          `<circle class="l-burst${i === PLANKS - 1 ? ' is-key' : ''}" style="--d:${(n * 0.14 + 0.15).toFixed(2)}s" cx="200" cy="${rd(562 - i * 10.2)}" r="${i === PLANKS - 1 ? 34 : 22}" fill="url(#l-burstglow)"/>`,
        ),
      )
      .join('');
    // Night sky over the far (camp) edge of the map: slow twinkles and, on clear nights, rare shooting stars.
    const STARS: readonly Point[] = [
      [6, 2],
      [14, 7],
      [23, 3],
      [31, 9],
      [40, 4],
      [52, 6],
      [61, 2],
      [70, 8],
      [78, 4],
      [88, 7],
      [94, 3],
      [46, 11],
      [19, 12],
      [84, 12],
    ];
    const skyN = moonlit
      ? `<div class="l-sky${cond === 'cloudy' ? ' is-cloudy' : ''}" aria-hidden="true">` +
        STARS.slice(0, cond === 'cloudy' ? 5 : 14)
          .map(
            ([x, y], i) =>
              `<i style="left:${x}%;top:${rd(y * 0.7 * (MH / WH))}%;--d:${(-i * 0.73).toFixed(2)}s;--s:${(0.7 + (i % 3) * 0.25).toFixed(2)}"></i>`,
          )
          .join('') +
        (cond !== 'cloudy'
          ? `<b class="l-shoot" style="--d:-4s;top:1.5%;left:22%"></b><b class="l-shoot" style="--d:-15s;top:5%;left:60%"></b>`
          : '') +
        `</div>`
      : '';
    const defs =
      `<defs><radialGradient id="w-glow"><stop offset="0" stop-color="#FFD873" stop-opacity=".85"/><stop offset="1" stop-color="#FFD873" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="l-pool"><stop offset="0" stop-color="#FFC56B" stop-opacity=".62"/><stop offset=".5" stop-color="#FFB257" stop-opacity=".26"/><stop offset="1" stop-color="#FFB257" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="l-ffglow"><stop offset="0" stop-color="#F1FF9E" stop-opacity=".95"/><stop offset=".4" stop-color="#E4F57E" stop-opacity=".35"/><stop offset="1" stop-color="#E4F57E" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="l-moonglow"><stop offset="0" stop-color="#EEF3FF" stop-opacity=".5"/><stop offset="1" stop-color="#EEF3FF" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="l-burstglow"><stop offset="0" stop-color="#FFE7A6" stop-opacity=".95"/><stop offset=".5" stop-color="#FFC83D" stop-opacity=".45"/><stop offset="1" stop-color="#FFC83D" stop-opacity="0"/></radialGradient></defs>`;
    // Butterflies only on sunny spring and summer days.
    const pct = (x: number, y: number) => {
      const p = at([x, y]);
      return `left:${rd((p[0] / MW) * 100)}%;top:${rd((p[1] / WH) * 100)}%`;
    };
    const bf = BFLY.filter((b) => open(b[0]))
      .slice(0, 5)
      .map(
        ([, x, y, c], i) =>
          `<span class="w-bfly" style="${pct(x, y)};--d:${-i * 2.3}s;--c:${c}"><svg viewBox="0 0 16 12"><path class="w-wing" d="M8 6C4 0 0 1 1 5s5 3 7 1Zm0 0c4-6 8-5 7-1s-5 3-7 1Z" fill="var(--c)"/><path d="M8 3.5v6" stroke="#1E2A3B" stroke-width="1.2" stroke-linecap="round"/></svg></span>`,
      )
      .join('');
    const wx = W.wx,
      c = wx.condition;
    const nLeaves =
      c === 'snow' || wx.season === 'winter'
        ? 0
        : c === 'wind' || c === 'storm'
          ? 9
          : wx.season === 'autumn'
            ? 7
            : 3;
    const leaves = trees()
      .filter((_, i) => i % 9 === 2)
      .slice(0, nLeaves)
      .map(
        (p, i) =>
          `<span class="w-leaf" style="${pct(p.x, p.y)};--d:${-i * 1.6}s"><svg viewBox="0 0 10 10"><path d="M1 9C1 4 4 1 9 1 9 6 6 9 1 9Z"/></svg></span>`,
      )
      .join('');
    const nClouds = { sunny: 2, cloudy: 5, rain: 5, storm: 5, snow: 4, wind: 4, fog: 3 }[c] || 3;
    const clouds = [
      [6, 78, -10],
      [36, 96, -60],
      [66, 84, -30],
      [20, 88, -45],
      [52, 70, -20],
    ]
      .slice(0, nClouds)
      .map(
        ([top, dur, d]) =>
          `<span class="w-cloud-track" style="top:${top}%;--dur:${dur}s;--d:${d}s"><span class="w-cloud"></span><span class="w-cloud-shadow"></span></span>`,
      )
      .join('');
    const wxLayer =
      (c === 'rain' || c === 'storm' ? `<div class="w-rainmist"></div>` : '') +
      (c === 'snow' ? snowFlakes() : '') +
      (c === 'fog'
        ? `<div class="w-fogbands">${[
            [-8, 8, 62, 9, 30, -4],
            [46, 21, 58, 8, 26, -11],
            [4, 38, 54, 10, 34, -7],
            [50, 55, 56, 8, 28, -15],
            [-6, 70, 60, 9, 32, -2],
            [42, 85, 58, 8, 27, -9],
          ]
            .map(
              ([x, y, w, h, dur, d]) =>
                `<i style="--x:${x}%;--y:${y}%;--w:${w}%;--h:${h}%;--dur:${dur}s;--d:${d}s"></i>`,
            )
            .join('')}</div>`
        : '') +
      (c === 'storm' ? `<div class="w-stormglow"></div>` : '') +
      // Opus: wind as short curling storybook gusts at staggered places, not horizontal lines across the map.
      (c === 'wind' || c === 'storm'
        ? `<div class="w-windlines">${[
            [12, 8],
            [27, 52],
            [41, 18],
            [58, 60],
            [72, 6],
            [86, 44],
          ]
            .map(
              ([y, x], i) =>
                `<i style="top:${y}%;left:${x}%;--d:${(-i * 1.15).toFixed(2)}s"><svg viewBox="0 0 64 16"><path d="M2 10C12 5 22 12 33 8S48 2 53 6Q57 10 52 12Q48 13 48 9" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/><path d="M14 14C22 12 28 14 34 13" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round" opacity=".7"/></svg></i>`,
            )
            .join('')}</div>`
        : '');
    // Sky life follows the season: storks and a V of migrants return in spring, a local flock and gliding
    // storks in summer, a long V leaving southwards in autumn, nothing in winter or bad weather.
    const bird = (i: number, dy: number) =>
      `<svg style="--i:${i};margin-top:${dy}px" viewBox="0 0 20 8"><path d="M1 6q4-6 9 0 5-6 9 0" stroke="#1E2A3B" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`;
    const vee = (n: number): string =>
      Array.from({ length: n }, (_, i) => bird(i, Math.abs(i - (n - 1) / 2) * 4)).join('');
    const glide = `<span class="w-glide" style="top:58%;--d:-14s"><svg viewBox="-14 -12 28 20"><path d="M-2 -2Q-8 -10 -13 -6Q-8 -3 -2 0Z" fill="#FBF8F3"/><path d="M-6 0q6-3 12 0-6 2-12 0Z" fill="#FBF8F3"/><path d="M6 -.4q3-1 5-.6l3 .4-3 .6" stroke="#E2725B" stroke-width="1" fill="none"/><path d="M-2 -2Q4 -10 10 -8Q5 -3 -2 0Z" fill="#1E2A3B"/></svg></span>`;
    const sky =
      A.migrants === 'arrive'
        ? `<span class="w-flock is-vee" style="top:18%;--d:-6s">${vee(5)}</span>${glide}`
        : A.migrants === 'local'
          ? `<span class="w-flock" style="top:22%;--d:-6s">${[0, 1, 2].map((i) => bird(i, i * 5)).join('')}</span>${glide}`
          : A.migrants === 'leave'
            ? `<span class="w-flock is-vee is-south" style="top:14%;--d:-10s">${vee(7)}</span>`
            : '';
    return (
      `<div class="w-snowcover" aria-hidden="true"></div><div class="w-wxtint" aria-hidden="true"></div><div class="w-tint" aria-hidden="true"></div><div class="l-wash" aria-hidden="true"></div>${skyN}` +
      `<svg class="w-lights${switching ? ' is-switching' : ''}" viewBox="0 0 ${MW} ${WH}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${defs}${moon}${pools}${winG}${lampG}${fire}${lanterns}${festiveGlow()}<g class="w-flies">${flies}</g></svg>` +
      (bursts
        ? `<svg class="l-fx" viewBox="0 0 ${MW} ${WH}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${bursts}</svg>`
        : '') +
      `<div class="w-fauna" aria-hidden="true">${clouds}<div class="w-day-only">${A.butterflies ? bf : ''}${sky}</div>${leaves}</div>` +
      `<div class="w-wxfx" aria-hidden="true">${wxLayer}</div>` +
      (c === 'rain' || c === 'storm' ? rainDrops(c === 'storm') : '')
    );
  }

  return { mapLayers };
}

export { FLIES, BFLY, snowFlakes, rainDrops, roofDrips };
