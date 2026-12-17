/*
 * The picture-book drawing kit shared by every map drawing (prototype art/scene-kit.js, ported verbatim): snow cover
 * (snowy, snowOn, snowCap), seasonal ground colours (SEASON_G, groundC), soft contact shadows, generic 3/4-view
 * buildings (bld, roofFor), villagers (folk with SKINS and TOPS) and small animals (hen, sheep, stork, duck).
 * Art rules (ART_BIBLE.md): flat two-tone shapes, one light from the top-left, no outlines or gradients.
 *
 *   createSceneKit({ W }) → the kit; snowy() and groundC() read the current weather (W.wx)
 */
import type { SceneWorld } from './scene-world';
import { K, RP, type Pair } from './palette';
import type { RegionId } from '../../../core/domain/map/world-map';
import { rd } from '../art/draw-kit';
import { nth } from '../../../core/domain/map/geometry';

export type SceneKit = ReturnType<typeof createSceneKit>;

/** Options of a 3/4-view building (bld). */
export type BuildingOptions = {
  w?: number;
  h?: number;
  d?: number;
  r?: number;
  noSnow?: boolean;
  wall?: Pair;
  roof?: Pair;
  chimney?: boolean;
  smoke?: boolean;
  door?: boolean;
  doorX?: number;
  doorC?: string;
  win?: number;
  boxes?: boolean;
  extra?: string;
};
export type FolkHat = 'cap' | 'kerchief' | 'brim' | 'chef' | 'hair' | 'hood' | 'beanie';
export type FolkGear = 'none' | 'umbrella' | 'raincoat' | 'warm' | 'scarf';
/** The look and pose of a villager (folk). */
export type FolkOptions = {
  skin?: number;
  top?: Pair;
  hat?: FolkHat;
  hatC?: string;
  hair?: string;
  s?: number;
  flip?: boolean;
  act?: string;
  kid?: boolean;
  apron?: string;
  hold?: string;
  d?: number;
  id?: string;
  gear?: FolkGear;
  umb?: string;
  bend?: number;
  sit?: boolean;
  dress?: boolean;
  bun?: boolean;
  legs?: string;
  scarf?: Pair;
  cls?: string;
  extra?: string;
};
type GroundKey = 'snow' | 'winter' | 'spring' | 'autumn';

export function createSceneKit({ W }: { W: SceneWorld }) {
  /** Snow on the ground: falling snow, or a cold winter (rain or a mild spell melts it) — matches life.js snowCover. */
  const snowy = () =>
    W.wx.condition === 'snow' ||
    (W.wx.season === 'winter' && !['rain', 'storm'].includes(W.wx.condition) && !(W.wx.tempC > 4));
  /** Seasonal ground palettes [ground, ground shade] per region; summer keeps the base RP palette. */
  const SEASON_G: Readonly<Record<GroundKey, Readonly<Record<RegionId, Pair>>>> = {
    // Snow: bright, warm-white snow with frost-blue / lavender shade (never a grey wash over the map).
    // Opus: the base snow sits a step cooler (frost-lavender) so pure-white drifts, snow loads and sunlit crests read.
    snow: {
      village: ['#E8EDF9', '#BBC6EB'],
      fields: ['#E6EBF8', '#B8C4EA'],
      river: ['#E4EBF8', '#B3C2E6'],
      town: ['#EBEDF7', '#C1C7E8'],
      camp: ['#E5E8F6', '#BCC2E4'],
    },
    // Winter without snow cover: frosted sage and straw.
    winter: {
      village: ['#CFD3AE', '#AEB58A'],
      fields: ['#D6D2A8', '#B5AF82'],
      river: ['#BFCDAA', '#9CB08A'],
      town: ['#E1D7BC', '#C3B592'],
      camp: ['#D3D0B4', '#B4B091'],
    },
    spring: {
      village: ['#CDE89C', '#9DD06E'],
      fields: ['#C6E590', '#97C960'],
      river: ['#B9E1A0', '#88C677'],
      town: ['#E6E3B8', '#C8CF92'],
      camp: ['#CFE0AE', '#ADC68A'],
    },
    autumn: {
      village: ['#E6CF8C', '#C9A55C'],
      fields: ['#E9C97E', '#C79B4E'],
      river: ['#D2CE8E', '#AFA866'],
      town: ['#ECD5A6', '#CFAE73'],
      camp: ['#DDC99C', '#BFA272'],
    },
  };
  const groundC = (id: RegionId, k: 0 | 1): string => {
    const key = snowy() ? 'snow' : W.wx.season;
    const g = key === 'summer' ? undefined : SEASON_G[key];
    return g ? g[id][k] : RP[id][k ? 'gs' : 'g'];
  };
  const shadowAt = (x: number, y: number, w: number, h = 4) =>
    `<ellipse cx="${rd(x + w * 0.18)}" cy="${rd(y + 1.2)}" rx="${rd(w * 0.62)}" ry="${h}" fill="${K.ink}" opacity=".12"/>`;

  /** 3/4 building, two-tone: front wall + front roof plane catch the light; side wall + gable are shade.
   *  (x, y) = middle of the front wall's ground line. */
  /** Snow lying on a top edge, and a small snow cap (Opus): white with a frost-lavender underside; only while snow
   *  covers the land, so the same props read as snowed-on in winter and stay clean otherwise. */
  const snowOn = (x0: number, y0: number, x1: number, y1: number, w = 1.8) =>
    snowy()
      ? `<path d="M${rd(x0)} ${rd(y0 + w * 0.42)}L${rd(x1)} ${rd(y1 + w * 0.42)}" stroke="#C3CCEC" stroke-width="${rd(w)}" stroke-linecap="round"/>` +
        `<path d="M${rd(x0)} ${rd(y0)}L${rd(x1)} ${rd(y1)}" stroke="#FDFEFF" stroke-width="${rd(w)}" stroke-linecap="round"/>`
      : '';
  const snowCap = (cx: number, cy: number, rx: number, ry: number) =>
    snowy()
      ? `<ellipse cx="${rd(cx + 0.3)}" cy="${rd(cy + ry * 0.5)}" rx="${rd(rx)}" ry="${rd(ry)}" fill="#C3CCEC"/><ellipse cx="${rd(cx)}" cy="${rd(cy)}" rx="${rd(rx)}" ry="${rd(ry)}" fill="#FDFEFF"/>`
      : '';
  function bld(x: number, y: number, o: BuildingOptions = {}) {
    const w = o.w || 24,
      h = o.h || 12,
      D = o.d || 12,
      r = o.r || 9,
      bx = D * 0.55,
      by = -D * 0.5;
    const x0 = x - w / 2,
      x1 = x + w / 2,
      yt = y - h,
      snow = snowy() && !o.noSnow;
    const [wl, ws] = o.wall || [K.wall, K.wallS];
    const [rl, rs] = o.roof || [K.terra, K.terraS];
    const RL = [x0 + bx / 2 - 1.5, yt + by / 2 - r] as const,
      RR = [x1 + bx / 2, yt + by / 2 - r] as const;
    const p = (a: readonly number[]): string => a.map((v) => rd(v)).join(' ');
    let s =
      `<path d="M${p([x0, y])}H${rd(x1)}L${p([x1 + bx, y + by])}l7 4H${rd(x0 + 6)}Z" fill="${K.ink}" opacity=".1"/>` +
      `<path d="M${p([x1, y])}L${p([x1 + bx, y + by])}V${rd(yt + by)}L${p([x1, yt])}Z" fill="${ws}"/>` +
      `<path d="M${p([x1, yt])}L${p([x1 + bx, yt + by])}L${p(RR)}Z" fill="${ws}"/>` +
      `<rect x="${rd(x0)}" y="${rd(yt)}" width="${w}" height="${h}" fill="${wl}"/>`;
    if (o.chimney)
      s += `<rect x="${rd(x1 - 7)}" y="${rd(RR[1] - 3)}" width="4" height="${rd(r * 0.7 + 3)}" fill="${K.stoneS}"/><rect x="${rd(x1 - 7)}" y="${rd(RR[1] - 3)}" width="2" height="${rd(r * 0.7 + 3)}" fill="${K.stone}"/>`;
    s +=
      `<path d="M${p([x0 - 2, yt + 1.5])}H${rd(x1 + 2)}L${p([RR[0] + 1, RR[1]])}H${rd(RL[0])}Z" fill="${rl}"/>` +
      `<path d="M${p([x0 - 2, yt + 1.5])}H${rd(x1 + 2)}v-1.8H${rd(x0 - 2)}Z" fill="${rs}"/>` +
      `<path d="M${p([x1 + 2, yt + 1.5])}L${p([RR[0] + 1, RR[1]])}L${p([x1 + bx + 1.6, yt + by + 1.6])}" fill="none" stroke="${snow ? '#E4EAF2' : rs}" stroke-width="2.2" stroke-linejoin="round"/>`;
    if (snow) {
      // Snow cap: covers the roof plane down to just above the eave, soft scalloped lower edge, a little overhang, icicles, a drift by the wall.
      const t = 3.2 / (yt + 1.5 - RR[1]),
        yl = yt - 1.7,
        xl = x0 - 2 + (RL[0] - (x0 - 2)) * t,
        xr = x1 + 2 + (RR[0] + 1 - (x1 + 2)) * t,
        n = Math.max(3, Math.round((xr - xl) / 6)),
        st = (xr - xl) / n;
      let edge = '';
      for (let k = n - 1; k >= 0; k--)
        edge += `Q${rd(xl + st * (k + 0.5))} ${rd(yl + (k % 2 ? 3.4 : 2.4))} ${rd(xl + st * k)} ${rd(yl)}`;
      s +=
        `<path d="M${rd(RL[0] - 0.8)} ${rd(RR[1] - 1.2)}H${rd(RR[0] + 1.8)}L${rd(xr + 0.6)} ${rd(yl)}${edge}Z" fill="#FCFCFA"/>` +
        `<path d="M${rd(RL[0] + 1)} ${rd(RR[1] + 0.6)}H${rd(RR[0] - 2)}" stroke="#DCE4EF" stroke-width="1.2" stroke-linecap="round"/>` +
        `<path d="M${p([x1 + 2, yt - 0.4])}L${p([RR[0] + 1.6, RR[1] - 1])}" stroke="#FCFCFA" stroke-width="2.6" stroke-linecap="round"/>` +
        // Opus: a thick snow slab overhanging the eave (frost-lavender underside), icicles hanging from it, a capped chimney.
        `<path d="M${rd(x0 - 3)} ${rd(yt + 1.4)}H${rd(x1 + 3)}" stroke="#C3CCEC" stroke-width="2.4" stroke-linecap="round"/><path d="M${rd(x0 - 3.2)} ${rd(yt + 0.2)}H${rd(x1 + 3.2)}" stroke="#FDFEFF" stroke-width="2.8" stroke-linecap="round"/>` +
        Array.from({ length: Math.max(2, Math.round(w / 6)) }, (_, k) => {
          const ix = x0 + 1.5 + (k * (w - 3)) / Math.max(1, Math.round(w / 6) - 1);
          return `<path d="M${rd(ix - 0.8)} ${rd(yt + 2.2)}l.8 ${k % 2 ? 3.8 : 2.4}.8-${k % 2 ? 3.8 : 2.4}Z" fill="#DFF0F6"/>`;
        }).join('') +
        (o.chimney ? snowCap(x1 - 5, RR[1] - 3.3, 2.9, 1.05) : '') +
        `<path d="M${rd(x0 - 3)} ${rd(y + 0.8)}q${rd(w * 0.3)}-3.4 ${rd(w * 0.55)}-.6q${rd(w * 0.3)}-2.6 ${rd(w * 0.5 + 3)} .8Z" fill="#FCFCFA"/>`;
    }
    if (o.door !== false)
      s += `<path d="M${rd(x + (o.doorX || 0) - 2.6)} ${y}v-5.4a2.6 2.6 0 0 1 5.2 0V${y}Z" fill="${o.doorC || K.woodS}"/>`;
    const nw = o.win == null ? 2 : o.win;
    for (let i = 0; i < nw; i++) {
      const wx = nw === 1 ? x + (o.doorX ? -o.doorX : 6) - 2 : x0 + (i ? w * 0.72 : w * 0.14);
      s +=
        `<rect class="w-win" x="${rd(wx)}" y="${rd(yt + h * 0.26)}" width="4.2" height="4.2" rx=".8"/>` +
        (o.boxes
          ? `<rect x="${rd(wx - 0.6)}" y="${rd(yt + h * 0.26 + 4.4)}" width="5.4" height="1.6" fill="${K.leafS}"/><circle cx="${rd(wx + 1)}" cy="${rd(yt + h * 0.26 + 4.4)}" r=".9" fill="${K.coral}"/><circle cx="${rd(wx + 3.4)}" cy="${rd(yt + h * 0.26 + 4.4)}" r=".9" fill="${K.yel}"/>`
          : '');
    }
    if (o.chimney && o.smoke !== false)
      s += `<g class="w-smoke">${[0, 1, 2].map((i) => `<circle cx="${rd(x1 - 5)}" cy="${rd(RR[1] - 5)}" r="${2.4 + i * 0.8}" fill="#fff" style="--d:${-i * 1.3}s"/>`).join('')}</g>`;
    return s + (o.extra || '');
  }
  const roofFor = (reg: RegionId, k: number, open = true): Pair =>
    open ? nth(RP[reg].roofs, k % RP[reg].roofs.length) : [K.grey, K.greyS];

  /* ---- townsfolk rig: about three heads tall, two-tone, one swinging arm for gestures ---- */
  const SKINS = ['#F1CFB1', '#E2B38E', '#C98F6B', '#A8714F', '#7E5137'] as const;
  const TOPS = [
    [K.teal, K.tealS],
    [K.yel, K.yelS],
    [K.coral, K.terraS],
    [K.lilac, '#7D6EAD'],
    ['#F4EDE0', '#DCCFB8'],
    ['#6FA36A', '#4F8452'],
    ['#5B87B5', '#466C95'],
  ] as const satisfies readonly Pair[];
  /**
   * @param {number} x @param {number} y feet on the ground
   * @param {object} o skin, top [lit, shade], hat ('cap'|'kerchief'|'brim'|'chef'|'hair'), hair colour, s (scale),
   *   flip, act (space-separated: 'wave'|'work'|'idle'|'hop'|'talk'|'give'|'fish'|'walk'|'sweep'|'stretch'|'kite'),
   *   kid, apron, hold (svg in hand), d (anim delay), id,
   *   gear ('umbrella'|'raincoat'|'warm'|'scarf'), umb (umbrella colour), bend (degrees, static lean), sit
   */
  function folk(x: number, y: number, o: FolkOptions = {}) {
    const s = (o.s || 1) * (o.kid ? 0.78 : 1),
      sk = SKINS[o.skin || 0] as string,
      hair = o.hair || '#4A3628',
      gear = o.gear || 'none';
    const coat = gear === 'raincoat' && !o.apron;
    const [tl, ts] = coat ? [K.yel, K.yelS] : o.top || TOPS[0];
    if (coat && o.hat !== 'chef') o = Object.assign({}, o, { hat: 'hood' });
    if (gear === 'warm' && (!o.hat || o.hat === 'hair'))
      o = Object.assign({}, o, { hat: 'beanie' });
    const [sc, scS] = o.scarf || [K.coral, K.terraS];
    const scarf =
      gear === 'warm' || gear === 'scarf'
        ? `<path d="M-2.8 -12.9h5.6v1.9h-5.6Z" fill="${sc}"/><path d="M1.2 -11.4h1.7v4.2h-1.7Z" fill="${scS}"/>`
        : '';
    const umbrella =
      gear === 'umbrella'
        ? `<g class="f-umb"><path d="M4.2 -7V-24.6" stroke="${K.ink}" stroke-width=".7"/><path d="M-4.6 -23.4Q4.2 -33 13 -23.4q-2.2-1.2-4.4 0-2.2-1.2-4.4 0-2.2-1.2-4.4 0-2.2-1.2-4.4 0Z" fill="${o.umb || K.teal}"/>` +
          `<path d="M4.2 -30.6Q10 -29.4 13 -23.4q-2.2-1.2-4.4 0Z" fill="${K.ink}" opacity=".16"/></g>`
        : '';
    const head =
      o.hat === 'hood'
        ? `<path d="M-4.4 -14.6q-.6-6.2 4.4-6.4 5 .2 4.4 6.4l-1.1-.3q.3-4.2-3.3-4.3-3.6.1-3.3 4.3Z" fill="${K.yel}"/><path d="M2.2 -20.4q2.6 1.4 2.2 5.8l-1.1-.3q.2-3.2-1.1-4.4Z" fill="${K.yelS}"/>`
        : o.hat === 'beanie'
          ? `<path d="M-3.9 -16.4q0-4.6 3.9-4.6t3.9 4.6Z" fill="${o.hatC || K.teal}"/><rect x="-4.1" y="-17.2" width="8.2" height="1.7" rx=".8" fill="${o.hatC ? K.ink : K.tealS}" opacity="${o.hatC ? 0.25 : 1}"/><circle cx="0" cy="-21.3" r="1.2" fill="${K.cream}"/>`
          : o.hat === 'kerchief'
            ? `<path d="M-3.9 -15.8q0-4.6 3.9-4.6t3.9 4.6l1 1.6h-9.8Z" fill="${o.hatC || K.coral}"/>`
            : o.hat === 'brim'
              ? `<path d="M-5.4 -17.2h10.8l-.8 1.2h-9.2Z" fill="${o.hatC || K.ochreS}"/><path d="M-3 -17.2q0-3.2 3-3.2t3 3.2Z" fill="${o.hatC || K.ochre}"/>`
              : o.hat === 'chef'
                ? `<path d="M-3.2 -17.6h6.4v-2.6q1.6-.2 1.6-1.8 0-2.2-2.4-2-1-1.6-3.2-.4-2.4-.6-2.6 1.6-.4 1.8 1.2 2.6Z" fill="#fff"/><path d="M1.4 -17.6h1.8v-2.6q1.6-.2 1.6-1.8 0-2.2-2.4-2Z" fill="#E6E1D6"/>`
                : o.hat === 'cap'
                  ? `<path d="M-3.6 -17q0-3.6 3.6-3.6t3.6 3.6Z" fill="${o.hatC || K.teal}"/><path d="M2.4 -17.6h3.8v1.2h-3.8Z" fill="${o.hatC ? o.hatC : K.tealS}"/>`
                  : `<path d="M-3.7 -15.6q-.4-4.6 3.7-4.8 4.1.2 3.7 4.8-1.2-2.6-3.7-2.6t-3.7 2.6Z" fill="${hair}"/>` +
                    (o.bun ? `<circle cx="0" cy="-20.4" r="1.7" fill="${hair}"/>` : '');
    const legs = o.sit
      ? `<rect x="-2.4" y="-5" width="6.2" height="2.2" rx="1.1" fill="${o.dress ? tl : o.legs || K.ink}"/><rect x="2.2" y="-3.6" width="2" height="3.6" rx="1" fill="${o.dress ? sk : o.legs || '#2C3A50'}"/>`
      : o.dress
        ? `<rect x="-2.2" y="-3.4" width="1.6" height="3.4" rx=".8" fill="${sk}"/><rect x=".6" y="-3.4" width="1.6" height="3.4" rx=".8" fill="${sk}"/>`
        : `<rect x="-2.4" y="-5" width="2.1" height="5" rx="1" fill="${o.legs || K.ink}"/><rect x=".3" y="-5" width="2.1" height="5" rx="1" fill="${o.legs || '#2C3A50'}"/>`;
    const body = o.dress
      ? `<path d="M-2.6 -11.6Q0 -12.6 2.6 -11.6L4.4 -3.4H-4.4Z" fill="${tl}"/><path d="M1 -11.9Q2.2 -11.9 2.6 -11.6L4.4 -3.4H2.2Z" fill="${ts}"/>`
      : `<path d="M-3.4 -4.6V-9.6Q-3.4 -12.2 0 -12.2T3.4 -9.6V-4.6Z" fill="${tl}"/><path d="M1.2 -12.1Q3.4 -11.8 3.4 -9.6V-4.6H1.6Z" fill="${ts}"/>`;
    const apron = o.apron
      ? `<path d="M-2.2 -9.6h4.4v${o.dress ? 6.6 : 5.6}q-2.2 .8-4.4 0Z" fill="${o.apron}"/>`
      : '';
    const arm = `<g class="f-arm"><rect x="2.4" y="-11.6" width="2" height="5.6" rx="1" fill="${ts}"/><circle cx="3.4" cy="-5.8" r="1.1" fill="${sk}"/>${o.hold || ''}</g>`;
    const acts = (o.act || 'idle')
      .split(' ')
      .map((a: string): string => 'f-' + a)
      .join(' ');
    return (
      `<g class="f ${acts}${o.cls ? ' ' + o.cls : ''}" transform="translate(${rd(x)} ${rd(y)}) scale(${o.flip ? -s : s} ${s})" style="--d:${o.d || 0}s"${o.id ? ` id="${o.id}"` : ''}>` +
      `<ellipse cx=".6" cy=".2" rx="4.6" ry="1.3" fill="${K.ink}" opacity=".15"/>${o.bend ? `<g transform="rotate(${o.bend})">` : ''}<g class="f-body">${legs}<rect x="-4.4" y="-11.6" width="2" height="5.6" rx="1" fill="${tl}"/>${body}${apron}${scarf}${arm}${o.extra || ''}` +
      `<rect x="-1" y="-13.4" width="2" height="2" fill="${sk}"/><circle cx="0" cy="-16" r="3.7" fill="${sk}"/><path d="M1.6 -19.3a3.7 3.7 0 0 1 0 6.6 4.4 4.4 0 0 0 0-6.6Z" fill="${K.ink}" opacity=".1"/>` +
      `<circle cx="1.5" cy="-16.2" r=".55" fill="${K.ink}"/><circle cx="-1.1" cy="-16.2" r=".55" fill="${K.ink}"/>${head}${umbrella}</g>${o.bend ? '</g>' : ''}</g>`
    );
  }
  /* ---- animals ---- */
  const hen = (x: number, y: number, d: number, flip?: boolean) =>
    `<g class="a-hen" transform="translate(${x} ${y}) scale(${flip ? -1 : 1} 1)" style="--d:${d}s"><ellipse cx=".4" cy=".2" rx="3.4" ry="1" fill="${K.ink}" opacity=".14"/>` +
    `<g class="a-peck"><path d="M-3.4 -3.4q0-3.4 3.4-3.6 1.6 0 2.4 1.4l1.4-.2-.6 1.2q.4 2.4-2.6 3.4h-2.4q-1.6-.2-1.6-2.2Z" fill="#FBF8F3"/><path d="M-3.4 -3.4q.6 1.8 3 2.2-1.8 1-3 0Z" fill="#E4DDD0"/>` +
    `<path d="M1.6 -7.4l.8-1 .7 1 .8-.6v1.2Z" fill="${K.coral}"/><circle cx="2.6" cy="-5.8" r=".45" fill="${K.ink}"/></g><path d="M-.6 -1v1M.8 -1v1" stroke="${K.ochreS}" stroke-width=".7"/></g>`;
  const sheep = (x: number, y: number, d: number, flip?: boolean) =>
    `<g class="a-sheep" transform="translate(${x} ${y}) scale(${flip ? -1 : 1} 1)" style="--d:${d}s"><ellipse cx=".5" cy=".3" rx="6.4" ry="1.4" fill="${K.ink}" opacity=".14"/>` +
    `<path d="M-3.6 -2.4v2.4M-1 -2.4v2.4M2 -2.4v2.4M4 -2.4v2.4" stroke="${K.ink}" stroke-width="1.2" stroke-linecap="round"/>` +
    `<path d="M-5.6 -4.6a2.6 2.6 0 0 1 2.4-3.4 2.8 2.8 0 0 1 4.6-.6 2.6 2.6 0 0 1 3.8 1.6 2.4 2.4 0 0 1-.6 4.4H-3.4a2.2 2.2 0 0 1-2.2-2Z" fill="#FBF8F3"/>` +
    `<path d="M1.4 -2.6h2.8a2.4 2.4 0 0 0 .6-4.4 2.6 2.6 0 0 1-1.2 2.8Q2.6 -3.6 1.4 -2.6Z" fill="#E3DCCD"/><g class="a-graze"><ellipse cx="6.2" cy="-4.4" rx="1.9" ry="1.5" fill="#3B3F46"/><circle cx="6.8" cy="-4.8" r=".35" fill="#fff"/></g></g>`;
  const stork = (x: number, y: number, cls = '', flip?: boolean) =>
    `<g class="a-stork ${cls}" transform="translate(${x} ${y}) scale(${flip ? -1 : 1} 1)">` +
    `<path d="M-.8 0v-5M.8 0v-5" stroke="${K.coral}" stroke-width=".8"/><path d="M-4 -8q0-3.6 4-3.6 3 0 3.4 2.6L4.6 -6q-2 2-5.6 1.4-3-.4-3-3.4Z" fill="#FBF8F3"/>` +
    `<path d="M-4 -8q1.6 2.8 6 3.2L4.6 -6q-2 2-5.6 1.4-3-.4-3-3.4Z" fill="${K.ink}"/><g class="a-head"><path d="M1.8 -11q.4-3 1.8-4.4" stroke="#FBF8F3" stroke-width="1.6" stroke-linecap="round" fill="none"/>` +
    `<circle cx="3.8" cy="-15.6" r="1.4" fill="#FBF8F3"/><path d="M4.8 -15.8l3.6 1.2-3.6.2Z" fill="${K.coral}"/></g></g>`;
  const duck = (x: number, y: number, d: number, c: string = K.teal) =>
    `<g class="w-duck" style="--d:${d}s"><g class="a-bob"><path d="M${x - 5} ${y}q0-3.6 4.6-3.6h1.6q1.2-3.6 3.6-2.8 1.8.8 1 3l2-.2-2 1.4q.4 2.2-3.4 2.2Z" fill="#FBF8F3"/>` +
    `<path d="M${x - 5} ${y}q3 .6 7.4 .4 3.4 0 3.4-1.2-1 1.6-4.4 1.6H${x - 3}Z" fill="#E2DCCD"/><circle cx="${x + 2.2}" cy="${y - 5.6}" r="1.9" fill="${c}"/><path d="M${x + 3.6} ${y - 5.2}l2 .4-2 .6Z" fill="${K.yel}"/></g></g>`;

  return {
    snowy,
    SEASON_G,
    groundC,
    shadowAt,
    snowOn,
    snowCap,
    bld,
    roofFor,
    SKINS,
    TOPS,
    folk,
    hen,
    sheep,
    stork,
    duck,
  };
}
