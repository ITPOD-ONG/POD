/*
 * The lived-in countryside of the learning-path map (Phase 8, proposed; prototype art/hamlets.js, ported verbatim and
 * checked against it): composed little scenes in the stretched land between the chapters (core/domain/map/hamlets.ts).
 * Drawn in the map's own picture-book manner (flat two-tone shapes, one light from the top-left, soft contact shadows,
 * no outlines or gradients) and mostly from the map's own kit: houses (scene-kit.ts bld, the town's and village's roof
 * sets, night windows and snow included), fences, gardens, trees and animals (plus-art.ts). New pieces, drawn the same
 * way: a flower stall, a carpenter's workshop, a hen house, an upturned boat, a stone well, orchard trees, a hay cart,
 * a wheelbarrow, rocks, a pond, a trough, a swing, barrels, a bicycle and a ball.
 *
 * Every scene follows the world: seasons (blossom, fruit, bare trees, a frozen pond), snow (bld's snow, caps on the new
 * pieces), the life simulation's animal rules (hens, sheep, ducks, rabbits only when the ambience has them out), the
 * region's state (no animals in a locked region; the town's houses grey until it opens) and Lite detail (no small props
 * or animals). Most animals stand still; a few (ducks, hens, a rabbit) keep the map's own small motions, which calm
 * mode, reduced motion and an off-screen map already stop. Static otherwise: no timers.
 *
 *   createHamlets({ W, ws, kit, X, lamp, treeArt, rich }) → { ground(R), items(R) } | null
 *     ground(R)   the flat parts (ponds, gardens, wildflowers) as one SVG string, world units
 *     items(R)    the standing parts as [worldGroundY, svg], depth-sorted with the map by map-scene.ts
 *     Only on the path map (ws.plain false): null on the classic map, which is drawn as it was.
 */
import { nth, type Point, type ScatterPoint } from '../../../core/domain/map/geometry';
import { SCENES, type HamletKind } from '../../../core/domain/map/hamlets';
import type { Ambient } from '../../../core/domain/map/life';
import type { RegionInfo } from '../../../core/domain/map/map-progress';
import type { Season } from '../../../core/domain/map/weather';
import type { RegionId } from '../../../core/domain/map/world-map';
import type { WorldSpace } from '../../../core/domain/map/world-space';
import { rd } from '../art/draw-kit';
import { K, type Pair } from './palette';
import type { PlusArt } from './plus-art';
import type { FolkOptions, SceneKit } from './scene-kit';
import { sceneLife, type SceneWorld } from './scene-world';

type Regions = Record<RegionId, RegionInfo>;
/** A standing piece: its ground line (world y) and its markup. */
type Item = [number, string];
/** A drawn scene: its flat ground markup and its standing pieces. */
type Drawn = { g: string; it: Item[] };
/** The render's context (see context()). */
type Context = Readonly<{
  R: Regions;
  reg: RegionId;
  A: Ambient;
  snow: boolean;
  season: Season;
  rich: boolean;
  open: boolean;
  town: boolean;
  out: boolean;
  fauna: boolean;
}>;
/** A villager's look with the skin and top given as indexes into the kit's SKINS and TOPS. */
type PersonLook = Omit<FolkOptions, 'skin' | 'top'> & { skin: number; top: number };

type Deps = Readonly<{
  W: SceneWorld;
  ws: WorldSpace;
  kit: Pick<
    SceneKit,
    | 'bld'
    | 'roofFor'
    | 'snowy'
    | 'snowCap'
    | 'snowOn'
    | 'groundC'
    | 'hen'
    | 'sheep'
    | 'duck'
    | 'folk'
    | 'TOPS'
    | 'SKINS'
  >;
  X: PlusArt;
  lamp: (at: Point) => string;
  treeArt: (p: ScatterPoint, i: number, R: Regions) => string;
  rich: () => boolean;
}>;

const HAY = ['#E3C47A', '#EED596', '#C9A453'] as const;
const DOOR = '#5A3F27';
/** The standing pieces a scene adds only in some states (typed, so each stays a [ground line, markup] pair). */
const list = (...items: Item[]): Item[] => items;

export function createHamlets({ W, ws, kit, X, lamp, treeArt, rich }: Deps) {
  if (ws.plain) return null;
  const { bld, roofFor, snowy, snowCap, snowOn, groundC, hen, sheep, duck, folk, TOPS, SKINS } =
    kit;
  /** A villager at work in a scene, standing still (only by daylight, in dry weather, in an open region, in full detail). */
  const person = (c: Context, x: number, y: number, o: PersonLook) =>
    c.rich && c.open && c.out
      ? `<g class="hm-still">${folk(x, y, { ...o, skin: o.skin % SKINS.length, top: nth(TOPS, o.top % TOPS.length) })}</g>`
      : '';
  const sh = X.sh,
    F = X.F;
  /** The design y whose world y is `yw` (for the map's own trees, which size themselves by their design region). */
  const designY = (yw: number) => {
    let a = -200,
      b = 1700;
    for (let k = 0; k < 40; k++) {
      const m = (a + b) / 2;
      if (ws.wy(m) < yw) a = m;
      else b = m;
    }
    return rd(b);
  };
  const regionOf = (yw: number): RegionId =>
    (ws.REGIONS.find((r) => yw >= r.y0 && yw < r.y1) || nth(ws.REGIONS, ws.REGIONS.length - 1)).id;

  /* ---------------------------------------------------------------- small pieces (new) */
  const barrel = (x: number, y: number) =>
    `${sh(x + 1, y + 0.4, 3.6)}<rect x="${rd(x - 3)}" y="${rd(y - 7)}" width="6" height="7" rx="1.6" fill="${K.wood}"/><rect x="${rd(x + 0.8)}" y="${rd(y - 7)}" width="2.2" height="7" rx="1" fill="${K.woodS}"/>` +
    `<path d="M${rd(x - 3)} ${rd(y - 5.2)}h6M${rd(x - 3)} ${rd(y - 1.9)}h6" stroke="${K.woodS}" stroke-width=".7"/><ellipse cx="${x}" cy="${rd(y - 7)}" rx="3" ry="1.1" fill="#C9935A"/>` +
    snowCap(x, y - 7.4, 2.7, 0.9);
  const crate = (x: number, y: number) =>
    `${sh(x + 1, y + 0.4, 4)}<rect x="${rd(x - 3.4)}" y="${rd(y - 5)}" width="6.8" height="5" fill="#C9935A"/><rect x="${rd(x + 1.8)}" y="${rd(y - 5)}" width="1.6" height="5" fill="${K.woodS}"/>` +
    `<path d="M${rd(x - 3.4)} ${rd(y - 5)}l5.2 5M${rd(x + 1.8)} ${rd(y - 5)}l-5.2 5" stroke="${K.wood}" stroke-width=".6"/>` +
    snowOn(x - 3.4, y - 5.2, x + 3.4, y - 5.2, 1.4);
  const bicycle = (x: number, y: number) =>
    `${sh(x + 0.5, y + 0.4, 6, 1)}<g fill="none" stroke-linecap="round"><circle cx="${rd(x - 4)}" cy="${rd(y - 2.6)}" r="2.6" stroke="${K.ink}" stroke-width=".7"/><circle cx="${rd(x + 4)}" cy="${rd(y - 2.6)}" r="2.6" stroke="${K.ink}" stroke-width=".7"/>` +
    `<path d="M${rd(x - 4)} ${rd(y - 2.6)}L${rd(x - 1)} ${rd(y - 6.2)}H${rd(x + 2.8)}L${rd(x + 4)} ${rd(y - 2.6)}M${rd(x - 1)} ${rd(y - 6.2)}L${rd(x + 0.6)} ${rd(y - 2.6)}L${rd(x + 2.8)} ${rd(y - 6.2)}" stroke="${K.tealL}" stroke-width=".9"/>` +
    `<path d="M${rd(x - 1.6)} ${rd(y - 7)}h1.8M${rd(x + 2.4)} ${rd(y - 6.4)}l.6-1.6h1.4" stroke="${K.ink}" stroke-width=".8"/></g>`;
  const wateringCan = (x: number, y: number) =>
    `${sh(x + 0.5, y + 0.3, 2.6)}<rect x="${rd(x - 2)}" y="${rd(y - 3.6)}" width="4" height="3.6" rx=".8" fill="${K.tealL}"/><rect x="${rd(x + 0.6)}" y="${rd(y - 3.6)}" width="1.4" height="3.6" rx=".5" fill="${K.tealS}"/>` +
    `<path d="M${rd(x + 2)} ${rd(y - 2.6)}l2.4-2" stroke="${K.tealL}" stroke-width=".8" stroke-linecap="round"/><path d="M${rd(x - 1.4)} ${rd(y - 3.6)}q1.4-1.8 2.8 0" stroke="${K.tealS}" stroke-width=".6" fill="none"/>`;
  const mailbox = (x: number, y: number) =>
    `${sh(x + 0.6, y + 0.3, 2.4)}<path d="M${x} ${y}v-6.4" stroke="${K.woodS}" stroke-width="1"/><rect x="${rd(x - 2.4)}" y="${rd(y - 9.4)}" width="4.8" height="3.2" rx="1.4" fill="${K.coral}"/>` +
    `<rect x="${rd(x + 1)}" y="${rd(y - 9.4)}" width="1.4" height="3.2" rx=".5" fill="${K.terraS}"/><path d="M${rd(x + 2.4)} ${rd(y - 9)}v-2h1.4" stroke="${K.yel}" stroke-width=".6" fill="none"/>` +
    snowCap(x, y - 9.6, 2.4, 0.7);
  const rods = (x: number, y: number) =>
    `<path d="M${x} ${y}l5.6-17M${rd(x + 2.4)} ${y}l7.6-15" stroke="${K.woodS}" stroke-width=".7" stroke-linecap="round"/><path d="M${rd(x + 5.6)} ${rd(y - 17)}q3 5 1.4 10M${rd(x + 10)} ${rd(y - 15)}q2.4 4 .8 8.4" stroke="#FFFFFF" stroke-width=".3" fill="none" opacity=".8"/>`;
  /** A flat boulder group: a big two-tone stone, a smaller one, moss on top (snow caps instead under snow). */
  function boulders(x: number, y: number, s = 1, flip?: boolean) {
    const f = flip ? -1 : 1,
      sn = snowy();
    return (
      `${sh(x + 2 * s, y + 0.5, 9 * s, 1.6 * s)}<ellipse cx="${x}" cy="${rd(y - 3 * s)}" rx="${rd(6.2 * s)}" ry="${rd(3.8 * s)}" fill="${F.stoneS}"/><ellipse cx="${rd(x - 0.9 * s)}" cy="${rd(y - 3.7 * s)}" rx="${rd(5 * s)}" ry="${rd(2.9 * s)}" fill="${F.stone}"/>` +
      `<ellipse cx="${rd(x + f * 6.6 * s)}" cy="${rd(y - 1.4 * s)}" rx="${rd(3 * s)}" ry="${rd(2 * s)}" fill="${F.stoneS}"/><ellipse cx="${rd(x + f * 6.2 * s)}" cy="${rd(y - 1.8 * s)}" rx="${rd(2.3 * s)}" ry="${rd(1.4 * s)}" fill="${F.stone}"/>` +
      (sn
        ? snowCap(x - 0.8 * s, y - 5.4 * s, 4 * s, 1.5 * s)
        : `<ellipse cx="${rd(x - 2.4 * s)}" cy="${rd(y - 5 * s)}" rx="${rd(2.2 * s)}" ry="${rd(1 * s)}" fill="${F.moss}" opacity=".85"/>`)
    );
  }
  /** Flower stall: a small cart with a striped awning and buckets of cut flowers (grey and bare while the town is closed). */
  function flowerStall(x: number, y: number, open: boolean) {
    const aw = open ? K.tealL : K.grey,
      aw2 = open ? K.cream : K.greyS,
      wood = open ? K.wood : K.grey,
      woodS = open ? K.woodS : K.greyS;
    let s =
      sh(x + 2, y + 0.6, 13) +
      `<path d="M${rd(x - 10)} ${rd(y - 10)}V${rd(y - 21)}M${rd(x + 8)} ${rd(y - 10)}V${rd(y - 21)}" stroke="${woodS}" stroke-width=".9"/>` +
      `<rect x="${rd(x - 11)}" y="${rd(y - 10)}" width="20" height="6" rx="1" fill="${wood}"/><rect x="${rd(x - 11)}" y="${rd(y - 5.4)}" width="20" height="1.4" fill="${woodS}"/>` +
      `<path d="M${rd(x + 9)} ${rd(y - 10)}l3-1.6v6l-3 1.6Z" fill="${woodS}"/><path d="M${rd(x + 11)} ${rd(y - 6)}l7 2.4" stroke="${woodS}" stroke-width="1.1" stroke-linecap="round"/>` +
      `<circle cx="${rd(x - 5)}" cy="${rd(y - 2.6)}" r="2.6" fill="none" stroke="${K.ink}" stroke-width=".9"/><path d="M${rd(x - 5)} ${rd(y - 5.2)}v5.2M${rd(x - 7.6)} ${rd(y - 2.6)}h5.2" stroke="${K.ink}" stroke-width=".4"/>`;
    if (open)
      X.FLOWERS.forEach(([c, cs], i) => {
        const bx = x - 8.6 + i * 4.2;
        s +=
          `<rect x="${rd(bx - 1.4)}" y="${rd(y - 12.2)}" width="2.8" height="2.4" rx=".5" fill="${K.stoneS}"/><circle cx="${rd(bx - 0.7)}" cy="${rd(y - 13)}" r="1.3" fill="${cs}"/><circle cx="${rd(bx + 0.5)}" cy="${rd(y - 13.6)}" r="1.3" fill="${c}"/>` +
          `<circle cx="${rd(bx - 0.2)}" cy="${rd(y - 14.4)}" r="1" fill="${c}"/>`;
      });
    s +=
      `<path d="M${rd(x - 12.5)} ${rd(y - 21)}h23l-1.6 4.2h-19.8Z" fill="${aw2}"/>` +
      [0, 1, 2, 3]
        .map(
          (i) =>
            `<path d="M${rd(x - 12.5 + i * 5.75)} ${rd(y - 21)}h2.9l-.3 4.2h-2.9Z" fill="${aw}"/>`,
        )
        .join('') +
      `<path d="M${rd(x - 12.5)} ${rd(y - 21)}h23v-1.3h-23Z" fill="${open ? K.tealS : K.greyS}"/>` +
      Array.from(
        { length: 6 },
        (_, i) =>
          `<circle cx="${rd(x - 10.6 + i * 3.96)}" cy="${rd(y - 16.8)}" r="1.1" fill="${i % 2 ? aw : aw2}"/>`,
      ).join('') +
      snowOn(x - 12.5, y - 22, x + 10.5, y - 22, 2);
    return s;
  }
  /** The carpenter's workshop: a plank shed with a wide open door, a workbench and tools inside, a sawhorse outside. */
  function workshop(x: number, y: number, open: boolean) {
    const inner =
      `<rect x="${rd(x - 9)}" y="${rd(y - 10)}" width="12" height="10" fill="${DOOR}"/><rect x="${rd(x - 8)}" y="${rd(y - 5)}" width="10" height="1.3" fill="${K.wood}"/>` +
      `<path d="M${rd(x - 7)} ${rd(y - 3.7)}v3.6M${rd(x + 1)} ${rd(y - 3.7)}v3.6" stroke="${K.wood}" stroke-width=".8"/><path d="M${rd(x - 6)} ${rd(y - 9)}h3l-.6 2h-2Z" fill="${K.stone}"/>` +
      `<path d="M${rd(x - 1.4)} ${rd(y - 9.2)}v3M${rd(x - 2.4)} ${rd(y - 9.2)}h2" stroke="${K.stoneS}" stroke-width=".7"/><rect x="${rd(x - 7)}" y="${rd(y - 12.8)}" width="8" height="2.2" rx=".5" fill="${open ? K.yel : K.grey}"/>` +
      `<path d="M${rd(x - 5)} ${rd(y - 11.7)}h4" stroke="${K.ink}" stroke-width=".5" stroke-dasharray=".7 .5"/>`;
    return bld(x, y, {
      w: 28,
      h: 13,
      d: 10,
      r: 8,
      wall: open ? [K.wood, K.woodS] : [K.grey, K.greyS],
      roof: open ? [F.grey, F.greyS] : [K.greyS, '#9C927E'],
      door: false,
      win: 1,
      doorX: -3,
      extra: inner,
    });
  }
  const sawhorse = (x: number, y: number) =>
    `${sh(x + 1, y + 0.4, 7)}<path d="M${rd(x - 5)} ${y}l1.6-5.4M${rd(x - 1.8)} ${y}l-1.6-5.4M${rd(x + 2.4)} ${y}l1.6-5.4M${rd(x + 5.6)} ${y}l-1.6-5.4" stroke="${K.woodS}" stroke-width=".9" stroke-linecap="round"/>` +
    `<rect x="${rd(x - 6)}" y="${rd(y - 6.4)}" width="12" height="1.4" rx=".4" fill="${K.wood}"/><rect x="${rd(x - 8)}" y="${rd(y - 8)}" width="15" height="1.6" rx=".4" fill="#E0BE8A"/>` +
    snowOn(x - 8, y - 8.2, x + 7, y - 8.2, 1.4);
  /** Hen house: a little plank hut on the ground with a round pop hole and a ramp. */
  const coop = (x: number, y: number) =>
    bld(x, y, {
      w: 16,
      h: 8,
      d: 9,
      r: 6,
      wall: [K.wood, K.woodS],
      roof: [K.terra, K.terraS],
      door: false,
      win: 0,
      extra:
        `<circle cx="${rd(x - 2)}" cy="${rd(y - 3.4)}" r="1.9" fill="${DOOR}"/><path d="M${rd(x - 2)} ${rd(y - 1.4)}l-5 3.4" stroke="${K.woodS}" stroke-width="1.8"/>` +
        `<path d="M${rd(x - 3.4)} ${rd(y - 0.4)}l-.8.6M${rd(x - 5)} ${rd(y + 0.7)}l-.8.6" stroke="${K.wood}" stroke-width=".5"/><rect x="${rd(x + 3)}" y="${rd(y - 6)}" width="3" height="2.4" fill="${DOOR}" opacity=".8"/>`,
    });
  /** A rowing boat turned over on the bank to dry, its oars beside it. */
  const boatUp = (x: number, y: number) =>
    `${sh(x + 1, y + 0.8, 12, 2)}<path d="M${rd(x - 12)} ${rd(y - 1.5)}Q${x} ${rd(y + 1.4)} ${rd(x + 12)} ${rd(y - 1.5)}Q${x} ${rd(y + 2.8)} ${rd(x - 12)} ${rd(y - 1.5)}Z" fill="${K.terraS}"/>` +
    `<path d="M${rd(x - 12)} ${rd(y - 1.5)}Q${x} ${rd(y - 9.4)} ${rd(x + 12)} ${rd(y - 1.5)}Q${x} ${rd(y + 1.4)} ${rd(x - 12)} ${rd(y - 1.5)}Z" fill="${K.coral}"/>` +
    `<path d="M${rd(x - 10)} ${rd(y - 3.2)}Q${x} ${rd(y - 8.2)} ${rd(x + 10)} ${rd(y - 3.2)}" stroke="#F08A6A" stroke-width=".8" fill="none"/><path d="M${rd(x - 11)} ${rd(y - 1.8)}Q${x} ${rd(y - 5)} ${rd(x + 11)} ${rd(y - 1.8)}" stroke="${K.terraS}" stroke-width=".6" fill="none"/>` +
    `<path d="M${rd(x + 7)} ${rd(y + 2.4)}l13-3" stroke="${K.wood}" stroke-width="1" stroke-linecap="round"/><ellipse cx="${rd(x + 20.4)}" cy="${rd(y - 0.8)}" rx="2.6" ry="1.1" fill="${K.wood}" transform="rotate(-13 ${rd(x + 20.4)} ${rd(y - 0.8)})"/>` +
    (snowy()
      ? `<path d="M${rd(x - 9)} ${rd(y - 3.6)}Q${x} ${rd(y - 9.6)} ${rd(x + 9)} ${rd(y - 3.6)}Q${x} ${rd(y - 6)} ${rd(x - 9)} ${rd(y - 3.6)}Z" fill="#FCFCFA"/>`
      : '');
  /** A stone draw-well with a little roof, the crank and its bucket. */
  const well = (x: number, y: number) =>
    `${sh(x + 1.5, y + 0.6, 7)}<rect x="${rd(x - 5.5)}" y="${rd(y - 6)}" width="11" height="6" fill="${K.stone}"/><rect x="${rd(x + 2)}" y="${rd(y - 6)}" width="3.5" height="6" fill="${K.stoneS}"/>` +
    `<path d="M${rd(x - 5.5)} ${rd(y - 3)}h11M${rd(x - 2.4)} ${rd(y - 6)}v3M${rd(x + 1.8)} ${rd(y - 3)}v3" stroke="${K.stoneS}" stroke-width=".5"/><ellipse cx="${x}" cy="${rd(y - 6)}" rx="5.5" ry="2" fill="${K.stone}"/>` +
    `<ellipse cx="${x}" cy="${rd(y - 6)}" rx="4" ry="1.3" fill="${snowy() ? '#DCEAF2' : '#2E5A63'}"/><path d="M${rd(x - 5)} ${rd(y - 6)}V${rd(y - 16)}M${rd(x + 5)} ${rd(y - 6)}V${rd(y - 16)}" stroke="${K.woodS}" stroke-width="1.2"/>` +
    `<path d="M${rd(x - 5)} ${rd(y - 12.5)}h10" stroke="${K.wood}" stroke-width=".9"/><path d="M${rd(x + 1.6)} ${rd(y - 12.5)}v2.6" stroke="${K.ink}" stroke-width=".35"/><rect x="${rd(x + 0.6)}" y="${rd(y - 10)}" width="2.2" height="2" rx=".4" fill="${K.woodS}"/>` +
    `<path d="M${rd(x - 7.5)} ${rd(y - 15)}L${x} ${rd(y - 19.5)}L${rd(x + 7.5)} ${rd(y - 15)}Z" fill="${K.terra}"/><path d="M${x} ${rd(y - 19.5)}L${rd(x + 7.5)} ${rd(y - 15)}H${x}Z" fill="${K.terraS}"/>` +
    snowCap(x, y - 17, 5.6, 1.4);
  /** A straw bee skep on a little stand. */
  const skep = (x: number, y: number) =>
    `${sh(x + 1, y + 0.4, 4)}<rect x="${rd(x - 3.6)}" y="${rd(y - 2.4)}" width="7.2" height="2.4" fill="${K.woodS}"/><path d="M${rd(x - 3.2)} ${rd(y - 2.4)}q0-6.4 3.2-6.6 3.2.2 3.2 6.6Z" fill="${HAY[0]}"/>` +
    `<path d="M${rd(x - 2.9)} ${rd(y - 4.4)}h5.8M${rd(x - 2.3)} ${rd(y - 6.4)}h4.6" stroke="${HAY[2]}" stroke-width=".6"/><path d="M${rd(x + 0.6)} ${rd(y - 2.4)}q0-6.4-.2-6.6 3 .4 2.8 6.6Z" fill="${HAY[2]}" opacity=".55"/>` +
    `<ellipse cx="${x}" cy="${rd(y - 3)}" rx=".8" ry=".6" fill="${DOOR}"/>` +
    snowCap(x, y - 8.4, 2.6, 1);
  const trough = (x: number, y: number) =>
    `${sh(x + 1, y + 0.5, 8)}<rect x="${rd(x - 7)}" y="${rd(y - 4)}" width="14" height="4" rx="1" fill="${K.wood}"/><rect x="${rd(x - 7)}" y="${rd(y - 1.2)}" width="14" height="1.2" fill="${K.woodS}"/>` +
    `<rect x="${rd(x - 6)}" y="${rd(y - 3.4)}" width="12" height="1.5" rx=".6" fill="${snowy() ? '#FCFCFA' : K.water}"/>`;
  /** Hay cart: a plank cart heaped with hay, two wheels and its shafts resting on the ground. */
  const hayCart = (x: number, y: number) =>
    `${sh(x + 2, y + 0.6, 13)}<circle cx="${rd(x + 6)}" cy="${rd(y - 3.4)}" r="3" fill="none" stroke="${K.woodS}" stroke-width="1.1"/>` +
    `<rect x="${rd(x - 11)}" y="${rd(y - 9)}" width="20" height="4.4" rx="1" fill="${K.wood}"/><rect x="${rd(x - 11)}" y="${rd(y - 5.8)}" width="20" height="1.4" fill="${K.woodS}"/>` +
    `<path d="M${rd(x - 11)} ${rd(y - 9)}q1.6-7.6 10-8q8.6 0 10 8Z" fill="${snowy() ? '#FCFCFA' : HAY[0]}"/><path d="M${rd(x - 8)} ${rd(y - 10)}q1.6-5 7-5.4q5 0 6.4 3.6" stroke="${snowy() ? '#DCE4EF' : HAY[1]}" stroke-width="2" fill="none" stroke-linecap="round"/>` +
    (snowy()
      ? ''
      : `<path d="M${rd(x - 3)} ${rd(y - 14)}l-1.4 3M${rd(x + 2)} ${rd(y - 14.6)}l.6 3M${rd(x + 6)} ${rd(y - 12)}l1.4 2.4" stroke="${HAY[2]}" stroke-width=".5"/>`) +
    `<circle cx="${rd(x - 5.6)}" cy="${rd(y - 3.2)}" r="3.2" fill="none" stroke="${K.woodS}" stroke-width="1.2"/><path d="M${rd(x - 5.6)} ${rd(y - 6.4)}v6.4M${rd(x - 8.8)} ${rd(y - 3.2)}h6.4" stroke="${K.woodS}" stroke-width=".6"/>` +
    `<path d="M${rd(x + 9)} ${rd(y - 6.4)}l9 5.6M${rd(x + 9)} ${rd(y - 5)}l7.6 5.6" stroke="${K.woodS}" stroke-width=".9" stroke-linecap="round"/>`;
  /** Wheelbarrow with the season's load (pumpkins in autumn, a sack of potatoes otherwise). */
  const barrow = (x: number, y: number, autumn: boolean) =>
    `${sh(x + 1, y + 0.5, 8)}<path d="M${rd(x - 7)} ${rd(y - 1)}l-3.4 1.6M${rd(x - 6)} ${rd(y - 3)}l-5 1" stroke="${K.woodS}" stroke-width=".9" stroke-linecap="round"/>` +
    `<path d="M${rd(x - 7)} ${rd(y - 6.4)}h11l-1.8 4.6h-7.4Z" fill="${K.tealL}"/><path d="M${rd(x - 7)} ${rd(y - 6.4)}h11v1h-11Z" fill="${K.tealS}"/><circle cx="${rd(x + 4.4)}" cy="${rd(y - 1.8)}" r="1.9" fill="${K.ink}"/><circle cx="${rd(x + 4.4)}" cy="${rd(y - 1.8)}" r=".7" fill="${K.stone}"/>` +
    (snowy()
      ? snowCap(x - 1.6, y - 6.8, 5, 1.4)
      : autumn
        ? X.pumpkin(rd(x - 3.4), rd(y - 6), 0.6) + X.pumpkin(rd(x + 0.6), rd(y - 6.4), 0.5)
        : `<ellipse cx="${rd(x - 1.6)}" cy="${rd(y - 7.2)}" rx="4.6" ry="1.8" fill="#C9B184"/><circle cx="${rd(x - 3)}" cy="${rd(y - 7.6)}" r=".9" fill="#E0C79A"/><circle cx="${rd(x - 0.4)}" cy="${rd(y - 7.8)}" r=".8" fill="#E0C79A"/>`);
  /** An orchard tree: smaller than the meadow trees, with blossom in spring, apples in summer and autumn, bare in winter. */
  function fruitTree(x: number, y: number, i: number, A: Ambient) {
    const r = rd(5.4 + (i % 3) * 0.5),
      cy = rd(y - r - 4);
    if (A.bareTrees || snowy()) return `<g class="w-tree">${X.bareTree(x, y, r)}</g>`;
    const season = W.wx.season,
      fruit = season === 'summer' || season === 'autumn';
    return (
      `<g class="w-tree"><ellipse cx="${rd(x + 2.4)}" cy="${rd(y + 0.5)}" rx="${rd(r * 0.85)}" ry="${rd(r * 0.28)}" fill="${K.ink}" opacity=".12"/><rect x="${rd(x - 1)}" y="${rd(y - 5)}" width="2" height="5" fill="${K.woodS}"/>` +
      `<circle class="tA" cx="${x}" cy="${cy}" r="${r}"/><circle class="tB" cx="${rd(x - r * 0.2)}" cy="${rd(cy - r * 0.22)}" r="${rd(r * 0.7)}"/>` +
      (A.blossom ? X.blossom(x, cy, r, i) : '') +
      (fruit
        ? (
            [
              [-0.35, -0.1],
              [0.3, 0.15],
              [0, 0.45],
              [0.4, -0.4],
            ] as const
          )
            .map(
              ([dx, dy]) =>
                `<circle cx="${rd(x + dx * r)}" cy="${rd(cy + dy * r)}" r="1.1" fill="${season === 'autumn' ? K.ochre : K.coral}"/>`,
            )
            .join('')
        : '') +
      `</g>`
    );
  }
  /** A small pond in the meadow: a shaded bank, water with a light top and a glint, lily pads; ice and snow in winter. */
  function pond(x: number, y: number, rx: number, ry: number, reg: RegionId) {
    const ice = snowy() || W.wx.season === 'winter';
    const [w0, w1, w2] = ice ? ['#BFD9E4', '#DCEDF4', '#FFFFFF'] : [K.waterS, K.water, K.waterL];
    return (
      `<ellipse cx="${rd(x + 1)}" cy="${rd(y + 1.2)}" rx="${rd(rx + 4)}" ry="${rd(ry + 3)}" fill="${groundC(reg, 1)}"/><ellipse cx="${x}" cy="${y}" rx="${rd(rx + 1.6)}" ry="${rd(ry + 1.3)}" fill="${ice ? '#FCFCFA' : '#B9A67C'}" opacity="${ice ? 1 : 0.55}"/>` +
      `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${w0}"/><ellipse cx="${rd(x - 1)}" cy="${rd(y - 0.9)}" rx="${rd(rx - 1.6)}" ry="${rd(ry - 1.8)}" fill="${w1}"/>` +
      `<path d="M${rd(x - rx * 0.62)} ${rd(y - ry * 0.3)}q${rd(rx * 0.35)} ${rd(-ry * 0.45)} ${rd(rx * 0.8)} ${rd(-ry * 0.42)}" stroke="${w2}" stroke-width="1.2" fill="none" stroke-linecap="round" opacity=".85"/>` +
      (ice
        ? `<path d="M${rd(x - rx * 0.3)} ${rd(y + ry * 0.2)}l4-2 3 1.4M${rd(x + rx * 0.3)} ${rd(y - ry * 0.1)}l-3 2" stroke="#A9C9D8" stroke-width=".5" fill="none"/>`
        : X.lily(rd(x - rx * 0.3), rd(y + ry * 0.25), true) +
          X.lily(rd(x + rx * 0.35), rd(y - ry * 0.15), false))
    );
  }

  /* ---------------------------------------------------------------- scenes */
  // Each returns { g: flat ground markup, it: [[worldGroundY, svg]] }. c: the render's context (see context()).
  const S: Readonly<Record<HamletKind, (at: Point, c: Context) => Drawn>> = {
    townGarden([x, y], c) {
      const t = c.town;
      return {
        g:
          X.vegGarden(x + 54, y - 26, 30, 16, c.snow ? 'snow' : c.A.veg, c.A) +
          (c.rich && !c.snow ? X.meadow(x - 12, y + 2, 26, 6, 11, c.A) : ''),
        it: [
          [
            y,
            bld(x, y, {
              w: 22,
              h: 14,
              roof: roofFor('town', 0, t),
              wall: t ? [K.wall, K.wallS] : [K.grey, K.greyS],
              chimney: true,
              smoke: c.A.houseSmoke,
              boxes: t,
            }),
          ],
          [
            y - 4,
            bld(x + 32, y - 4, {
              w: 20,
              h: 12,
              roof: roofFor('town', 1, t),
              wall: t ? [K.wall, K.wallS] : [K.grey, K.greyS],
              win: 1,
              doorX: -4,
            }),
          ],
          [y - 7, X.wattle(x + 52, y - 7, x + 86, y - 7)],
          ...(c.rich && t
            ? list([y + 1, bicycle(x + 18, y + 1)], [y - 11, wateringCan(x + 49, y - 11)])
            : []),
          [y - 12, t ? person(c, x + 68, y - 12, { skin: 1, top: 2, hat: 'brim', bend: 10 }) : ''],
        ],
      };
    },
    flowerCorner([x, y], c) {
      const t = c.town;
      return {
        g: '',
        it: [
          [y, flowerStall(x, y, t)],
          [y + 2, X.benchArt(x + 38, y + 2)],
          [y + 3, X.planter(x - 30, y + 3, c.A)],
          [y + 5, X.planter(x - 20, y + 5, c.A)],
          [y + 4, lamp([x + 58, y + 4])],
          ...(c.rich && t
            ? list([y + 2.2, `<g class="hm-still">${X.cat(x + 41, y - 1.4, 'sleep')}</g>`])
            : []),
        ],
      };
    },
    townCorner([x, y], c) {
      const t = c.town,
        wall: Pair = t ? [K.wall, K.wallS] : [K.grey, K.greyS];
      const awning = t
        ? `<path d="M${x + 15} ${y - 7}h22l-1.4 4h-19.2Z" fill="${K.cream}"/>` +
          [0, 1, 2]
            .map(
              (i) =>
                `<path d="M${rd(x + 15 + i * 7.4)} ${y - 7}h3.7l-.4 4h-3.7Z" fill="${K.coral}"/>`,
            )
            .join('')
        : '';
      return {
        g: '',
        it: [
          [y, bld(x, y, { w: 18, h: 18, roof: roofFor('town', 2, t), wall })],
          [
            y - 2,
            bld(x + 26, y - 2, {
              w: 22,
              h: 13,
              roof: roofFor('town', 0, t),
              wall,
              chimney: true,
              smoke: c.A.houseSmoke,
              extra: awning,
            }),
          ],
          [y + 4, lamp([x + 60, y + 4])],
          ...(c.rich
            ? list(
                [y + 3, barrel(x + 45, y + 3)],
                [y + 5, barrel(x + 51, y + 5) + crate(x + 46, y + 8)],
              )
            : []),
        ],
      };
    },
    workshop([x, y], c) {
      return {
        g: '',
        it: [
          [y, workshop(x, y, c.town)],
          [y + 9, sawhorse(x - 8, y + 9)],
          [y + 4, X.woodpile(x + 23, y + 4, c.snow || c.season === 'winter')],
          [
            y + 8,
            c.town ? person(c, x - 19, y + 8, { skin: 2, top: 3, hat: 'cap', apron: K.wood }) : '',
          ],
        ],
      };
    },
    fisherHut([x, y], c) {
      return {
        g: '',
        it: [
          [
            y,
            bld(x, y, {
              w: 20,
              h: 11,
              d: 10,
              r: 7,
              roof: roofFor('river', 0, true),
              win: 1,
              doorX: 4,
              chimney: true,
              smoke: c.A.houseSmoke,
            }),
          ],
          [y + 1, boatUp(x + 38, y + 1)],
          [y + 2, X.netFrame(x + 66, y + 2)],
          ...(c.rich ? list([y + 0.2, rods(x + 14, y + 0.2)]) : []),
        ],
      };
    },
    pasture([x, y], c) {
      const out = c.fauna && c.A.sheep;
      return {
        g: c.rich && !c.snow ? X.meadow(x + 96, y - 26, 40, 12, 41, c.A) : '',
        it: [
          [y + 1, X.rails(x, y + 1, x + 150, y + 1)],
          [y - 6, trough(x + 84, y - 6)],
          ...(out
            ? list(
                [y - 10, `<g class="hm-still">${sheep(x + 28, y - 10, 0)}</g>`],
                [y - 5, `<g class="hm-still">${sheep(x + 56, y - 5, 0, true)}</g>`],
                [y - 3, `<g class="hm-still">${X.lamb(x + 42, y - 3, 0)}</g>`],
                [y - 12, `<g class="hm-still">${sheep(x + 122, y - 12, 0, true)}</g>`],
              )
            : []),
          ...(c.rich && c.open
            ? list([y - 5, `<g class="hm-still">${X.dog(x + 142, y - 5, 'lie', true)}</g>`])
            : []),
        ],
      };
    },
    orchard([x, y], c) {
      const back = [0, 30, 60, 90].map((dx, i): Item => [y, fruitTree(x + dx, y, i, c.A)]);
      const front = [14, 44, 74].map((dx, i): Item => [
        y + 19,
        fruitTree(x + dx, y + 19, i + 4, c.A),
      ]);
      const ladder =
        `<path d="M${x + 64} ${y + 1}l-3.4-15M${x + 67} ${y + 1}l-3.4-15" stroke="${K.wood}" stroke-width=".8"/>` +
        [0, 1, 2, 3]
          .map(
            (k) =>
              `<path d="M${rd(x + 63.6 - k * 0.8)} ${rd(y - 1.6 - k * 3.4)}h3" stroke="${K.wood}" stroke-width=".7"/>`,
          )
          .join('');
      return {
        g: '',
        it: [
          ...back,
          ...front,
          ...(c.rich && !c.snow ? list([y + 1.2, ladder]) : []),
          ...((c.season === 'summer' || c.season === 'autumn') && !c.snow
            ? list([y + 22, X.appleBasket(x + 88, y + 22)])
            : []),
        ],
      };
    },
    hayCart([x, y]) {
      return { g: '', it: [[y, hayCart(x, y)]] };
    },
    barrowCorner([x, y], c) {
      const autumn = c.season === 'autumn' && !c.snow;
      return {
        g: '',
        it: [
          [y, barrow(x, y, autumn)],
          ...(c.rich
            ? list([y + 1, X.sack(x + 22, y + 1, 0)], [y + 2.4, X.sack(x + 28, y + 2.4, 1)])
            : []),
          ...(autumn ? list([y + 1, X.pumpkin(x - 14, y + 1)]) : []),
        ],
      };
    },
    rocks([x, y]) {
      return {
        g: '',
        it: [
          [y, boulders(x, y, 1)],
          [y + 8, boulders(x + 12, y + 8, 0.6, true)],
        ],
      };
    },
    henYard([x, y], c) {
      const out = c.fauna && c.A.hens;
      return {
        g: '',
        it: [
          [y, coop(x, y)],
          [y + 13, X.wattle(x - 50, y + 13, x + 22, y + 13)],
          ...(out
            ? list(
                [y + 4, hen(x - 34, y + 4, 0)],
                [y + 8, hen(x - 20, y + 8, -0.8, true)],
                [
                  y + 9,
                  `<g class="hm-still">${X.chick(x - 28, y + 9, 0)}${X.chick(x - 25, y + 10, 0)}</g>`,
                ],
                [y + 2, `<g class="hm-still">${X.rooster(x - 12, y + 2)}</g>`],
              )
            : []),
          [
            y + 11,
            person(c, x - 46, y + 11, {
              skin: 0,
              top: 1,
              hat: 'kerchief',
              dress: true,
              flip: true,
            }),
          ],
        ],
      };
    },
    gardenCottage([x, y], c) {
      return {
        g: X.vegGarden(x - 26, y - 54, 42, 18, c.snow ? 'snow' : c.A.veg, c.A),
        it: [
          [
            y,
            bld(x, y, {
              w: 24,
              roof: [K.terra, K.terraS],
              chimney: true,
              smoke: c.A.houseSmoke,
              boxes: true,
            }) +
              X.houseExtras(x, y, {
                rs: K.terraS,
                shutters: c.A.shutters,
                opening: W.shutOpening,
                shc: K.tealL,
              }),
          ],
          ...(c.rich ? list([y + 5, mailbox(x - 18, y + 5)]) : []),
          ...(c.season === 'autumn' && !c.snow
            ? list([y + 46, X.pumpkin(x - 20, y + 46) + X.pumpkin(x - 12, y + 47, 0.8)])
            : []),
        ],
      };
    },
    meadowRocks([x, y], c) {
      return {
        g: c.rich && !c.snow ? X.meadow(x - 24, y - 20, 40, 12, 53, c.A) : '',
        it: [
          [y, boulders(x, y, 0.9)],
          [y + 4, boulders(x + 17, y + 4, 0.55, true)],
          ...(c.rich && c.open && c.A.rabbits
            ? list([y + 3, `<g class="hm-still">${X.rabbit(x - 14, y + 3, 0)}</g>`])
            : []),
        ],
      };
    },
    duckPond([x, y], c) {
      const ice = c.snow || c.season === 'winter',
        out = c.fauna && c.A.ducks && !ice;
      // Kept clear of the winter hares that map-scene.ts sets down just east of it (design 332/346, 1008–1014).
      return {
        g: pond(x, y, 22, 9.5, c.reg) + (c.rich ? X.stones(x + 8, y + 12) : ''),
        it: [
          ...(c.rich && !c.snow
            ? list(
                [y - 8, X.cattail(x - 18, y - 8, 0) + X.cattail(x - 12, y - 10, 1)],
                [y + 9, X.cattail(x + 20, y + 9, 2)],
              )
            : []),
          ...(out
            ? list(
                [y + 1, `<g class="hm-paddle">${duck(x - 2, y + 1, 0)}</g>`],
                [y + 4, `<g class="hm-paddle">${duck(x + 8, y + 3, -4.5, K.yelS)}</g>`],
                [
                  y + 3,
                  `<g class="hm-still">${X.duckling(x - 10, y + 2, 0)}${X.duckling(x - 14, y + 3, 0)}</g>`,
                ],
              )
            : []),
        ],
      };
    },
    wellCottage([x, y], c) {
      return {
        g: c.rich && !c.snow ? X.meadow(x + 30, y + 3, 34, 6, 61, c.A) : '',
        it: [
          [
            y,
            bld(x, y, {
              w: 24,
              roof: [K.ochre, K.ochreS],
              chimney: true,
              smoke: c.A.houseSmoke,
              boxes: true,
            }) +
              X.houseExtras(x, y, {
                rs: K.ochreS,
                shutters: c.A.shutters,
                opening: W.shutOpening,
                shc: K.coral,
                porch: true,
              }),
          ],
          [y - 2, well(x + 42, y - 2)],
          ...(c.rich && !c.snow
            ? list([
                y + 3,
                `<g class="hm-still">${X.cat(x - 3, y + 3, 'sleep', '#C98A4B', '#A86C33')}</g>`,
              ])
            : []),
        ],
      };
    },
    eastFarm([x, y], c) {
      return {
        g: X.vegGarden(x - 22, y + 18, 38, 14, c.snow ? 'snow' : c.A.veg, c.A),
        it: [
          [
            y,
            bld(x, y, {
              w: 22,
              roof: [K.tealL, K.tealS],
              chimney: true,
              smoke: c.A.houseSmoke,
            }) +
              X.houseExtras(x, y, {
                rs: K.tealS,
                shutters: c.A.shutters,
                opening: W.shutOpening,
                shc: K.coral,
              }),
          ],
          [y + 36, X.wattle(x - 24, y + 36, x + 18, y + 36)],
          [y + 62, X.woodpile(x + 2, y + 62, c.snow || c.season === 'winter')],
          ...(c.A.laundry ? list([y + 52, X.laundry(x - 20, x + 14, y + 52)]) : []),
        ],
      };
    },
    townPark([x, y], c) {
      const yd = designY(y);
      return {
        g: c.rich && !c.snow ? X.meadow(x + 8, y - 20, 34, 9, 19, c.A) : '',
        it: [
          [y, ws.g(yd, treeArt({ x, y: yd, s: 0.7 }, 7, c.R))],
          [y + 14, X.benchArt(x + 24, y + 14)],
          [y + 16, lamp([x + 44, y + 16])],
          ...(c.rich && c.town && c.out
            ? list([
                y + 17,
                `<g class="hm-still">${X.pigeon(x + 32, y + 17, 0)}${X.pigeon(x + 36, y + 18.4, 0, true)}</g>`,
              ])
            : []),
        ],
      };
    },
    grove([x, y]) {
      return {
        g: '',
        it: [
          [y, X.conifer(x, y, 0.8, 1)],
          [y - 6, X.conifer(x + 16, y - 6, 0.66, 2)],
          [y + 5, X.edgeBush(x + 22, y + 5, 'l', 0.8)],
        ],
      };
    },
    beekeeper([x, y], c) {
      return {
        g: c.rich && !c.snow ? X.meadow(x - 46, y - 26, 34, 9, 29, c.A) : '',
        it: [
          [
            y,
            bld(x, y, {
              w: 22,
              roof: [K.terra, K.terraS],
              chimney: true,
              smoke: c.A.houseSmoke,
              win: 1,
              doorX: 4,
            }) +
              X.houseExtras(x, y, {
                rs: K.terraS,
                shutters: c.A.shutters,
                opening: W.shutOpening,
                shc: K.tealL,
              }),
          ],
          [y - 18, skep(x - 24, y - 18)],
          [y - 14, skep(x - 16, y - 14)],
        ],
      };
    },
    pumpkinPatch([x, y], c) {
      return {
        g: X.vegGarden(
          x,
          y,
          40,
          13,
          c.snow ? 'snow' : c.season === 'autumn' ? 'harvest' : c.A.veg,
          c.A,
        ),
        it: [
          [y + 17, X.wattle(x - 2, y + 17, x + 46, y + 17)],
          ...(c.rich ? list([y + 9, wateringCan(x - 6, y + 9)]) : []),
        ],
      };
    },
    swingTree([x, y], c) {
      const yd = designY(y),
        cy = y - 15;
      const swing = `<path d="M${x + 6} ${cy + 6}L${x + 7.6} ${y - 3}M${x + 10.6} ${cy + 5}L${x + 12} ${y - 3}" stroke="${K.ink}" stroke-width=".45" opacity=".8"/><rect x="${x + 6.6}" y="${y - 3.6}" width="6.6" height="1.5" rx=".5" fill="${K.wood}"/>`;
      return {
        g: c.rich && !c.snow ? X.meadow(x + 24, y - 14, 46, 12, 83, c.A) : '',
        it: [
          [y, ws.g(yd, treeArt({ x, y: yd, s: 1 }, 3, c.R)) + (c.snow ? '' : swing)],
          [y - 2.2, person(c, x + 10, y - 2.2, { skin: 2, top: 0, kid: true, sit: true })],
        ],
      };
    },
  };

  /** The render's context: weather, season, ambience, detail and region states. */
  function context(R: Regions, at: Point): Context {
    const reg = regionOf(at[1]);
    const L = sceneLife(W).ctx;
    return {
      R,
      reg,
      A: sceneLife(W).amb,
      snow: snowy(),
      season: W.wx.season,
      rich: rich(),
      open: R[reg].st !== 'locked',
      town: R.town.st !== 'locked',
      out: L.light && !L.wet && !L.storm && !snowy(),
      fauna: rich() && R[reg].st !== 'locked',
    };
  }
  const wrap = (id: string, svg: string, flat?: boolean) =>
    `<g class="hm${flat ? ' hm-g' : ''}" data-scene="${id}">${svg}</g>`;
  function draw(R: Regions) {
    const ground: string[] = [],
      items: Item[] = [];
    SCENES.forEach((s) => {
      const out = S[s.kind](s.at, context(R, s.at));
      if (out.g) ground.push(wrap(s.id, out.g, true));
      out.it.forEach(([y, svg]) => {
        if (svg) items.push([rd(y), wrap(s.id, svg)]);
      });
    });
    return { ground: ground.join(''), items };
  }
  return { ground: (R: Regions) => draw(R).ground, items: (R: Regions) => draw(R).items };
}
