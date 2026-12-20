/*
 * The richer world's art library (prototype Living Picture-Book Plus, engines/plus-art.js, ported verbatim): original, flat
 * two-tone picture-book illustrations of vegetation, animals, building identity, terrain depth and small events. It
 * draws with the scene kit (snow, buildings, sheep), so everything shares one light direction (top-left), one shadow
 * style and the region palettes.
 *
 * Every function is pure string-building: no DOM, no timers. Animation is CSS only (transform/opacity), bounded,
 * paused off-screen and removed in calm / reduced motion (plus.css).
 */
import type { SceneKit } from './scene-kit';
import { rd } from '../art/draw-kit';
import { nth, scatter } from '../../../core/domain/map/geometry';
import { K, type Pair } from './palette';
import type { Ambient } from '../../../core/domain/map/life';

/** How the yard cat is drawn: asleep, sitting up, or on the prowl. */
export type CatPose = 'sleep' | 'sit' | 'prowl';

export type PlusKit = Pick<SceneKit, 'snowy' | 'bld' | 'sheep'>;
export type PlusArt = ReturnType<typeof createPlusArt>;

export function createPlusArt(k: PlusKit) {
  /* ------------------------------------------------------------------ small helpers */
  const sh = (x: number, y: number, rx: number, ry = rx * 0.28, o = 0.12) =>
    `<ellipse cx="${rd(x)}" cy="${rd(y)}" rx="${rd(rx)}" ry="${rd(ry)}" fill="${K.ink}" opacity="${o}"/>`;
  const SNOW = '#FBFBF8',
    SNOWS = '#D9E2E6';
  const F = {
    soil: '#C9A97A',
    soilS: '#B08A58',
    straw: '#E3C98A',
    stone: '#D4CCBA',
    stoneS: '#B6AC96',
    moss: '#8FB26A',
    grass: '#9DBB6A',
    grassS: '#7FA35A',
    leafD: '#3E6B4E',
    leafM: '#4F8A5E',
    pine: '#2F6150',
    pineL: '#3F7A5E',
    pink: '#F2B8C6',
    pinkS: '#E08EA5',
    red: '#C9573A',
    sun: '#F4C430',
    sunS: '#D99A1E',
    pumpkin: '#E08A2E',
    pumpkinS: '#BF6A1C',
    cow: '#FBF8F3',
    cowS: '#E3DCCD',
    cowP: '#3B3F46',
    fur: '#C98A4B',
    furS: '#A86C33',
    grey: '#8C93A0',
    greyS: '#6F7683',
  };
  const FLOWERS = [
    ['#E2725B', '#BC5F46'],
    ['#FFC83D', '#E2A72A'],
    ['#FBF8F3', '#E4DDD0'],
    ['#9C8CC9', '#7D6EAD'],
    ['#F2B8C6', '#E08EA5'],
  ] as const;

  /* ------------------------------------------------------------------ vegetation */
  /** Evergreen: three stacked two-tone tiers; snow caps when there is snow. */
  function conifer(x: number, y: number, s = 1, i = 0) {
    const sn = k.snowy();
    // Opus: deep pine in two tones; under snow every tier carries a scalloped snow load that is lit on the left and
    // frost-lavender on the right, with a little snow pile at the foot and a blue shadow on the snow.
    const pine = sn ? '#1F5546' : F.pine,
      pineL = sn ? '#2E7058' : F.pineL;
    const t = (cy: number, w: number, h: number) => {
      let g = `<path d="M${rd(x - w)} ${rd(cy)}L${rd(x)} ${rd(cy - h)}L${rd(x + w)} ${rd(cy)}Z" fill="${pine}"/><path d="M${rd(x - w)} ${rd(cy)}L${rd(x)} ${rd(cy - h)}L${rd(x - w * 0.1)} ${rd(cy)}Z" fill="${pineL}"/>`;
      if (sn) {
        const yb = cy - h * 0.3,
          xl = x - w * 0.74,
          xr = x + w * 0.74,
          n = 3,
          st = (xr - xl) / n;
        let edge = '';
        for (let j = n - 1; j >= 0; j--)
          edge += `Q${rd(xl + st * (j + 0.5))} ${rd(yb + h * 0.2)} ${rd(xl + st * j)} ${rd(yb)}`;
        g +=
          `<path d="M${rd(x)} ${rd(cy - h - 0.6)}L${rd(xr)} ${rd(yb)}${edge}Z" fill="#FDFEFF"/>` +
          `<path d="M${rd(x + 0.3)} ${rd(cy - h)}L${rd(xr)} ${rd(yb)}Q${rd(xr - st * 0.5)} ${rd(yb + h * 0.2)} ${rd(xr - st)} ${rd(yb)}Q${rd(x + w * 0.1)} ${rd(cy - h * 0.52)} ${rd(x + 0.3)} ${rd(cy - h)}Z" fill="#CFD7F2"/>`;
      }
      return g;
    };
    const foot = sn
      ? `<ellipse cx="${rd(x + 3.5 * s)}" cy="${rd(y + 0.8)}" rx="${rd(8.5 * s)}" ry="${rd(2.2 * s)}" fill="#AEB8E6" opacity=".55"/><path d="M${rd(x - 6 * s)} ${rd(y + 0.6)}q${rd(6 * s)}-${rd(3.2 * s)} ${rd(12 * s)} 0Z" fill="#FDFEFF"/>`
      : sh(x + 2.5, y + 0.4, 6 * s);
    return (
      `<g class="p-conifer">${foot}<rect x="${rd(x - 1)}" y="${rd(y - 4)}" width="2" height="4" fill="${K.woodS}"/>` +
      `<g class="w-sway" style="--d:${-Number(((i * 0.53) % 4).toFixed(2))}s">${t(y - 3, 7 * s, 9 * s)}${t(y - 8 * s, 5.6 * s, 8 * s)}${t(y - 13 * s, 4 * s, 7 * s)}</g></g>`
    );
  }
  /** Bare deciduous tree for winter without leaves (snow on the branches when snowing). */
  function bareTree(x: number, y: number, r: number) {
    const top = y - r * 2.2,
      br = (x0: number, y0: number, x1: number, y1: number, w: number) =>
        `<path d="M${rd(x0)} ${rd(y0)}L${rd(x1)} ${rd(y1)}" stroke="${K.woodS}" stroke-width="${w}" stroke-linecap="round"/>`;
    // Opus: snow lies along the upper side of every branch, with a small drift at the foot.
    const lay = (x0: number, y0: number, x1: number, y1: number, w: number) =>
      `<path d="M${rd(x0)} ${rd(y0 - w * 0.55)}L${rd(x1)} ${rd(y1 - w * 0.55)}" stroke="#FDFEFF" stroke-width="${rd(w * 0.9)}" stroke-linecap="round"/>`;
    const snow = k.snowy()
      ? lay(x, y - r * 0.8, x - r * 0.7, top + r * 0.5, 1.6) +
        lay(x, y - r * 1.1, x + r * 0.75, top + r * 0.3, 1.6) +
        lay(x, top + r * 0.4, x - r * 0.3, top - r * 0.2, 1.2) +
        lay(x + r * 0.3, top + r * 0.5, x + r * 0.55, top - r * 0.15, 1.2) +
        lay(x - r * 0.45, top + r * 0.7, x - r * 0.95, top + r * 0.15, 1.1) +
        `<path d="M${rd(x - r * 0.7)} ${rd(y + 0.6)}q${rd(r * 0.7)}-${rd(r * 0.35)} ${rd(r * 1.4)} 0Z" fill="#FDFEFF"/>`
      : '';
    return (
      sh(x + 3, y + 0.5, r * 0.85) +
      br(x, y, x, top, 2.2) +
      br(x, y - r * 0.8, x - r * 0.7, top + r * 0.5, 1.3) +
      br(x, y - r * 1.1, x + r * 0.75, top + r * 0.3, 1.3) +
      br(x, top + r * 0.4, x - r * 0.3, top - r * 0.2, 0.9) +
      br(x + r * 0.3, top + r * 0.5, x + r * 0.55, top - r * 0.15, 0.9) +
      br(x - r * 0.45, top + r * 0.7, x - r * 0.95, top + r * 0.15, 0.8) +
      snow
    );
  }
  /** Blossom dots on a spring canopy (centre cx, cy, radius r). */
  const blossom = (cx: number, cy: number, r: number, i: number) =>
    (
      [
        [-0.45, -0.2],
        [0.3, -0.45],
        [0.1, 0.25],
        [-0.15, -0.55],
        [0.5, 0.05],
        [-0.5, 0.3],
      ] as const
    )
      .map(
        ([dx, dy], n) =>
          `<circle cx="${rd(cx + dx * r)}" cy="${rd(cy + dy * r)}" r="${(n + i) % 2 ? 1.1 : 0.9}" fill="${(n + i) % 3 ? '#FFFFFF' : F.pink}"/>`,
      )
      .join('');
  /** A small colourful flower: stem + petals + centre. */
  const bloom = (x: number, y: number, c: Pair, s = 1) =>
    `<path d="M${rd(x)} ${rd(y + 3 * s)}v-${rd(3 * s)}" stroke="${K.leafS}" stroke-width=".8"/>` +
    `<circle cx="${rd(x - 1.4 * s)}" cy="${rd(y - 0.6 * s)}" r="${rd(1.3 * s)}" fill="${c[0]}"/><circle cx="${rd(x + 1.4 * s)}" cy="${rd(y - 0.6 * s)}" r="${rd(1.3 * s)}" fill="${c[0]}"/>` +
    `<circle cx="${rd(x)}" cy="${rd(y - 1.9 * s)}" r="${rd(1.3 * s)}" fill="${c[0]}"/><circle cx="${rd(x)}" cy="${rd(y - 0.5 * s)}" r="${rd(1.1 * s)}" fill="${c[1]}"/><circle cx="${rd(x)}" cy="${rd(y - 0.9 * s)}" r=".6" fill="${K.yel}"/>`;
  const tulip = (x: number, y: number, c: Pair) =>
    `<path d="M${x} ${y}v-4" stroke="${K.leafS}" stroke-width=".8"/><path d="M${x - 0.8} ${y - 1}q-1.4-1.6-.8-3" stroke="${K.leaf}" stroke-width=".8" fill="none"/>` +
    `<path d="M${rd(x - 1.5)} ${rd(y - 6.6)}l.8 1.2.7-1.4.7 1.4.8-1.2v2q-1.5 1.4-3 0Z" fill="${c[0]}"/><path d="M${x} ${rd(y - 5.4)}l.7-1.4.8-1.2v2q-.7.8-1.5.6Z" fill="${c[1]}"/>`;
  const daisy = (x: number, y: number) =>
    `<path d="M${x} ${y}v-2.4" stroke="${K.leafS}" stroke-width=".6"/>` +
    [0, 72, 144, 216, 288]
      .map(
        (a) =>
          `<ellipse cx="${rd(x + Math.cos((a * Math.PI) / 180) * 1.2)}" cy="${rd(y - 3 + Math.sin((a * Math.PI) / 180) * 1.2)}" rx=".75" ry=".75" fill="#fff"/>`,
      )
      .join('') +
    `<circle cx="${x}" cy="${y - 3}" r=".65" fill="${K.yel}"/>`;
  /** Wildflower meadow patch: a soft green pad scattered with season-appropriate flowers. */
  function meadow(x: number, y: number, w: number, h: number, seed: number, A: Ambient) {
    const pts = scatter(seed, Math.round((w * h) / 70), w, h, () => true, 5);
    let s = `<ellipse cx="${rd(x + w / 2)}" cy="${rd(y + h / 2)}" rx="${rd(w / 2 + 4)}" ry="${rd(h / 2 + 2)}" fill="${F.grassS}" opacity=".35"/>`;
    if (A.bareTrees || k.snowy()) return s;
    pts.forEach((p, i) => {
      const px = rd(x + p.x),
        py = rd(y + p.y);
      if (A.tulips && i % 3 === 0) s += tulip(px, py + 3, FLOWERS[i % 2 ? 4 : 0]);
      else if (A.tulips && i % 3 === 1) s += daisy(px, py + 2);
      else if (A.pumpkins)
        s +=
          i % 4 === 0
            ? `<circle cx="${px}" cy="${py}" r="1.2" fill="${F.red}"/>`
            : `<path d="M${px - 1.5} ${py + 1}q1.5-3 3 0" stroke="${F.sunS}" stroke-width=".7" fill="none"/>`;
      else s += bloom(px, py, nth(FLOWERS, i % FLOWERS.length), 0.75);
    });
    return s;
  }
  /** Sunflowers (summer only). */
  const sunflower = (x: number, y: number, i: number) =>
    `<g class="p-sunfl" style="--d:${-Number((i * 0.4).toFixed(1))}s"><path d="M${x} ${y}v-11" stroke="${K.leafS}" stroke-width="1.1"/><path d="M${x} ${y - 5}q-3-1-3.6-3.4 2.6.2 3.6 2.4ZM${x} ${y - 7}q3-1 3.6-3.4-2.6.2-3.6 2.4Z" fill="${K.leaf}"/>` +
    `<g class="p-sunhead"><circle cx="${x}" cy="${y - 13}" r="3.6" fill="${F.sun}"/><circle cx="${x + 0.5}" cy="${y - 12.6}" r="3.6" fill="${F.sunS}" opacity=".5"/><circle cx="${x}" cy="${y - 13}" r="1.7" fill="#7A4E26"/></g></g>`;
  const pumpkin = (x: number, y: number, s = 1) =>
    `${sh(x + 1, y + 0.4, 4 * s)}<ellipse cx="${x}" cy="${rd(y - 2.2 * s)}" rx="${rd(3.8 * s)}" ry="${rd(2.6 * s)}" fill="${F.pumpkin}"/><ellipse cx="${rd(x + 1.4 * s)}" cy="${rd(y - 2.2 * s)}" rx="${rd(1.8 * s)}" ry="${rd(2.4 * s)}" fill="${F.pumpkinS}"/>` +
    `<path d="M${x} ${rd(y - 4.6 * s)}l.6-1.4" stroke="${K.leafS}" stroke-width=".9" stroke-linecap="round"/>`;
  const appleBasket = (x: number, y: number) =>
    `${sh(x + 1, y + 0.4, 5)}<path d="M${x - 4.5} ${y - 4}h9l-1.2 4h-6.6Z" fill="${K.wood}"/><path d="M${x - 4.5} ${y - 4}h9v1h-9Z" fill="${K.woodS}"/>` +
    (
      [
        [-2.6, -4.6],
        [0, -5.2],
        [2.6, -4.6],
        [-1.2, -6],
        [1.4, -6.2],
      ] as const
    )
      .map(
        ([dx, dy], i) =>
          `<circle cx="${x + dx}" cy="${y + dy}" r="1.3" fill="${i % 3 ? K.coral : '#8DB56A'}"/>`,
      )
      .join('');
  /** Riverbank cattails and reeds. */
  const cattail = (x: number, y: number, i: number) =>
    `<g class="p-reed" style="--d:${-Number(((i * 0.7) % 3).toFixed(1))}s"><path d="M${x} ${y}q-1-5 -.4-10M${x + 2} ${y}q1-4 2.4-8M${x - 2} ${y}q-1.6-3-3-6" stroke="${K.leafS}" stroke-width=".9" fill="none" stroke-linecap="round"/>` +
    `<rect x="${x - 1.1}" y="${y - 14}" width="2" height="4.6" rx="1" fill="#7A5232"/><rect x="${x + 1.8}" y="${y - 11.4}" width="1.8" height="3.8" rx=".9" fill="#7A5232"/></g>`;
  const lily = (x: number, y: number, flower?: boolean) =>
    `<path d="M${x - 4} ${y}a4 1.8 0 1 0 8 0l-4 .2Z" fill="#6FA36A"/><path d="M${x} ${y + 0.2}l4-.2a4 1.8 0 0 1-3 1.7Z" fill="#4F8452"/>` +
    (flower
      ? `<path d="M${x - 1.2} ${y - 0.4}l1.2-2.2 1.2 2.2Z" fill="${F.pink}"/><path d="M${x - 0.2} ${y - 0.4}l1.4-1.4.8 1.4Z" fill="#fff"/>`
      : '');
  const stones = (x: number, y: number) =>
    `<ellipse cx="${x}" cy="${y}" rx="3.4" ry="2" fill="${F.stoneS}"/><ellipse cx="${x - 0.6}" cy="${y - 0.6}" rx="2.8" ry="1.5" fill="${F.stone}"/><ellipse cx="${x + 3.6}" cy="${y + 0.6}" rx="2" ry="1.2" fill="${F.stoneS}"/>` +
    `<path d="M${x - 2.6} ${y - 1.2}q1.4-1 3 -.4" stroke="${F.moss}" stroke-width="1" fill="none" stroke-linecap="round"/>`;
  /** Edge foliage (foreground framing): a cluster of seasonal bush circles hugging the map edge. */
  function edgeBush(x: number, y: number, side: string, s = 1) {
    const d = side === 'l' ? 1 : -1,
      c = [
        [0, 0, 13],
        [d * 10, 6, 10],
        [d * -2, 12, 11],
        [d * 14, -6, 8],
      ] as const;
    return (
      `<g class="p-edge">` +
      c
        .map(
          ([dx, dy, r]) =>
            `<circle class="tA" cx="${rd(x + dx * s)}" cy="${rd(y + dy * s)}" r="${rd(r * s)}"/>`,
        )
        .join('') +
      c
        .map(
          ([dx, dy, r]) =>
            `<circle class="tB" cx="${rd(x + dx * s - r * s * 0.2)}" cy="${rd(y + dy * s - r * s * 0.25)}" r="${rd(r * s * 0.66)}"/>`,
        )
        .join('') +
      (k.snowy()
        ? c
            .map(
              ([dx, dy, r]) =>
                `<path d="M${rd(x + dx * s - r * s * 0.6)} ${rd(y + dy * s - r * s * 0.6)}q${rd(r * s * 0.6)}-${rd(r * s * 0.5)} ${rd(r * s * 1.1)} 0" stroke="${SNOW}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
            )
            .join('')
        : '') +
      `</g>`
    );
  }

  /* ------------------------------------------------------------------ built details */
  const post = (x: number, y: number, h = 6) =>
    `<rect x="${rd(x - 0.7)}" y="${rd(y - h)}" width="1.4" height="${h}" rx=".5" fill="${K.woodS}"/>`;
  /** Wattle (woven) garden fence along a straight line. */
  function wattle(x0: number, y0: number, x1: number, y1: number) {
    const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 7));
    let s = `<path d="M${x0} ${y0 - 2}L${x1} ${y1 - 2}M${x0} ${y0 - 4}L${x1} ${y1 - 4}" stroke="${K.wood}" stroke-width="1.4" stroke-linecap="round"/>`;
    for (let i = 0; i <= n; i++) s += post(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, 6);
    return s;
  }
  /** Post-and-rail pasture fence. */
  function rails(x0: number, y0: number, x1: number, y1: number) {
    const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 11));
    let s = `<path d="M${x0} ${y0 - 2.4}L${x1} ${y1 - 2.4}M${x0} ${y0 - 5}L${x1} ${y1 - 5}" stroke="${K.wood}" stroke-width="1.1"/>`;
    for (let i = 0; i <= n; i++) s += post(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, 7);
    return s;
  }
  /** Dry-stone wall segment. */
  function stoneWall(x0: number, y: number, x1: number) {
    let s = '';
    for (let x = x0, i = 0; x < x1; x += 5.2, i++)
      s +=
        `<rect x="${rd(x)}" y="${rd(y - 4.2 - (i % 2) * 0.4)}" width="5" height="${i % 2 ? 4.6 : 4.2}" rx="1.6" fill="${i % 3 ? F.stone : F.stoneS}"/>` +
        (i % 5 === 2
          ? `<path d="M${rd(x + 0.8)} ${rd(y - 4.2)}h2.6" stroke="${F.moss}" stroke-width="1" stroke-linecap="round"/>`
          : '');
    return sh((x0 + x1) / 2 + 2, y + 0.4, (x1 - x0) / 2, 1.4, 0.1) + s;
  }
  /** Vegetable garden: soil rows whose contents follow the season (and snow). */
  function vegGarden(
    x: number,
    y: number,
    w: number,
    h: number,
    state: Ambient['veg'],
    _A: Ambient,
  ) {
    let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${F.soilS}"/><rect x="${x}" y="${y - 1}" width="${w}" height="${h}" rx="3" fill="${state === 'snow' ? SNOW : F.soil}"/>`;
    const rows = Math.floor(h / 6);
    for (let r = 0; r < rows; r++) {
      const ry = y + 3.4 + r * 6;
      if (state === 'snow') {
        s += `<path d="M${x + 3} ${ry}h${w - 6}" stroke="${SNOWS}" stroke-width="1.6" stroke-linecap="round"/>`;
        continue;
      }
      s += `<path d="M${x + 3} ${ry + 1}h${w - 6}" stroke="${F.soilS}" stroke-width="1.6" stroke-linecap="round"/>`;
      for (let cx = x + 6; cx < x + w - 3; cx += 6.4) {
        const i = r * 13 + Math.round(cx);
        if (state === 'seedlings')
          s += `<path d="M${rd(cx)} ${ry}v-1.8m0 0q-1.4-1-2-.2m2 .2q1.4-1.2 2-.4" stroke="${K.leaf}" stroke-width=".8" fill="none" stroke-linecap="round"/>`;
        else if (state === 'full')
          s +=
            r % 2
              ? `<circle cx="${rd(cx)}" cy="${ry - 1}" r="2.2" fill="#8DB56A"/><circle cx="${rd(cx - 0.5)}" cy="${ry - 1.4}" r="1.3" fill="#B5D37E"/>`
              : `<path d="M${rd(cx)} ${ry}l-1.4-3.4M${rd(cx)} ${ry}l.2-3.8M${rd(cx)} ${ry}l1.6-3.2" stroke="${K.leaf}" stroke-width=".9" stroke-linecap="round"/><circle cx="${rd(cx + 0.3)}" cy="${ry - 3}" r=".7" fill="${i % 3 ? K.coral : K.yel}"/>`;
        else if (state === 'harvest')
          s +=
            r % 2
              ? pumpkin(rd(cx), ry + 0.4, 0.55)
              : `<path d="M${rd(cx - 1)} ${ry}q1-2 2 0" stroke="${F.straw}" stroke-width="1" fill="none"/>`;
        else
          s += `<path d="M${rd(cx - 1.6)} ${ry}h3.2" stroke="${F.straw}" stroke-width="1.2" stroke-linecap="round"/>`;
      }
    }
    return s;
  }
  /** Firewood stack (bigger in winter). */
  const woodpile = (x: number, y: number, big: boolean) =>
    sh(x + 1, y + 0.4, big ? 9 : 6) +
    `<g>` +
    Array.from({ length: big ? 9 : 5 }, (_, i) => {
      const row = big ? (i < 4 ? 0 : i < 7 ? 1 : 2) : i < 3 ? 0 : 1,
        col = big ? nth([0, 1, 2, 3, 0, 1, 2, 0, 1], i) : nth([0, 1, 2, 0, 1], i);
      const cx = x - (big ? 6 : 4) + col * 3.8 + row * 1.9,
        cy = y - 1.8 - row * 3.2;
      return `<circle cx="${rd(cx)}" cy="${rd(cy)}" r="1.8" fill="${K.wood}"/><circle cx="${rd(cx)}" cy="${rd(cy)}" r=".8" fill="${F.straw}"/>`;
    }).join('') +
    `</g>`;
  const benchArt = (x: number, y: number, _flip?: boolean) =>
    `${sh(x + 1, y + 1.2, 9, 1.4)}<rect x="${x - 9}" y="${y - 3}" width="18" height="2.2" rx="1" fill="${K.wood}"/><rect x="${x - 9}" y="${y - 7.4}" width="18" height="1.6" rx=".8" fill="${K.woodS}"/>` +
    `<path d="M${x - 7} ${y - 0.8}v2.4M${x + 7} ${y - 0.8}v2.4M${x - 8} ${y - 6}v3M${x + 8} ${y - 6}v3" stroke="${K.ink}" stroke-width="1" opacity=".7"/>`;
  const planter = (x: number, y: number, A: Ambient) =>
    `${sh(x + 1, y + 0.4, 6)}<rect x="${x - 6}" y="${y - 4}" width="12" height="4" rx="1" fill="${K.terra}"/><rect x="${x - 6}" y="${y - 4}" width="12" height="1.2" fill="${K.terraS}"/>` +
    (A.bareTrees || k.snowy()
      ? `<path d="M${x - 4} ${y - 4.2}q4-2 8 0" stroke="${k.snowy() ? SNOW : K.leafS}" stroke-width="1.6" fill="none"/>`
      : [-3.6, 0, 3.6]
          .map((dx, i) =>
            bloom(
              x + dx,
              y - 5.4,
              A.pumpkins ? [F.pumpkin, F.pumpkinS] : nth(FLOWERS, (i * 2) % 5),
              0.8,
            ),
          )
          .join(''));
  /** Laundry line: two posts and clothes that sway (flap in wind). */
  function laundry(x0: number, x1: number, y: number) {
    const items = [
      [K.coral, 6, 5],
      ['#FBF8F3', 7, 7],
      [K.teal, 5, 6],
      [K.yel, 6, 4.4],
      ['#5B87B5', 5, 6.4],
    ] as const;
    let s =
      post(x0, y, 14) +
      post(x1, y, 14) +
      `<path d="M${x0} ${y - 13}Q${(x0 + x1) / 2} ${y - 10.6} ${x1} ${y - 13}" stroke="${K.ink}" stroke-width=".4" fill="none" opacity=".6"/>`;
    const n = items.length,
      step = (x1 - x0 - 6) / n;
    items.forEach(([c, w, h], i) => {
      const cx = x0 + 4 + i * step + step / 2,
        sag = 1.6 * Math.sin((Math.PI * (cx - x0)) / (x1 - x0));
      s += `<g class="p-cloth" style="--d:${-Number((i * 0.37).toFixed(2))}s"><rect x="${rd(cx - w / 2)}" y="${rd(y - 12.6 + sag)}" width="${w}" height="${h}" rx=".8" fill="${c}"/><rect x="${rd(cx + w / 2 - 1.4)}" y="${rd(y - 12.6 + sag)}" width="1.4" height="${h}" fill="${K.ink}" opacity=".12"/></g>`;
    });
    return sh((x0 + x1) / 2, y + 0.4, (x1 - x0) / 2, 1.2, 0.08) + s;
  }
  const kennel = (x: number, y: number) =>
    `${sh(x + 1.4, y + 0.5, 7)}<path d="M${x - 5.5} ${y}v-6.4l5.5-4.4 5.5 4.4V${y}Z" fill="${K.wood}"/><path d="M${x - 6.8} ${y - 6}l6.8-5.6 6.8 5.6" stroke="${K.terraS}" stroke-width="2" fill="none" stroke-linejoin="round"/>` +
    `<path d="M${x - 2.2} ${y}v-3.4a2.2 2.2 0 0 1 4.4 0V${y}Z" fill="${K.ink}" opacity=".55"/>`;
  const feeder = (x: number, y: number) =>
    `${sh(x + 1, y + 0.4, 4)}<path d="M${x} ${y}v-14" stroke="${K.woodS}" stroke-width="1.3"/><path d="M${x - 5} ${y - 13}h10l-1.4 2.4h-7.2Z" fill="${K.wood}"/><path d="M${x - 6} ${y - 17.4}l6-3 6 3Z" fill="${K.terra}"/>` +
    `<path d="M${x - 4.4} ${y - 17.4}v4.4M${x + 4.4} ${y - 17.4}v4.4" stroke="${K.woodS}" stroke-width=".8"/>` +
    (k.snowy()
      ? `<path d="M${x - 6} ${y - 17.6}l6-3 6 3" stroke="${SNOW}" stroke-width="1.6" fill="none"/>`
      : '');
  const hayBale = (x: number, y: number) =>
    `${sh(x + 1.4, y + 0.4, 5.6)}<ellipse cx="${x}" cy="${y - 4}" rx="5" ry="4.4" fill="#E3C47A"/><ellipse cx="${x - 1.6}" cy="${y - 4}" rx="2.8" ry="3.8" fill="#EED596"/>` +
    `<path d="M${x - 2.6} ${y - 5}a1.6 1.6 0 1 0 2 1.6" stroke="#CDA24C" stroke-width=".6" fill="none"/>` +
    (k.snowy()
      ? `<path d="M${x - 4.4} ${y - 6.6}q4.4-3 8.8 0" stroke="${SNOW}" stroke-width="2" fill="none"/>`
      : '');
  const sack = (x: number, y: number, i: number) =>
    `${sh(x + 1, y + 0.4, 3.6)}<path d="M${x - 3} ${y}q-.6-4.6 .8-6.4l-.4-1.2h5.2l-.4 1.2q1.4 1.8.8 6.4Z" fill="${i % 2 ? '#E8DCC0' : '#DCCDAE'}"/><path d="M${x - 1.6} ${y - 7.4}h3.2" stroke="${K.woodS}" stroke-width=".6"/>`;
  const wheatSheaf = (x: number, y: number) =>
    `<path d="M${x} ${y}l-2.4-8M${x} ${y}v-9M${x} ${y}l2.4-8" stroke="${F.sunS}" stroke-width=".9"/><path d="M${x - 2.6} ${y - 8}l-.4-2.4M${x} ${y - 9}v-2.6M${x + 2.6} ${y - 8}l.4-2.4" stroke="${F.sun}" stroke-width="1.8" stroke-linecap="round"/>` +
    `<path d="M${x - 1.6} ${y - 3.4}h3.2" stroke="${K.terraS}" stroke-width="1"/>`;
  const breadBasket = (x: number, y: number) =>
    `${sh(x + 1, y + 0.4, 5)}<path d="M${x - 4.6} ${y - 3.4}h9.2l-1.2 3.4h-6.8Z" fill="${K.wood}"/><path d="M${x - 4.6} ${y - 3.4}h9.2v.9h-9.2Z" fill="${K.woodS}"/>` +
    `<ellipse cx="${x - 1.6}" cy="${y - 4.2}" rx="2.6" ry="1.3" fill="${K.ochre}"/><ellipse cx="${x + 1.8}" cy="${y - 4.4}" rx="2.4" ry="1.2" fill="${K.ochreS}"/><path d="M${x - 3} ${y - 4.4}l.6-.6M${x - 1.6} ${y - 4.6}l.6-.6" stroke="${K.cream}" stroke-width=".4"/>`;
  /** Hanging shop sign on a bracket with a small icon plate. */
  const shopSign = (x: number, y: number, icon: (x: number, y: number) => string) =>
    `<path d="M${x} ${y}h6" stroke="${K.ink}" stroke-width=".8"/><path d="M${x + 1.6} ${y}v1.4M${x + 5.4} ${y}v1.4" stroke="${K.ink}" stroke-width=".4"/>` +
    `<g class="p-sign"><rect x="${x + 0.6}" y="${y + 1.4}" width="6" height="5" rx="1" fill="${K.cream}"/><rect x="${x + 0.6}" y="${y + 1.4}" width="6" height="5" rx="1" fill="none" stroke="${K.woodS}" stroke-width=".5"/>${icon(x + 3.6, y + 3.9)}</g>`;
  const ICON = {
    cup: (x: number, y: number) =>
      `<path d="M${x - 1.6} ${y - 1}h2.8v1.6a1.4 1.4 0 0 1-2.8 0Z" fill="${K.teal}"/><path d="M${x + 1.2} ${y - 0.6}a.8.8 0 0 1 0 1.4" stroke="${K.teal}" stroke-width=".5" fill="none"/>`,
    book: (x: number, y: number) =>
      `<path d="M${x - 1.8} ${y - 1.4}h1.7v2.8h-1.7ZM${x + 0.1} ${y - 1.4}h1.7v2.8h-1.7Z" fill="${K.coral}"/>`,
    key: (x: number, y: number) =>
      `<circle cx="${x - 0.8}" cy="${y}" r="1" fill="none" stroke="${K.ochreS}" stroke-width=".6"/><path d="M${x + 0.2} ${y}h1.8v.8" stroke="${K.ochreS}" stroke-width=".6" fill="none"/>`,
    cross: (x: number, y: number) =>
      `<path d="M${x - 0.5} ${y - 1.6}h1v1.1h1.1v1h-1.1v1.1h-1v-1.1h-1.1v-1h1.1Z" fill="#3F9A6A"/>`,
  };

  /* ------------------------------------------------------------------ buildings with identity */
  /** House details on top of the shared bld() primitive: tile courses, a carved gable rosette (folk motif),
   *  window shutters (open by day, closed at night; animated when they change) and an optional porch (tornác). */
  function houseExtras(
    x: number,
    Y: number,
    o: {
      rs: string;
      shutters: Ambient['shutters'] | null;
      opening: boolean;
      shc: string;
      porch?: boolean;
    },
  ) {
    const x0 = x - 12,
      x1 = x + 12,
      yt = Y - 12,
      snow = k.snowy();
    let s = '';
    if (!snow)
      [Y - 14.6, Y - 18.2, Y - 21.6].forEach((ly) => {
        const f = (Y - 10.5 - ly) / 13.5,
          xl = x - 14 + 3.8 * f,
          xr = x + 14 + 2.3 * f; // between the front roof plane's two edges
        s += `<path d="M${rd(xl + 1)} ${rd(ly)}H${rd(xr - 1)}" stroke="${o.rs}" stroke-width=".55" opacity=".55"/>`;
      });
    s += `<circle cx="${rd(x1 + 3.3)}" cy="${rd(Y - 18.4)}" r="1.5" fill="${K.cream}" opacity=".85"/><circle cx="${rd(x1 + 3.3)}" cy="${rd(Y - 18.4)}" r=".6" fill="${o.rs}"/>`;
    if (o.shutters)
      [x - 8.64, x + 5.28].forEach((wx) => {
        const wy = yt + 3.12;
        s +=
          `<g class="p-shut${o.shutters === 'closed' ? ' is-closed' : ''}${o.opening ? ' is-opening' : ''}">` +
          `<rect class="p-shl" x="${rd(wx)}" y="${rd(wy)}" width="2.1" height="4.2" fill="${o.shc}"/><rect class="p-shr" x="${rd(wx + 2.1)}" y="${rd(wy)}" width="2.1" height="4.2" fill="${o.shc}"/>` +
          `<path d="M${rd(wx + 0.4)} ${rd(wy + 1.4)}h1.3M${rd(wx + 0.4)} ${rd(wy + 2.8)}h1.3" class="p-shl" stroke="${K.ink}" stroke-width=".3" opacity=".3"/></g>`;
      });
    if (o.porch) {
      s +=
        `<rect x="${rd(x0 - 1)}" y="${rd(Y - 1)}" width="26" height="1.6" fill="${K.wallS}"/>` +
        [x0 + 0.4, x - 0.6, x1 - 1.6]
          .map(
            (px) =>
              `<rect x="${rd(px)}" y="${rd(yt + 1.4)}" width="1.2" height="${rd(Y - yt - 1.6)}" fill="${K.wood}"/>`,
          )
          .join('') +
        `<path d="M${rd(x0 + 1)} ${rd(Y - 3.6)}H${rd(x - 3)}M${rd(x + 3)} ${rd(Y - 3.6)}H${rd(x1 - 1)}" stroke="${K.woodS}" stroke-width=".9"/>` +
        `<path d="M${rd(x0 + 2)} ${rd(Y - 3.6)}v2.6M${rd(x0 + 4.6)} ${rd(Y - 3.6)}v2.6M${rd(x0 + 7.2)} ${rd(Y - 3.6)}v2.6M${rd(x + 5)} ${rd(Y - 3.6)}v2.6M${rd(x + 7.6)} ${rd(Y - 3.6)}v2.6" stroke="${K.woodS}" stroke-width=".5"/>`;
    }
    return s;
  }
  /** Barn: timber walls, a big braced double door and a hay loft. */
  function barn(x: number, y: number, open: boolean) {
    const door =
      `<rect x="${x - 6}" y="${y - 11}" width="12" height="11" fill="${K.woodS}"/><path d="M${x - 6} ${y - 11}l6 11M${x} ${y - 11}l6 11M${x} ${y - 11}v11" stroke="${K.wood}" stroke-width=".9"/>` +
      (open
        ? `<rect x="${x - 6}" y="${y - 11}" width="6" height="11" fill="#5A3F27" opacity=".85"/>`
        : '') +
      `<rect x="${x - 2.4}" y="${y - 18}" width="4.8" height="3.6" fill="#5A3F27"/><path d="M${x - 2} ${y - 15}q2-2.4 4 0" fill="#E3C47A"/>`;
    return k.bld(x, y, {
      w: 30,
      h: 18,
      d: 14,
      r: 11,
      wall: [K.wood, K.woodS],
      roof: [K.terra, K.terraS],
      door: false,
      win: 0,
      noSnow: false,
      extra: door,
    });
  }
  /** Town hall (Primăria / Városháza): pediment, columns, clock and flag; lit windows at night via .w-win. */
  function townHall(x: number, y: number, open: boolean) {
    const wl = open ? K.wall : K.grey,
      ws = open ? K.wallS : K.greyS,
      rl = open ? K.tealL : K.grey,
      rs = open ? K.tealS : K.greyS;
    let s =
      sh(x + 6, y + 1, 26, 3.4) +
      `<path d="M${x + 22} ${y}l8 -5v-20l-8 -3Z" fill="${ws}"/>` +
      `<rect x="${x - 22}" y="${y - 22}" width="44" height="22" fill="${wl}"/><rect x="${x - 22}" y="${y - 3}" width="44" height="3" fill="${ws}"/>` +
      `<path d="M${x - 25} ${y - 21}H${x + 25}L${x + 31} ${y - 26}L${x} ${y - 38}L${x - 25} ${y - 21}Z" fill="${rl}"/><path d="M${x - 25} ${y - 21}H${x + 25}v-1.6H${x - 25}Z" fill="${rs}"/>` +
      `<path d="M${x - 14} ${y - 23}H${x + 14}L${x} ${y - 32}Z" fill="${K.cream}"/><circle cx="${x}" cy="${y - 26.6}" r="2.8" fill="${wl}" stroke="${K.ink}" stroke-width=".5"/><path d="M${x} ${y - 28.4}v1.8l1.2.8" stroke="${K.ink}" stroke-width=".5" fill="none"/>`;
    [-15, -5, 5, 15].forEach((dx) => {
      s += `<rect class="w-win" x="${x + dx - 2.4}" y="${y - 17}" width="4.8" height="6" rx="1"/>`;
    });
    [-19.5, -10, 0, 10, 19.5].forEach((dx) => {
      s += `<rect x="${x + dx - 0.8}" y="${y - 10}" width="1.6" height="7" fill="${ws}"/>`;
    });
    s +=
      `<path d="M${x - 3} ${y}v-7h6v7Z" fill="${K.woodS}"/><path d="M${x - 8} ${y + 1.6}h16" stroke="${F.stoneS}" stroke-width="1.6"/>` +
      `<path d="M${x} ${y - 38}v-12" stroke="${K.ink}" stroke-width=".8"/>` +
      (open
        ? `<g class="p-flag"><path d="M${x} ${y - 50.4}l9 2.6-9 2.6Z" fill="${K.yel}"/><path d="M${x} ${y - 47.8}l9 0-9 2.6Z" fill="${K.yelS}"/></g>`
        : ''); // a neutral town pennant (no national flags);
    return s;
  }

  /* ------------------------------------------------------------------ animals (original, two-tone) */
  const cat = (x: number, y: number, pose: CatPose, c = '#6E7683', cs = '#555C68') => {
    if (pose === 'sleep')
      return (
        `<g class="a-cat is-sleep">${sh(x + 0.6, y + 0.3, 4.2)}<g class="a-breathe"><ellipse cx="${x}" cy="${y - 1.8}" rx="4" ry="2.3" fill="${c}"/><ellipse cx="${x + 1}" cy="${y - 1.4}" rx="2.6" ry="1.6" fill="${cs}"/>` +
        `<circle cx="${x - 3.4}" cy="${y - 2.4}" r="1.8" fill="${c}"/><path d="M${x - 4.6} ${y - 3.6}l.3-1.6 1 1.1M${x - 3.1} ${y - 4}l.6-1.4.6 1.4" fill="${c}"/><path d="M${x - 4} ${y - 2.2}h1" stroke="${K.ink}" stroke-width=".35"/>` +
        `<path class="a-tail" d="M${x + 3.6} ${y - 1}q2.6 1 1 2.6" stroke="${c}" stroke-width="1.2" fill="none" stroke-linecap="round"/></g></g>`
      );
    const prowl = pose === 'prowl';
    return (
      `<g class="a-cat${prowl ? ' is-prowl' : ''}">${sh(x + 0.6, y + 0.3, 4)}<path d="M${x - 2.6} ${y}v-2.4M${x + 2.4} ${y}v-2.4" stroke="${cs}" stroke-width="1" stroke-linecap="round"/>` +
      `<ellipse cx="${x}" cy="${y - 3.2}" rx="${prowl ? 3.8 : 2.6}" ry="${prowl ? 1.8 : 2.6}" fill="${c}"/><g class="a-head"><circle cx="${x + (prowl ? 3.6 : 1.4)}" cy="${y - (prowl ? 4.6 : 6.4)}" r="1.9" fill="${c}"/>` +
      `<path d="M${x + (prowl ? 2.4 : 0.2)} ${y - (prowl ? 6 : 7.8)}l.3-1.5 1 1M${x + (prowl ? 4 : 1.8)} ${y - (prowl ? 6.2 : 8)}l.7-1.3.5 1.4" fill="${c}"/>` +
      `<circle cx="${x + (prowl ? 4.2 : 2)}" cy="${y - (prowl ? 4.8 : 6.6)}" r=".38" fill="${prowl ? K.yel : K.ink}"/></g>` +
      `<path class="a-tail" d="M${x - (prowl ? 3.6 : 2.2)} ${y - 3}q-3-1.4-2.2-4.6" stroke="${c}" stroke-width="1.1" fill="none" stroke-linecap="round"/></g>`
    );
  };
  function dog(x: number, y: number, pose = 'stand', flip?: boolean) {
    const t = `translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`;
    if (pose === 'lie')
      return (
        `<g class="a-dog is-lie" transform="${t}">${sh(0.6, 0.3, 5)}<ellipse cx="0" cy="-1.6" rx="4.6" ry="1.9" fill="${F.fur}"/><circle cx="4" cy="-2.6" r="1.9" fill="${F.fur}"/>` +
        `<path d="M3.2 -3.6q-.4 2 .8 2.4" stroke="${F.furS}" stroke-width="1.2" fill="none" stroke-linecap="round"/><path d="M4.4 -2.6h1" stroke="${K.ink}" stroke-width=".35"/><circle cx="5.8" cy="-2.2" r=".5" fill="${K.ink}"/>` +
        `<path class="a-wag" d="M-4.4 -1.6q-2.4 -.4-2.8 1" stroke="${F.fur}" stroke-width="1.1" fill="none" stroke-linecap="round"/></g>`
      );
    return (
      `<g class="a-dog${pose === 'walk' ? ' is-walk' : ''}" transform="${t}">${sh(0.6, 0.3, 4.8)}<g class="a-dlegs"><path d="M-3 0v-2.6M-1.4 0v-2.6M2.4 0v-2.6M3.8 0v-2.6" stroke="${F.furS}" stroke-width="1.1" stroke-linecap="round"/></g>` +
      `<ellipse cx="0" cy="-3.6" rx="4.4" ry="2.2" fill="${F.fur}"/><path d="M-1 -2q2.2 .8 4.4 0" stroke="${F.furS}" stroke-width="1" fill="none"/><g class="a-head"><circle cx="4.6" cy="-6" r="2.1" fill="${F.fur}"/>` +
      `<path d="M4 -7.6q-1.2 1.4-.6 3.2" stroke="${F.furS}" stroke-width="1.4" fill="none" stroke-linecap="round"/><ellipse cx="6.6" cy="-5.6" rx="1" ry=".8" fill="${F.fur}"/><circle cx="7.4" cy="-5.8" r=".5" fill="${K.ink}"/><circle cx="5.4" cy="-6.6" r=".38" fill="${K.ink}"/></g>` +
      `<path class="a-wag" d="M-4.2 -4.4q-2-1.6-1.6-3.6" stroke="${F.fur}" stroke-width="1.1" fill="none" stroke-linecap="round"/></g>`
    );
  }
  const rabbit = (x: number, y: number, d: number, flip?: boolean) =>
    `<g class="a-rabbit" transform="translate(${x} ${y}) scale(${flip ? -1 : 1} 1)" style="--d:${d}s"><g class="a-hopper">${sh(0.4, 0.3, 3)}` +
    `<ellipse cx="0" cy="-2" rx="2.8" ry="2" fill="#B8A48A"/><circle cx="-2.6" cy="-2.2" r="1.1" fill="#fff"/><circle cx="2.2" cy="-3.6" r="1.5" fill="#B8A48A"/><path d="M1.8 -4.8l-.6-3.4M2.8 -4.8l.4-3.4" stroke="#B8A48A" stroke-width="1.1" stroke-linecap="round"/>` +
    `<circle cx="3" cy="-3.8" r=".35" fill="${K.ink}"/></g></g>`;
  function cow(x: number, y: number, d: number, flip?: boolean, calf?: boolean) {
    const s = calf ? 0.66 : 1;
    return (
      `<g class="a-cow" transform="translate(${x} ${y}) scale(${(flip ? -1 : 1) * s} ${s})" style="--d:${d}s">${sh(0.6, 0.3, 8)}<path d="M-5 0v-4M-3 0v-4M3.4 0v-4M5.2 0v-4" stroke="${F.cowS}" stroke-width="1.5" stroke-linecap="round"/>` +
      `<rect x="-6.6" y="-10" width="13.2" height="7" rx="3.2" fill="${F.cow}"/><path d="M-2 -10q2.4 2.6 .4 5.6-2-.6-2.8-2.6Z" fill="${F.cowP}"/><circle cx="3" cy="-8.2" r="1.6" fill="${F.cowP}"/><rect x="-6.6" y="-5.4" width="13.2" height="2.4" rx="1.2" fill="${F.cowS}"/>` +
      `<path class="a-tail" d="M-6.4 -9q-1.4 2-.8 5.4" stroke="${F.cowS}" stroke-width=".8" fill="none"/><g class="a-graze"><rect x="5.4" y="-11" width="4.4" height="4.6" rx="1.8" fill="${F.cow}"/><rect x="7.4" y="-8.6" width="2.8" height="2.2" rx="1" fill="#E8B9AE"/>` +
      `<circle cx="7.2" cy="-9.8" r=".4" fill="${K.ink}"/><path d="M5.6 -10.8l-1.2-1.2M8.8 -11l.6-1.4" stroke="${F.cowS}" stroke-width=".8" stroke-linecap="round"/></g></g>`
    );
  }
  const lamb = (x: number, y: number, d: number, flip?: boolean) =>
    `<g class="a-lamb" transform="translate(${x} ${y}) scale(${flip ? -0.62 : 0.62} .62)" style="--d:${d}s"><g class="a-hopper">` +
    k.sheep(0, 0, 0, false).replace('class="a-sheep"', 'class="a-sheep is-lamb"') +
    `</g></g>`;
  const chick = (x: number, y: number, d: number) =>
    `<g class="a-chick" style="--d:${d}s"><g class="a-peck"><circle cx="${x}" cy="${y - 1.6}" r="1.5" fill="#FFE07A"/><circle cx="${x + 1}" cy="${y - 2.6}" r=".9" fill="#FFE07A"/><path d="M${x + 1.8} ${y - 2.6}l.8.2-.8.3Z" fill="${K.coral}"/></g></g>`;
  const duckling = (x: number, y: number, d: number) =>
    `<g class="w-duck" style="--d:${d}s"><g class="a-bob"><ellipse cx="${x}" cy="${y - 0.8}" rx="1.8" ry="1" fill="#FFE07A"/><circle cx="${x + 1.3}" cy="${y - 1.9}" r=".9" fill="#FFE07A"/><path d="M${x + 2.1} ${y - 1.9}l.8.2-.8.3Z" fill="${K.coral}"/></g></g>`;
  const sparrow = (x: number, y: number, d: number, flip?: boolean, c = '#8A6A4A') =>
    `<g class="a-sparrow" style="--d:${d}s"><g transform="translate(${x} ${y}) scale(${flip ? -1 : 1} 1)"><g class="a-peck"><ellipse cx="0" cy="-1.6" rx="2" ry="1.4" fill="${c}"/><circle cx="1.6" cy="-2.6" r="1" fill="${c}"/>` +
    `<path d="M2.5 -2.6l.9.2-.9.3Z" fill="${K.ochreS}"/><path d="M-1.8 -1.8l-1.4-.8" stroke="${c}" stroke-width=".8"/><ellipse cx=".2" cy="-1.2" rx="1.2" ry=".7" fill="${K.cream}" opacity=".6"/></g></g></g>`;
  const pigeon = (x: number, y: number, d: number, flip?: boolean) =>
    sparrow(x, y, d, flip, F.grey);
  const swallow = (_i: number) =>
    `<path class="a-wings" d="M-4 0q2-2 4 0 2-2 4 0l-4 1.2Z" fill="${K.ink}"/><path d="M0 1l-1 2M0 1l1 2" stroke="${K.ink}" stroke-width=".5"/>`;
  const squirrel = (x: number, y: number) =>
    `<g class="a-squirrel">${sh(x + 0.5, y + 0.3, 3)}<path class="a-tail" d="M${x - 1.6} ${y - 1}q-4-1-3-5.4 1.6-2.4 3.4-.4-1.8.6-.4 4Z" fill="${F.red}"/>` +
    `<ellipse cx="${x}" cy="${y - 2}" rx="1.8" ry="2.2" fill="${F.red}"/><circle cx="${x + 1}" cy="${y - 4.6}" r="1.3" fill="${F.red}"/><path d="M${x + 0.4} ${y - 5.6}l.2-1" stroke="${F.red}" stroke-width=".7"/>` +
    `<circle cx="${x + 1.6}" cy="${y - 4.8}" r=".3" fill="${K.ink}"/><circle cx="${x + 1.6}" cy="${y - 2.4}" r=".9" fill="#8E6634"/></g>`;
  const dragonfly = (x: number, y: number, d: number) =>
    `<g class="a-dfly" style="--d:${d}s"><g transform="translate(${x} ${y})"><path d="M-3 0h6" stroke="#2A7FA0" stroke-width=".9" stroke-linecap="round"/>` +
    `<g class="a-dwing"><ellipse cx="-.4" cy="-1.2" rx="1.2" ry="2" fill="#D6F0F4" opacity=".85"/><ellipse cx=".9" cy="-1.1" rx="1" ry="1.8" fill="#D6F0F4" opacity=".85"/></g></g></g>`;
  const moth = (x: number, y: number, d: number) =>
    `<g class="a-moth" style="--d:${d}s"><path d="M${x - 1.6} ${y}q.6-1.6 1.6-.2.9-1.4 1.6.2-.9.9-1.6.2-.9.7-1.6-.2Z" fill="#EDE3CE"/></g>`;
  const butterfly = (x: number, y: number, c: string, d: number) =>
    `<g class="a-bfly" style="--d:${d}s"><g transform="translate(${x} ${y})"><g class="a-bwing"><path d="M0 0q-3-3.4-3.6-.4Q-3.2 1.4 0 0Zm0 0q3-3.4 3.6-.4Q3.2 1.4 0 0Z" fill="${c}"/></g><path d="M0 -.9v1.8" stroke="${K.ink}" stroke-width=".5"/></g></g>`;
  const fish = (x: number, y: number, d: number) =>
    `<g class="a-fishjump" style="--d:${d}s"><g transform="translate(${x} ${y})"><g class="a-fish"><path d="M-3 0q3-2.2 6 0-3 2.2-6 0Z" fill="#E2A15B"/><path d="M-3 0l-2-1.4v2.8Z" fill="#C9813B"/><circle cx="1.8" cy="-.3" r=".35" fill="${K.ink}"/></g>` +
    `<ellipse class="a-splash" cx="0" cy="1.4" rx="4" ry="1.2" fill="none" stroke="#fff" stroke-width=".7"/></g></g>`;
  const rooster = (x: number, y: number) =>
    `<g class="a-rooster"><g transform="translate(${x} ${y})">${sh(0.4, 0.3, 3.4)}<path d="M-.6 0v-2.4M.8 0v-2.4" stroke="${K.ochreS}" stroke-width=".7"/>` +
    `<path d="M-3.6 -4q0-3 3.6-3.2 1.6 0 2.4 1.4l1.4-.2-.6 1.2q.4 2.4-2.6 3.4h-2.4Q-3.6 -1.6-3.6 -4Z" fill="#B8692F"/><path d="M-3.4 -4.4q-2.4-1.4-1.6-4.4 1.4 1.8 2.6 2.4Z" fill="${K.teal}"/>` +
    `<g class="a-crow-head"><path d="M1.6 -7.4l.8-1.4.7 1.2.9-.8v1.4Z" fill="${K.coral}"/><circle cx="2.6" cy="-5.8" r=".45" fill="${K.ink}"/><path d="M3.8 -5.6l1.4.2-1.2.6" fill="${K.yel}"/></g></g></g>`;

  /* ------------------------------------------------------------------ props carried / used by people */
  const HOLD = () => ({
    leash: `<path d="M3.4 -5.8Q8 -3 11 -3.6" stroke="${K.coral}" stroke-width=".5" fill="none"/>`,
    crook: `<path d="M3.4 -6v-1M3.4 -7v-6.6q0-2.4 2.2-2.4t2.2 2" stroke="${K.woodS}" stroke-width=".9" fill="none" stroke-linecap="round"/><path d="M3.4 -6V1" stroke="${K.woodS}" stroke-width=".9"/>`,
    pole: `<path d="M3.4 -6 9 -22" stroke="${K.woodS}" stroke-width=".8"/><circle class="p-pflame" cx="9.2" cy="-22.6" r="1" fill="${K.yel}"/>`,
    net: `<path d="M3.4 -6 8.6 -15" stroke="${K.woodS}" stroke-width=".7"/><ellipse cx="9.6" cy="-16.6" rx="2.6" ry="2" fill="#fff" opacity=".75" stroke="${K.ink}" stroke-width=".3"/>`,
    breadBasket: `<path d="M1 -6.6h6.4l-1 3.6h-4.4Z" fill="${K.wood}"/><path d="M1.6 -6.6q2.6-3.4 5.2 0" stroke="${K.woodS}" stroke-width=".6" fill="none"/><ellipse cx="3" cy="-7" rx="1.6" ry=".9" fill="${K.ochre}"/><ellipse cx="5.4" cy="-7.2" rx="1.5" ry=".8" fill="${K.ochreS}"/>`,
    seedTray: `<rect x="1.2" y="-7.2" width="6.6" height="2.2" rx=".5" fill="${K.terra}"/><path d="M2.4 -7.2v-1.4M4.4 -7.2v-1.6M6.4 -7.2v-1.4" stroke="${K.leaf}" stroke-width=".9" stroke-linecap="round"/>`,
    vegCrate: `<rect x="1.4" y="-7.6" width="6.4" height="4" rx=".6" fill="${K.wood}"/><circle cx="3" cy="-8" r="1" fill="#8DB56A"/><circle cx="5" cy="-8.2" r="1" fill="${K.coral}"/><path d="M6.6 -8.2l.4-1.6M7 -8.2l1-1.2" stroke="${K.leaf}" stroke-width=".6"/>`,
    pumpkinB: `<ellipse cx="4.8" cy="-6.2" rx="2.6" ry="2" fill="${F.pumpkin}"/><ellipse cx="5.8" cy="-6.2" rx="1.2" ry="1.9" fill="${F.pumpkinS}"/>`,
    hoe: `<path d="M3.4 -9 9.6 .6" stroke="${K.woodS}" stroke-width=".8"/><path d="M8.6 -.4l2.6 .8" stroke="${K.ink}" stroke-width="1"/>`,
  });
  /** Milk cart pushed by the milkman (dawn only). */
  const milkCart = (x: number, y: number) =>
    `${sh(x + 1, y + 0.6, 9)}<rect x="${x - 7}" y="${y - 7}" width="12" height="4.4" rx="1" fill="${K.wood}"/><circle cx="${x - 4}" cy="${y - 1.6}" r="1.8" fill="none" stroke="${K.ink}" stroke-width=".9"/>` +
    `<circle cx="${x + 2.4}" cy="${y - 1.6}" r="1.8" fill="none" stroke="${K.ink}" stroke-width=".9"/>` +
    [-4.6, -1.4, 1.8]
      .map(
        (dx) =>
          `<rect x="${x + dx}" y="${y - 12}" width="2.6" height="5.2" rx="1" fill="#DDE3E8"/><rect x="${x + dx + 0.5}" y="${y - 12.8}" width="1.6" height="1.2" fill="#AEB7C0"/>`,
      )
      .join('') +
    `<path d="M${x + 5} ${y - 6}l5-2" stroke="${K.woodS}" stroke-width=".9" stroke-linecap="round"/>`;
  /** Cyclist: rider on a simple bicycle; wheels spin, the group rides along its lane (CSS). */
  function cyclist(o: { top?: Pair; legs?: string; skin: string; hat: string }) {
    const top = o.top || [K.teal, K.tealS];
    return (
      `<g class="p-bike">${sh(1, 0.4, 7)}<g class="p-wheel"><circle cx="-5" cy="-3" r="3" fill="none" stroke="${K.ink}" stroke-width=".8"/><path d="M-5 -6v6M-8 -3h6" stroke="${K.ink}" stroke-width=".3"/></g>` +
      `<g class="p-wheel" style="--o:6px"><circle cx="5" cy="-3" r="3" fill="none" stroke="${K.ink}" stroke-width=".8"/><path d="M5 -6v6M2 -3h6" stroke="${K.ink}" stroke-width=".3"/></g>` +
      `<path d="M-5 -3l3-5h6l1 5M-2 -8l2.6 5M4 -8l.6-2h1.6M-2.6 -8.6h1.6" stroke="${K.coral}" stroke-width=".9" fill="none" stroke-linejoin="round"/>` +
      `<g class="p-rider"><path d="M0 -3.4l-1-3.4" stroke="${o.legs || K.ink}" stroke-width="1.8" stroke-linecap="round"/><path d="M-1.6 -8q.2-4 2.8-4.6 2 0 2.4 2.4L4.4 -9" stroke="${top[0]}" stroke-width="3" fill="none" stroke-linecap="round"/>` +
      `<circle cx="2" cy="-14.6" r="2.6" fill="${o.skin}"/><path d="M-.4 -15.8q.4-3 2.8-3 2.4.2 2.2 2.4Z" fill="${o.hat || K.yel}"/><circle cx="3.2" cy="-14.6" r=".4" fill="${K.ink}"/></g></g>`
    );
  }
  /** Rowing boat with a rower; the oars stroke while the boat drifts along the river (CSS). */
  const rowboat = (skin: string, top: Pair) =>
    `<g class="p-row">${sh(0, 1.2, 10, 1.8, 0.1)}<path d="M-10 -2h20l-3 4h-14Z" fill="${K.coral}"/><path d="M-10 -2h20v1.2h-20Z" fill="${K.terraS}"/>` +
    `<g class="p-oar"><path d="M-1 -4l-9 6" stroke="${K.woodS}" stroke-width=".8"/><ellipse cx="-10.4" cy="2.3" rx="1.6" ry=".7" fill="${K.wood}"/></g>` +
    `<path d="M-2.6 -2v-4.6q0-2.4 2.6-2.4t2.6 2.4V-2Z" fill="${top[0]}"/><circle cx="0" cy="-11" r="2.4" fill="${skin}"/><path d="M-2.4 -11.6q0-2.8 2.4-2.8t2.4 2.8Z" fill="${K.yel}"/></g>`;
  const sled = (x: number, y: number, kid: string) =>
    `<g class="p-sled"><path d="M${x - 8} ${y - 2}h13q2 0 2-2" stroke="${K.coral}" stroke-width="1.1" fill="none" stroke-linecap="round"/><rect x="${x - 7}" y="${y - 4.6}" width="10" height="2" rx=".8" fill="${K.wood}"/>${kid}</g>`;
  /** Café table with a parasol and two guests (fair-weather days). */
  const cafeTable = (x: number, y: number, guests: string) =>
    `${sh(x + 1, y + 0.5, 8)}<path d="M${x} ${y}v-6" stroke="${K.ink}" stroke-width=".8"/><ellipse cx="${x}" cy="${y - 6}" rx="4" ry="1.2" fill="${K.cream}"/>` +
    `<path d="M${x} ${y - 6}v-9" stroke="${K.woodS}" stroke-width=".6"/><path d="M${x - 9} ${y - 13}Q${x} ${y - 20} ${x + 9} ${y - 13}Z" fill="${K.teal}"/><path d="M${x - 9} ${y - 13}q3 1.2 6 0 3 1.2 6 0 3 1.2 6 0" fill="${K.cream}"/>` +
    `<circle cx="${x - 1.4}" cy="${y - 6.8}" r=".9" fill="#fff"/><circle cx="${x + 1.6}" cy="${y - 6.8}" r=".9" fill="#fff"/>` +
    guests;
  const noticeBoard = (x: number, y: number) =>
    `${sh(x + 1, y + 0.4, 6)}<path d="M${x - 5} ${y}v-10M${x + 5} ${y}v-10" stroke="${K.woodS}" stroke-width="1.2"/><rect x="${x - 6}" y="${y - 14}" width="12" height="7" rx="1" fill="${K.wood}"/>` +
    `<rect x="${x - 5}" y="${y - 13}" width="3.4" height="4.4" fill="#fff"/><rect x="${x - 0.8}" y="${y - 12.4}" width="3" height="3.6" fill="${K.yel}"/><rect x="${x + 2.6}" y="${y - 13}" width="2.4" height="3" fill="${F.pink}"/>`;
  const pier = (x: number, y: number) =>
    sh(x + 3, y + 1, 9, 1.6, 0.1) +
    [0, 1, 2, 3, 4]
      .map(
        (i) =>
          `<rect x="${x - 6}" y="${y - 4 - i * 4.6}" width="13" height="4" rx=".6" fill="${i % 2 ? K.wood : '#C9A56A'}"/>`,
      )
      .join('') +
    `<path d="M${x - 6.4} ${y - 23}v26M${x + 7.4} ${y - 23}v26" stroke="${K.woodS}" stroke-width="1.4"/>` +
    `<path d="M${x + 2} ${y - 12}l6 -14" stroke="${K.woodS}" stroke-width=".6"/><path d="M${x + 8} ${y - 26}q2 6 0 9" stroke="#fff" stroke-width=".3" fill="none"/>` +
    `<path d="M${x - 4.6} ${y - 6}h3.4v3h-3.4Z" fill="#8A96A6"/><path d="M${x - 4.6} ${y - 6}q1.7-1.6 3.4 0" stroke="#5E6878" stroke-width=".5" fill="none"/>`;
  const netFrame = (x: number, y: number) =>
    `${sh(x + 1, y + 0.4, 7)}<path d="M${x - 6} ${y}v-10M${x + 6} ${y}v-10M${x - 6} ${y - 10}h12" stroke="${K.woodS}" stroke-width=".9"/>` +
    `<path d="M${x - 5.6} ${y - 9.6}q5.6 6 11.2 0" fill="#DCD3BC" opacity=".8"/><path d="M${x - 4} ${y - 8.4}l2 3M${x - 1} ${y - 7.4}l1.4 2.6M${x + 2} ${y - 7.6}l-1.2 2.4" stroke="#B8AD92" stroke-width=".35"/>`;
  const canoe = (x: number, y: number) =>
    `${sh(x, y + 0.8, 12, 1.6)}<path d="M${x - 12} ${y - 2}q12 5 24 0q-12 -1.8 -24 0Z" fill="${K.coral}"/><path d="M${x - 12} ${y - 2}q12 1.6 24 0" stroke="${K.terraS}" stroke-width=".8" fill="none"/>`;
  const logSeat = (x: number, y: number) =>
    `${sh(x + 1, y + 0.4, 7)}<rect x="${x - 7}" y="${y - 3.4}" width="14" height="3.4" rx="1.7" fill="${K.wood}"/><ellipse cx="${x + 7}" cy="${y - 1.7}" rx="1" ry="1.7" fill="${F.straw}"/>`;
  const backpack = (x: number, y: number) =>
    `${sh(x + 0.6, y + 0.4, 3)}<rect x="${x - 2.4}" y="${y - 6}" width="4.8" height="6" rx="1.6" fill="${K.teal}"/><rect x="${x - 1.6}" y="${y - 3}" width="3.2" height="2" rx=".6" fill="${K.tealS}"/>`;
  /** Distant hills behind the camp: two soft bands (background depth). */
  const hills = () =>
    `<g class="p-far"><path d="M0 46C40 20 80 18 120 32S200 8 250 24 340 14 400 30V70H0Z" fill="#DCE3C9"/><path d="M0 60C50 40 100 44 150 52S240 34 300 46 370 42 400 50V80H0Z" fill="#CFD9B8"/></g>`;

  return {
    F,
    FLOWERS,
    HOLD,
    conifer,
    bareTree,
    blossom,
    bloom,
    tulip,
    daisy,
    meadow,
    sunflower,
    pumpkin,
    appleBasket,
    cattail,
    lily,
    stones,
    edgeBush,
    wattle,
    rails,
    stoneWall,
    vegGarden,
    woodpile,
    benchArt,
    planter,
    laundry,
    kennel,
    feeder,
    hayBale,
    sack,
    wheatSheaf,
    breadBasket,
    shopSign,
    ICON,
    houseExtras,
    barn,
    townHall,
    cat,
    dog,
    rabbit,
    cow,
    lamb,
    chick,
    duckling,
    sparrow,
    pigeon,
    swallow,
    squirrel,
    dragonfly,
    moth,
    butterfly,
    fish,
    rooster,
    milkCart,
    cyclist,
    rowboat,
    sled,
    cafeTable,
    noticeBoard,
    pier,
    netFrame,
    canoe,
    logSeat,
    backpack,
    hills,
    sh,
  };
}
