/*
 * The named landmarks of the map (prototype art/landmarks.js, ported verbatim), each drawn so that it says what it is
 * for: the bakery (bread and oven smoke while open), well, mill, beehives, scarecrow, boat, signpost, bell tower,
 * fountain, market stalls, carved gate, haystacks, stork nest, poplars, lamps, and the top-down bridge with its
 * planks. Positions are in core/domain/map/world-map.ts; map-scene.ts places and depth-sorts them.
 *
 *   createLandmarks({ W, kit }) → { bakery, well, mill, hives, crow, boat, sign, tower, fountain, stalls, gate,
 *                                    haystack, nest, poplar, lamp, bridgeMap }
 */
import { sceneLife, type SceneWorld } from './scene-world';
import type { FolkGear, SceneKit } from './scene-kit';
import type { Season } from '../../../core/domain/map/weather';
import type { Point } from '../../../core/domain/map/geometry';
import { K } from './palette';
import {
  WELL,
  BAKERY,
  MILL,
  HIVES,
  CROW,
  BOAT,
  SIGN,
  TOWER,
  FOUNTAIN,
  STALLS,
  GATE,
  NEST,
} from '../../../core/domain/map/world-map';
import { PLANKS } from '../../../core/domain/map/map-progress';

/**
 * @param {object} deps
 * @param {object} deps.W    world state
 * @param {object} deps.kit  art/scene-kit.js instance
 */
export function createLandmarks({ W, kit }: { W: SceneWorld; kit: SceneKit }) {
  const { snowy, snowOn, snowCap, bld, TOPS, folk, stork } = kit;

  /* ---- landmarks: each one says what it is for ---- */
  /** Bakery: bread on the counter and oven smoke while open (dawn and day); a closed shutter otherwise. */
  function bakery(open = true) {
    const [x, y] = BAKERY;
    const pretzel = `<g transform="translate(${x - 15} ${y - 4})"><path d="M0 -6v4" stroke="${K.woodS}" stroke-width="1"/><circle cx="0" cy="1.6" r="3.6" fill="none" stroke="${K.ochreS}" stroke-width="1.8"/><path d="M-2.4 .8 2.4 3.6M2.4 .8-2.4 3.6" stroke="${K.ochreS}" stroke-width="1.4"/></g>`;
    const awn =
      `<path d="M${x - 11} ${y - 3}h16l-1.4 4h-13.2Z" fill="${K.cream}"/>` +
      [0, 1, 2, 3]
        .map((i) => `<path d="M${x - 11 + i * 4} ${y - 3}h2l-.3 4h-2Z" fill="${K.coral}"/>`)
        .join('') +
      `<rect x="${x - 10}" y="${y + 6}" width="12" height="2.4" rx="1" fill="${K.woodS}"/>` +
      (open
        ? `<ellipse cx="${x - 7}" cy="${y + 5.8}" rx="2.2" ry="1.4" fill="${K.ochreS}"/><ellipse cx="${x - 2.6}" cy="${y + 5.8}" rx="2.2" ry="1.4" fill="${K.ochre}"/>`
        : `<rect class="l-shutter" x="${x - 10.4}" y="${y + 1.2}" width="12.8" height="5" rx=".8" fill="${K.wood}"/><path d="M${x - 6} ${y + 1.2}v5M${x - 1.8} ${y + 1.2}v5" stroke="${K.woodS}" stroke-width=".6"/>`);
    return (
      bld(x + 4, y + 10, {
        w: 30,
        h: 15,
        d: 14,
        r: 10,
        roof: [K.ochre, K.ochreS],
        chimney: true,
        smoke: open,
        win: 1,
        doorX: 7,
        boxes: true,
        extra: awn,
      }) + pretzel
    );
  }
  /** Sweep well (cumpănă / gémeskút): proposed shared Romanian–Hungarian plains motif. */
  function well() {
    const [x, y] = WELL;
    return (
      `<ellipse cx="${x + 2}" cy="${y + 4}" rx="11" ry="3.4" fill="${K.ink}" opacity=".12"/>` +
      `<rect x="${x - 7}" y="${y - 5}" width="14" height="8" fill="${K.stone}"/><rect x="${x + 2}" y="${y - 5}" width="5" height="8" fill="${K.stoneS}"/><ellipse cx="${x}" cy="${y - 5}" rx="7" ry="2.2" fill="${K.stoneS}"/><ellipse cx="${x}" cy="${y - 5}" rx="5" ry="1.4" fill="${snowy() ? '#BFD8E4' : '#5C8EA6'}"/>` +
      (snowy()
        ? `<path d="M${x - 7} ${y - 4.6}a7 2.2 0 0 1 14 0" stroke="#C3CCEC" stroke-width="1.6" fill="none"/><path d="M${x - 7} ${y - 5.3}a7 2.2 0 0 1 14 0" stroke="#FDFEFF" stroke-width="1.7" fill="none"/>`
        : '') +
      `<path d="M${x + 12} ${y + 3}V${y - 22}" stroke="${K.woodS}" stroke-width="2.4" stroke-linecap="round"/><path d="M${x + 11} ${y - 22}l1-4 1 4" fill="${K.woodS}"/>` +
      `<g class="w-sweep" style="transform-origin:${x + 12}px ${y - 22}px"><path d="M${x - 6} ${y - 27}L${x + 30} ${y - 19}" stroke="${K.wood}" stroke-width="1.8" stroke-linecap="round"/>${snowOn(x - 5, y - 28.2, x + 29, y - 20.6, 1.3)}` +
      `<rect x="${x + 27}" y="${y - 21}" width="5" height="4" rx="1" fill="${K.stoneS}"/>${snowCap(x + 29.5, y - 21.3, 2.8, 0.9)}<path d="M${x - 6} ${y - 27}V${y - 9}" stroke="${K.woodS}" stroke-width=".8"/><path d="M${x - 8} ${y - 10}h4l-.6 3h-2.8Z" fill="${K.woodS}"/></g>`
    );
  }
  function mill(open: boolean) {
    const [x, y] = MILL;
    const sails = [0, 90, 180, 270]
      .map(
        (a) =>
          `<g transform="rotate(${a} ${x} ${y - 22})"><path d="M${x} ${y - 22}V${y - 46}" stroke="${K.woodS}" stroke-width="1.6"/><path d="M${x + 0.8} ${y - 25}h5.4v-19h-5.4Z" fill="${K.cream}"/><path d="M${x + 3.6} ${y - 25}h2.6v-19h-2.6Z" fill="#E6DECD"/></g>`,
      )
      .join('');
    return (
      `<path d="M${x - 9} ${y + 2}h26l-6 4h-18Z" fill="${K.ink}" opacity=".1"/>` +
      `<path d="M${x - 9} ${y + 2}L${x - 6} ${y - 22}H${x + 6}L${x + 9} ${y + 2}Z" fill="${K.wall}"/><path d="M${x + 1.5} ${y + 2}L${x + 1} ${y - 22}H${x + 6}L${x + 9} ${y + 2}Z" fill="${K.wallS}"/>` +
      `<path d="M${x - 8} ${y - 21}Q${x} ${y - 34} ${x + 8} ${y - 21}Z" fill="${snowy() ? '#FBFBF8' : K.terra}"/><path d="M${x + 1} ${y - 30}Q${x + 6} ${y - 28} ${x + 8} ${y - 21}H${x + 1}Z" fill="${snowy() ? '#D9E2E6' : K.terraS}"/>` +
      `<path d="M${x - 2.4} ${y + 2}v-6a2.4 2.4 0 0 1 4.8 0v6Z" fill="${K.woodS}"/><rect class="w-win" x="${x - 2}" y="${y - 15}" width="4" height="4" rx="2"/>` +
      `<g class="w-blades${open ? '' : ' is-still'}" style="transform-origin:${x}px ${y - 22}px">${sails}<circle cx="${x}" cy="${y - 22}" r="2.4" fill="${K.ink}"/></g>`
    );
  }
  function hives(active = true) {
    const [x, y] = HIVES;
    const hive = (dx: number, dy: number) =>
      `<g><rect x="${x + dx - 5}" y="${y + dy - 1}" width="10" height="2" fill="${K.woodS}"/><rect x="${x + dx - 4.5}" y="${y + dy - 9}" width="9" height="8" rx="1.4" fill="${K.yel}"/>` +
      `<rect x="${x + dx + 1.5}" y="${y + dy - 9}" width="3" height="8" fill="${K.yelS}"/><path d="M${x + dx - 5.4} ${y + dy - 9}h10.8l-1.4-2.4h-8Z" fill="${K.coral}"/><rect x="${x + dx - 1.4}" y="${y + dy - 3.6}" width="2.8" height="1.4" rx=".7" fill="${K.ink}"/>${snowCap(x + dx, y + dy - 11.5, 5.4, 1.5)}</g>`;
    return (
      `<ellipse cx="${x + 10}" cy="${y + 10}" rx="17" ry="3.4" fill="${K.ink}" opacity=".1"/>` +
      hive(0, 2) +
      hive(15, 6) +
      hive(5, 14) +
      `<g class="w-bees"${active ? '' : ' display="none"'}>${[0, 1, 2].map((i) => `<circle cx="${x + 8}" cy="${y - 4}" r="1.1" fill="${K.ink}" style="--d:${-i * 0.7}s"/>`).join('')}</g>`
    );
  }
  function crow() {
    const [x, y] = CROW;
    return (
      `<ellipse cx="${x + 3}" cy="${y + 3}" rx="8" ry="2" fill="${K.ink}" opacity=".12"/><path d="M${x} ${y + 3}V${y - 22}" stroke="${K.woodS}" stroke-width="2"/>` +
      `<g class="w-scare" style="transform-origin:${x}px ${y + 2}px"><path d="M${x - 11} ${y - 15}h22" stroke="${K.wood}" stroke-width="1.8" stroke-linecap="round"/>` +
      `<path d="M${x - 6} ${y - 16}h12l1.6 11h-15.2Z" fill="${K.lilac}"/><path d="M${x + 1.6} ${y - 16}h4.4l1.6 11h-6Z" fill="#7D6EAD"/><path d="M${x - 3} ${y - 9}h3v3h-3Z" fill="${K.yel}"/>` +
      `<circle cx="${x}" cy="${y - 20}" r="4" fill="${K.ochre}"/><path d="M${x - 7} ${y - 21}h14l-1 1.4h-12Z" fill="${K.ochreS}"/><path d="M${x - 4} ${y - 21}q0-4.6 4-4.6t4 4.6Z" fill="${K.ochre}"/><path d="M${x - 4} ${y - 22.4}h8" stroke="${K.coral}" stroke-width="1.2"/>` +
      `<path d="M${x - 11} ${y - 15}l-2 2M${x + 11} ${y - 15}l2 2" stroke="${K.ochre}" stroke-width="1.4" stroke-linecap="round"/>` +
      snowOn(x - 10.4, y - 16.1, x + 10.4, y - 16.1, 1.2) +
      snowOn(x - 6.4, y - 21.4, x + 6.4, y - 21.4, 1.1) +
      snowCap(x, y - 25.2, 3.1, 1) +
      `</g>`
    );
  }
  /** Fisher's boat: the boat is always moored; the fisher sits in it only when the simulation sends them out. */
  function boat(open: boolean, gear: FolkGear = 'none') {
    const [x, y] = BOAT;
    const fisher = open
      ? folk(x - 2, y - 1, {
          skin: 1,
          top: TOPS[5],
          hat: 'brim',
          hatC: K.ochreS,
          act: 'fish',
          s: 0.9,
          gear: gear === 'umbrella' ? 'raincoat' : gear,
          hold: `<path d="M3.4 -6 13 -20" stroke="${K.woodS}" stroke-width=".7"/><path class="f-line" d="M13 -20 18 -4" stroke="#fff" stroke-width=".5" opacity=".85"/>`,
        })
      : '';
    return (
      `<g class="w-boat"><ellipse cx="${x + 1}" cy="${y + 2.2}" rx="16" ry="2.6" fill="${K.waterS}"/>${fisher}` +
      `<path d="M${x - 15} ${y - 3}h30l-4 5.4h-22Z" fill="${K.wood}"/><path d="M${x + 4} ${y - 3}h11l-4 5.4h-7Z" fill="${K.woodS}"/><path d="M${x - 15} ${y - 3}h30" stroke="${K.woodS}" stroke-width="1"/></g>` +
      (open
        ? `<circle class="w-ripple" cx="${x + 18}" cy="${y + 1}" r="3" fill="none" stroke="#fff" stroke-width=".8" style="--d:-.4s"/>`
        : '')
    );
  }
  function sign() {
    const [x, y] = SIGN;
    return (
      `<ellipse cx="${x + 2}" cy="${y + 4}" rx="9" ry="2" fill="${K.ink}" opacity=".12"/><rect x="${x - 1.2}" y="${y - 14}" width="2.4" height="18" fill="${K.woodS}"/>` +
      `<path d="M${x - 14} ${y - 18}h24l4 4.6-4 4.6h-24Z" fill="${K.wood}"/><path d="M${x - 14} ${y - 13.4}h28l-4 4.6h-24Z" fill="${K.woodS}"/>` +
      `<path d="M${x - 9} ${y - 14.8}l3-3 1.6 1.6-3 3Z" fill="${K.cream}"/><path d="M${x - 3} ${y - 15.4}h8" stroke="${K.cream}" stroke-width="1.4" stroke-linecap="round"/>` +
      `<g fill="${K.wood}"><rect x="${x + 8}" y="${y - 1}" width="14" height="2.4" rx="1"/><rect x="${x + 9}" y="${y + 1.4}" width="14" height="2.4" rx="1" fill="${K.woodS}"/></g>` +
      snowOn(x - 13.4, y - 18.7, x + 9.6, y - 18.7, 1.8) +
      snowOn(x + 8.8, y - 1.5, x + 21.4, y - 1.5, 1.3)
    );
  }
  /** Clock tower with a tall shingled spire and glazed-tile pattern (proposal: Transylvanian town motif). */
  function tower(open: boolean, at: Point = TOWER) {
    const [x, y] = at,
      c = open ? [K.teal, K.tealS] : [K.grey, K.greyS],
      wl = open ? [K.wall, K.wallS] : [K.grey, K.greyS];
    const tiles = open
      ? [0, 1, 2]
          .map(
            (i) =>
              `<path d="M${x - 4 + i * 3} ${y - 44 + i * 5}l1.6 2-1.6 2-1.6-2Z" fill="${K.yel}"/>`,
          )
          .join('')
      : '';
    return (
      `<path d="M${x - 9} ${y + 2}h18l9 5H${x - 2}Z" fill="${K.ink}" opacity=".1"/>` +
      `<rect x="${x - 9}" y="${y - 30}" width="18" height="32" fill="${wl[0]}"/><path d="M${x + 9} ${y + 2}l5-3V${y - 33}l-5 3Z" fill="${wl[1]}"/>` +
      `<path d="M${x - 11} ${y - 29}L${x} ${y - 64}L${x + 11} ${y - 29}Z" fill="${snowy() ? '#FBFBF8' : c[0]}"/><path d="M${x} ${y - 64}L${x + 11} ${y - 29}l5-3Z" fill="${snowy() ? '#D9E2E6' : c[1]}"/>${snowy() ? '' : tiles}` +
      `<g class="w-bell" style="transform-origin:${x}px ${y - 19}px"><circle cx="${x}" cy="${y - 19}" r="5" fill="${K.cream}"/><path d="M${x} ${y - 19}v-3.4M${x} ${y - 19}l2.4 1.4" stroke="${K.ink}" stroke-width="1" stroke-linecap="round"/></g>` +
      `<path d="M${x - 3} ${y + 2}v-6a3 3 0 0 1 6 0v6Z" fill="${K.woodS}"/><path d="M${x} ${y - 64}v-6" stroke="${K.ink}" stroke-width="1.2"/>` +
      (open ? `<path class="w-flag" d="M${x} ${y - 70}l8 2.6-8 2.6Z" fill="${K.yel}"/>` : '')
    );
  }
  function fountain(open: boolean) {
    const [x, y] = FOUNTAIN;
    return (
      `<ellipse cx="${x + 2}" cy="${y + 5}" rx="20" ry="6" fill="${K.ink}" opacity=".1"/><ellipse cx="${x}" cy="${y}" rx="19" ry="7" fill="${K.stone}"/>` +
      `<path d="M${x - 19} ${y}v3a19 7 0 0 0 38 0v-3a19 7 0 0 1-38 0Z" fill="${K.stoneS}"/><ellipse cx="${x}" cy="${y - 0.6}" rx="15.6" ry="5.4" fill="${open ? (snowy() ? '#BFD8E4' : K.water) : K.greyS}"/>` +
      (snowy()
        ? `<ellipse cx="${x}" cy="${y - 0.2}" rx="17.4" ry="6.3" fill="none" stroke="#FDFEFF" stroke-width="1.7"/>`
        : '') +
      (open
        ? `<path d="M${x - 15} ${y - 0.6}a15.6 5.4 0 0 1 31.2 0 15.6 4.2 0 0 0-31.2 0Z" fill="${K.waterL}"/>` +
          [0, 1]
            .map(
              (i) =>
                `<ellipse class="w-ripple" cx="${x}" cy="${y - 0.6}" rx="10" ry="3.4" fill="none" stroke="#fff" stroke-width=".9" style="--d:${-i * 1.4}s"/>`,
            )
            .join('')
        : '') +
      `<rect x="${x - 1.6}" y="${y - 12}" width="3.2" height="11" fill="${K.stone}"/><rect x="${x}" y="${y - 12}" width="1.6" height="11" fill="${K.stoneS}"/><ellipse cx="${x}" cy="${y - 12}" rx="5" ry="1.8" fill="${K.stoneS}"/>` +
      (open
        ? `<g class="w-jet"><path d="M${x} ${y - 13}q-5-7-9 1M${x} ${y - 13}q5-7 9 1" stroke="${K.waterL}" stroke-width="1.4" fill="none" stroke-linecap="round"/></g>`
        : '')
    );
  }
  /** Market stalls. Goods are out only while the seller trades; packed away under a cloth otherwise.
   *  The second stall changes with the season (flowers, summer melons, autumn pumpkins, winter apples). */
  function stalls(open: boolean, trading = true, busy = false, season: Season = 'summer') {
    const [x, y] = STALLS,
      show = open && trading;
    const stall = (
      dx: number,
      dy: number,
      c: string,
      cs: string,
      goods: (X: number, Y: number) => string,
    ) => {
      const X = x + dx,
        Y = y + dy;
      return (
        `<g><rect x="${X - 10}" y="${Y - 6}" width="20" height="6" fill="${K.wood}"/><rect x="${X + 4}" y="${Y - 6}" width="6" height="6" fill="${K.woodS}"/>` +
        (show
          ? goods(X, Y)
          : open
            ? `<path d="M${X - 10} ${Y - 6}h20v-1.6q-10-2.6-20 0Z" fill="${K.cream}"/><path d="M${X + 4} ${Y - 7.2}q3-.6 6 0v1.2h-6Z" fill="#E6DECD"/>`
            : '') +
        `<path d="M${X - 9} ${Y - 6}V${Y - 16}M${X + 9} ${Y - 6}V${Y - 16}" stroke="${K.woodS}" stroke-width="1.2"/>` +
        `<path d="M${X - 12} ${Y - 15}h24l-2-5h-20Z" fill="${open ? c : K.grey}"/>` +
        (open
          ? [0, 2, 4]
              .map(
                (i) => `<path d="M${X - 12 + i * 4.8} ${Y - 15}h4.8l-.4-5h-4Z" fill="${K.cream}"/>`,
              )
              .join('')
          : '') +
        `<path d="M${X - 12} ${Y - 15}h24v1.6h-24Z" fill="${open ? cs : K.greyS}"/>${snowOn(X - 9.6, Y - 20.4, X + 9.6, Y - 20.4, 2.2)}</g>`
      );
    };
    const veg = (X: number, Y: number) =>
      (
        [
          [-6, K.coral],
          [-2.6, K.coral],
          [1, '#6FA36A'],
          [4.4, K.yel],
        ] as const
      )
        .map(([dx, c]) => `<circle cx="${X + dx}" cy="${Y - 7}" r="1.8" fill="${c}"/>`)
        .join('');
    const flowers = (X: number, Y: number) =>
      (
        [
          [-5, K.lilac],
          [-1, K.coral],
          [3, K.yel],
          [6, '#fff'],
        ] as const
      )
        .map(
          ([dx, c]) =>
            `<path d="M${X + dx} ${Y - 6}v-3" stroke="${K.leafS}" stroke-width=".8"/><circle cx="${X + dx}" cy="${Y - 9.6}" r="1.6" fill="${c}"/>`,
        )
        .join('');
    const round =
      (list: readonly (readonly [number, number, string, string])[]) => (X: number, Y: number) =>
        list
          .map(
            ([dx, r, c, cs]) =>
              `<circle cx="${X + dx}" cy="${Y - 6 - r * 0.7}" r="${r}" fill="${c}"/><path d="M${X + dx} ${Y - 6 - r * 1.7}a${r} ${r} 0 0 1 0 ${r * 2}" fill="${cs}"/>`,
          )
          .join('');
    const second =
      (
        {
          summer: round([
            [-5, 2.4, '#6FA36A', '#4F8452'],
            [0, 2.4, '#6FA36A', '#4F8452'],
            [5, 2, K.coral, K.terraS],
          ]),
          autumn: round([
            [-5, 2.4, '#E8863A', '#C76B28'],
            [1, 2.8, '#E8863A', '#C76B28'],
            [6, 1.8, K.ochre, K.ochreS],
          ]),
          winter: round([
            [-5, 1.6, K.coral, K.terraS],
            [-1.6, 1.6, '#C9473A', '#A8382E'],
            [1.8, 1.6, K.coral, K.terraS],
            [5.4, 1.6, K.ochreS, K.woodS],
          ]),
        } as Partial<Record<Season, (X: number, Y: number) => string>>
      )[season] || flowers;
    const crate =
      busy && show
        ? `<rect x="${x + 22}" y="${y + 6}" width="9" height="5" rx=".8" fill="${K.wood}"/><rect x="${x + 22}" y="${y + 6}" width="9" height="1.4" fill="${K.woodS}"/>` +
          `<circle cx="${x + 24.4}" cy="${y + 5.4}" r="1.4" fill="${K.yel}"/><circle cx="${x + 27.6}" cy="${y + 5.2}" r="1.4" fill="${K.coral}"/>`
        : '';
    return (
      `<ellipse cx="${x + 4}" cy="${y + 8}" rx="24" ry="4" fill="${K.ink}" opacity=".1"/>` +
      stall(-12, 0, K.coral, K.terraS, veg) +
      stall(12, 8, K.teal, K.tealS, second) +
      crate
    );
  }
  /** Carved wooden gate: proposed shared motif (Maramureș gates / Székely gates), shown as a welcome arch. */
  function gate() {
    const [x, y] = GATE,
      rope = (i: number): string =>
        `<circle cx="${x - 17}" cy="${y - 4 - i * 4}" r="1" fill="${K.woodS}"/><circle cx="${x + 17}" cy="${y - 4 - i * 4}" r="1" fill="${K.wood}"/>`;
    return (
      `<path d="M${x - 20} ${y + 1}h44l5 3h-44Z" fill="${K.ink}" opacity=".1"/>` +
      `<rect x="${x - 20}" y="${y - 26}" width="6" height="27" fill="${K.wood}"/><rect x="${x - 16}" y="${y - 26}" width="2" height="27" fill="${K.woodS}"/>` +
      `<rect x="${x + 14}" y="${y - 26}" width="6" height="27" fill="${K.wood}"/><rect x="${x + 18}" y="${y - 26}" width="2" height="27" fill="${K.woodS}"/>` +
      [0, 1, 2, 3].map(rope).join('') +
      `<rect x="${x - 20}" y="${y - 29}" width="40" height="4" fill="${K.woodS}"/><circle cx="${x}" cy="${y - 27}" r="3" fill="${K.yel}"/><circle cx="${x}" cy="${y - 27}" r="1.2" fill="${K.yelS}"/>` +
      `<path d="M${x - 24} ${y - 28}L${x} ${y - 38}L${x + 24} ${y - 28}Z" fill="${snowy() ? '#FBFBF8' : K.woodS}"/><path d="M${x} ${y - 38}L${x + 24} ${y - 28}h-8Z" fill="${snowy() ? '#D9E2E6' : '#6E4F28'}"/>`
    );
  }
  const haystack = ([x, y]: Point) =>
    `<ellipse cx="${x + 3}" cy="${y + 1}" rx="10" ry="2.4" fill="${K.ink}" opacity=".12"/>` +
    `<path d="M${x - 9} ${y}Q${x - 8} ${y - 18} ${x} ${y - 21}Q${x + 8} ${y - 18} ${x + 9} ${y}Z" fill="${snowy() ? '#FBFBF8' : K.ochre}"/><path d="M${x} ${y - 21}Q${x + 8} ${y - 18} ${x + 9} ${y}H${x + 2}Q${x + 3} ${y - 12} ${x} ${y - 21}Z" fill="${snowy() ? '#D9E2E6' : K.ochreS}"/>` +
    `<path d="M${x} ${y - 21}v-5" stroke="${K.woodS}" stroke-width="1.2"/>`;
  function nest(st: number) {
    const [x, y] = NEST;
    return (
      `<path d="M${x} ${y + 2}V${y - 26}" stroke="${K.woodS}" stroke-width="2.2"/><ellipse cx="${x + 2}" cy="${y + 3}" rx="5" ry="1.4" fill="${K.ink}" opacity=".12"/>` +
      `<path d="M${x - 8} ${y - 26}h16l-2 4h-12Z" fill="${K.wood}"/><path d="M${x - 7} ${y - 25}l3 2M${x - 2} ${y - 26}l3 3M${x + 3} ${y - 26}l3 2" stroke="${K.woodS}" stroke-width=".8"/>` +
      (st >= 1 && sceneLife(W).amb.storkNest
        ? ''
        : snowOn(x - 7.4, y - 26.5, x + 7.4, y - 26.5, 1.8)) +
      (st >= 1 && sceneLife(W).amb.storkNest
        ? `<g class="w-react-t" id="r-stork">${stork(x - 1, y - 25, 'a-clatter')}</g>`
        : '')
    );
  }
  const poplar = ([x, y]: Point, i: number) =>
    `<g class="w-sway" style="--d:${-i * 0.7}s"><ellipse cx="${x + 3}" cy="${y + 1}" rx="6" ry="1.6" fill="${K.ink}" opacity=".12"/><rect x="${x - 0.8}" y="${y - 5}" width="1.6" height="5" fill="${K.woodS}"/>` +
    `<ellipse class="tA" cx="${x}" cy="${y - 17}" rx="5" ry="14"/><path class="tB" d="M${x - 5} ${y - 17}a5 14 0 0 1 5-14 4 13 0 0 0-1.6 25Q${x - 5} ${y - 9} ${x - 5} ${y - 17}Z"/>` +
    (snowy()
      ? `<path d="M${x - 3.4} ${y - 8}q-2.4-9 .6-19.6M${x + 0.6} ${y - 30}q2.6 1.4 3.4 5" stroke="#FDFEFF" stroke-width="1.9" fill="none" stroke-linecap="round" opacity=".92"/><path d="M${x - 5} ${y + 0.6}q5-3 10 0Z" fill="#FDFEFF"/>`
      : '') +
    `</g>`;
  const lamp = ([x, y]: Point) =>
    `<g><path d="M${x} ${y}v-12" stroke="${K.ink}" stroke-width="1.4"/><path d="M${x - 2.4} ${y - 12}h4.8l-1 -3h-2.8Z" fill="${K.ink}"/><rect class="w-lamp" x="${x - 1.6}" y="${y - 11.6}" width="3.2" height="2.6" rx=".6"/>${snowCap(x, y - 15.3, 1.9, 0.8)}</g>`;

  /** Top-down bridge across the river: 12 two-tone planks from the south bank. */
  function bridgeMap(b: { built: number }) {
    const fresh = W.fresh.planks;
    let s =
      `<rect x="181" y="442" width="38" height="128" rx="4" fill="${K.ink}" opacity=".1" transform="translate(4 4)"/>` +
      `<path d="M181 446V566M219 446V566" stroke="${K.woodS}" stroke-width="2" stroke-dasharray="2 6" opacity=".55"/>`;
    for (let i = 0; i < PLANKS; i++) {
      const y = 558 - i * 10.2,
        on = i < b.built,
        key = i === PLANKS - 1;
      s += on
        ? `<g class="w-plank${fresh.includes(i) ? ' is-new' : ''}" style="--d:${fresh.indexOf(i) * 0.14}s"><rect x="182" y="${y}" width="36" height="8.6" rx="1.6" fill="${key ? K.yelS : K.woodS}"/><rect x="182" y="${y}" width="36" height="6.4" rx="1.6" fill="${key ? K.yel : i % 2 ? '#CCA26A' : K.wood}"/></g>`
        : `<rect x="182.5" y="${y + 0.5}" width="35" height="7.6" rx="2" fill="none" stroke="#E7DDBE" stroke-width="1.2" stroke-dasharray="3 2"/>`;
    }
    const top = 558 - (b.built - 1) * 10.2;
    if (b.built > 0)
      s +=
        `<path d="M184 566V${top}M216 566V${top}" stroke="${K.teal}" stroke-width="2.6" stroke-linecap="round"/>` +
        [0, 3, 6, 9, 11]
          .filter((i) => i < b.built)
          .map(
            (i) =>
              `<circle cx="184" cy="${562 - i * 10.2}" r="2.2" fill="${K.tealS}"/><circle cx="216" cy="${562 - i * 10.2}" r="2.2" fill="${K.tealS}"/>`,
          )
          .join('');
    if (b.built < PLANKS) {
      const y = 558 - b.built * 10.2;
      s += `<g><rect x="224" y="${y - 2}" width="12" height="12" rx="2" fill="${K.yelS}"/><g class="w-jib" style="transform-origin:230px ${y + 4}px"><rect x="196" y="${y + 2}" width="40" height="4" rx="2" fill="${K.yel}"/><rect x="201" y="${y + 0.5}" width="14" height="7" rx="1.5" fill="${K.wood}" opacity=".9"/></g><circle cx="230" cy="${y + 4}" r="2.4" fill="${K.ink}"/></g>`;
    }
    return s;
  }

  return {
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
  };
}
