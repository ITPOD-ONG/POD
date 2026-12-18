import type { Point } from '../../../core/domain/map/geometry';
import type { RegionInfo } from '../../../core/domain/map/map-progress';
import type { MedalTier } from '../../../core/domain/map/map-progress';
import type { Phase, WeatherSnapshot } from '../../../core/domain/map/weather';
import { render as renderAvatar, type AvatarConfig } from '../art/avatar';
import { gameCoreIcon } from '../art/core-icons';
import { render as renderDragon } from '../art/dragon';
import { esc } from '../art/escape';
import { icon } from '../art/icons';
import type { MapCopyKey } from '../map.i18n';
import type { RegionId } from '../../../core/domain/map/world-map';
import { rd } from '../art/draw-kit';
import { K } from './palette';
import type { FolkOptions, SceneKit } from './scene-kit';

/*
 * The scene of the bridge cinematic ("The bridge", Living Picture-Book; the prototype's features/bridge-cinematic.js
 * cineScene() and cineFg()), verbatim: layered 2D planes, the town on the far bank drawn with the same map rig at 2.4×
 * (so the map and the film are one world), fog flats that slide apart, the river and the bridge in perspective
 * (plank 0 is the golden keystone), the near bank, and storks and a flock that lift off. Weather and season apply.
 */

type Deps = Readonly<{
  kit: Pick<SceneKit, 'TOPS' | 'bld' | 'duck' | 'folk'>;
  poplar: (at: Point, i: number) => string;
  tower: (open: boolean, at?: Point) => string;
  treeArt: (
    p: Readonly<{ x: number; y: number; s: number }>,
    i: number,
    R: Record<RegionId, RegionInfo>,
  ) => string;
  flowerColours: readonly string[];
}>;

const n = (v: number): string => String(v);
const at = <T>(list: readonly T[], i: number): T => {
  const v = list[i % list.length];
  if (v === undefined) throw new Error('cinematic: empty list');
  return v;
};

export function createCinematicScene({ kit, poplar, tower, treeArt, flowerColours }: Deps) {
  const { TOPS, bld, duck, folk } = kit;
  /** Number the windows of a scene so they light up one after another. */
  const seqWindows = (svg: string, start = 0): string => {
    let i = start;
    return svg.replace(/class="w-win"/g, () => `class="c-win" style="--i:${n(i++)}"`);
  };
  const layer = (cls: string, k: number, inner: string, extra = ''): string =>
    `<svg class="cl ${cls}" style="--k:${n(k)}" viewBox="0 0 900 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false"${extra}>${inner}</svg>`;

  /** The scene's planes: [the planes under the characters, the glow and flock above them]. */
  function cineScene(wx: WeatherSnapshot, R: Record<RegionId, RegionInfo>): [string, string] {
    const snow = wx.condition === 'snow',
      winter = wx.season === 'winter' || snow;
    const hill = (x0: number, x1: number, top: number, lit: string, sh: string): string => {
      const xc = (x0 + x1) / 2;
      return `<path d="M${n(x0)} 344Q${n(xc)} ${n(top)} ${n(x1)} 344Z" fill="${sh}"/><path d="M${n(x0)} 344Q${n(xc - (x1 - x0) * 0.08)} ${n(top + 6)} ${n(xc + (x1 - x0) * 0.12)} ${n(rd((top + 344) / 2 - 6))}Q${n(xc - (x1 - x0) * 0.04)} 300 ${n(xc + (x1 - x0) * 0.02)} 344Z" fill="${lit}"/>`;
    };
    const far = layer(
      'cl-far',
      0.1,
      `<g class="k-hills">${hill(-120, 360, 150, 'var(--h1)', 'var(--h1s)')}${hill(520, 1020, 140, 'var(--h1)', 'var(--h1s)')}${hill(200, 700, 196, 'var(--h2)', 'var(--h2s)')}</g>` +
        (
          [
            [96, 318],
            [130, 322],
            [770, 320],
            [812, 316],
          ] as const
        )
          .map(
            ([x, y], i) =>
              `<g transform="translate(${n(x)} ${n(y)}) scale(1.6)">${poplar([0, 0], i)}</g>`,
          )
          .join(''),
    );
    // Town on the far bank, drawn with the same map rig at 2.4× so the map and the film are one world.
    const bunting =
      `<g class="c-bunting"><path d="M-62 -26Q-30 -16 0 -24T58 -26" fill="none" stroke="${K.ink}" stroke-width=".5"/>` +
      Array.from({ length: 11 }, (_, i) => {
        const t = i / 10,
          x = -60 + t * 116,
          y = -25 + Math.sin(t * Math.PI) * 4.6;
        return `<path style="--i:${n(i)}" d="M${n(rd(x - 2.4))} ${n(rd(y))}h4.8l-2.4 4.4Z" fill="${at([K.yel, K.coral, K.teal, K.cream], i)}"/>`;
      }).join('') +
      `</g>`;
    const people: readonly (readonly [number, number, FolkOptions])[] = [
      [-46, 3, { skin: 0, top: at(TOPS, 4), hat: 'chef', apron: '#fff' }],
      [-28, 5, { skin: 3, top: at(TOPS, 2), kid: true, act: 'hop' }],
      [34, 4, { skin: 2, top: at(TOPS, 5), hat: 'kerchief', hatC: K.yel, dress: true, flip: true }],
      [50, 2, { skin: 4, top: at(TOPS, 0), hat: 'cap', hatC: K.yel, flip: true }],
      [64, 5, { skin: 1, top: at(TOPS, 1), kid: true, flip: true, bun: true, dress: true }],
    ];
    const welcome = people
      .map(
        ([x, y, o], i) =>
          `<g class="c-welcome" style="--i:${n(i)}">${folk(x, y, { act: o.act ?? 'wave', d: -i * 0.3, ...o })}</g>`,
      )
      .join('');
    let town =
      bld(-86, -4, { w: 24, h: 12, roof: [K.terra, K.terraS], chimney: true, smoke: false }) +
      bld(-60, -6, { w: 22, h: 17, roof: [K.yel, K.yelS] }) +
      bld(48, -6, {
        w: 24,
        h: 15,
        roof: [K.tealL, K.tealS],
        chimney: true,
        smoke: false,
        extra: winter
          ? ''
          : `<g class="c-nest"><path d="M50 -38h10l-1.4 2.6h-7.2Z" fill="${K.wood}"/></g>`,
      }) +
      bld(78, -3, { w: 26, h: 12, roof: [K.coral, K.terraS] }) +
      tower(true, [-4, 0]) +
      bld(-34, 0, {
        w: 26,
        h: 13,
        roof: [K.ochre, K.ochreS],
        boxes: true,
        extra:
          `<path d="M-46 -8h24l-1.4 4h-21.2Z" fill="${K.cream}"/>` +
          [0, 1, 2]
            .map((i) => `<path d="M${n(-46 + i * 8)} -8h4l-.4 4h-4Z" fill="${K.coral}"/>`)
            .join(''),
      }) +
      bld(24, 1, { w: 24, h: 15, roof: [K.terra, K.terraS], boxes: true }) +
      bunting +
      welcome;
    town = seqWindows(town);
    const lampsT = (
      [
        [-58, 4],
        [10, 5],
        [72, 4],
      ] as const
    )
      .map(
        ([x, y], i) =>
          `<g transform="translate(${n(x)} ${n(y)})"><path d="M0 0v-12" stroke="${K.ink}" stroke-width="1"/><rect class="c-lamp" style="--i:${n(i + 3)}" x="-1.6" y="-14.6" width="3.2" height="3" rx=".8"/></g>`,
      )
      .join('');
    const townL = layer(
      'cl-town',
      0.3,
      `<path d="M180 334Q450 312 720 334V352H180Z" fill="var(--bank)"/><path d="M180 344Q450 330 720 344V352H180Z" fill="var(--banks)"/>` +
        (
          [
            [214, 330, 1.7],
            [252, 334, 1.3],
            [662, 332, 1.6],
            [700, 334, 1.2],
          ] as const
        )
          .map(
            ([x, y, s], i) =>
              `<g transform="translate(${n(x)} ${n(y)}) scale(${n(s)})">${treeArt({ x: 0, y: 0, s: 0.7 + (i % 2) * 0.2 }, i, R).replace(/class="w-tree[^"]*"/, 'class="c-tree"')}</g>`,
          )
          .join('') +
        `<g transform="translate(450 334) scale(2.4)">${town}${lampsT}</g>`,
    );
    // Glow for windows and lamps: same plane and motion as the town, above the night tint.
    const glowT = layer(
      'cl-town cl-glow',
      0.3,
      `<g transform="translate(450 334) scale(2.4)">` +
        (town.match(/<rect class="c-win" style="--i:\d+" x="[-\d.]+" y="[-\d.]+"/g) ?? [])
          .map((m) => {
            const [, i = '', x = '', y = ''] =
              /--i:(\d+)" x="([-\d.]+)" y="([-\d.]+)"/.exec(m) ?? [];
            return `<circle class="c-glow" style="--i:${i}" cx="${n(rd(+x + 2.1))}" cy="${n(rd(+y + 2.1))}" r="7" fill="url(#c-glow)"/>`;
          })
          .join('') +
        `</g><defs><radialGradient id="c-glow"><stop offset="0" stop-color="#FFD873" stop-opacity=".8"/><stop offset="1" stop-color="#FFD873" stop-opacity="0"/></radialGradient></defs>`,
    );
    // Fog flats: picture-book clouds that slide apart.
    const cloud = (x: number, y: number, s: number, dir: number): string =>
      `<g class="c-fogflat" style="--dir:${n(dir)}"><g transform="translate(${n(x)} ${n(y)}) scale(${n(s)})"><path d="M-60 20a22 22 0 0 1 14-34 30 30 0 0 1 54-10 24 24 0 0 1 42 12 18 18 0 0 1 10 32Z" fill="#E6E2D8"/>` +
      `<path d="M-60 14a22 22 0 0 1 14-34 30 30 0 0 1 54-10 24 24 0 0 1 42 12 18 18 0 0 1 10 32Z" fill="${K.cream}"/></g></g>`;
    const fogL = layer(
      'cl-fog',
      0.32,
      cloud(330, 270, 1.9, -1) +
        cloud(560, 250, 1.7, 1) +
        cloud(450, 300, 2.2, -1) +
        cloud(250, 300, 1.4, -1) +
        cloud(660, 300, 1.5, 1) +
        cloud(450, 200, 1.4, 1),
    );
    // River and the bridge in perspective; plank 0 is the far (keystone) end.
    let planks = '';
    for (let k = 0; k <= 12; k++) {
      const f0 = Math.pow(k / 13, 1.5),
        f1 = Math.pow((k + 0.78) / 13, 1.5),
        y0 = 338 + f0 * 262,
        y1 = 338 + f1 * 262,
        xl0 = 428 - f0 * 150,
        xr0 = 472 + f0 * 150,
        xl1 = 428 - f1 * 150,
        xr1 = 472 + f1 * 150;
      const key = k === 0,
        lit = key ? K.yel : k % 2 ? '#CCA26A' : K.wood,
        sh = key ? K.yelS : K.woodS,
        th = rd(1.2 + f1 * 7);
      planks += `<g class="c-plank${key ? ' c-key' : ''}" style="--i:${n(k)}"><path d="M${n(rd(xl0))} ${n(rd(y0))}H${n(rd(xr0))}L${n(rd(xr1))} ${n(rd(y1))}H${n(rd(xl1))}Z" fill="${lit}"/><path d="M${n(rd(xl1))} ${n(rd(y1))}H${n(rd(xr1))}v${n(th)}H${n(rd(xl1))}Z" fill="${sh}"/></g>`;
    }
    const posts = [0, 3, 6, 9, 12]
      .map((k) => {
        const f = Math.pow(k / 13, 1.5),
          y = 338 + f * 262,
          xl = 428 - f * 150,
          xr = 472 + f * 150,
          h = 8 + f * 46,
          w = rd(2 + f * 7);
        return `<rect x="${n(rd(xl - w))}" y="${n(rd(y - h))}" width="${n(w)}" height="${n(rd(h))}" rx="${n(w / 2)}" fill="${K.tealS}"/><rect x="${n(rd(xr))}" y="${n(rd(y - h))}" width="${n(w)}" height="${n(rd(h))}" rx="${n(w / 2)}" fill="${K.teal}"/>`;
      })
      .join('');
    const rails = `<path d="M427 ${n(338 - 8)}Q350 420 270 ${n(600 - 52)}" stroke="${K.tealS}" stroke-width="3" fill="none"/><path d="M473 ${n(338 - 8)}Q550 420 630 ${n(600 - 52)}" stroke="${K.teal}" stroke-width="3" fill="none"/>`;
    const river = layer(
      'cl-river',
      0.55,
      `<path d="M0 334Q450 322 900 334V600H0Z" fill="var(--water)"/><path d="M0 334Q450 322 900 334V350Q450 338 0 350Z" fill="var(--waterl)"/>` +
        (
          [
            [372, 9],
            [420, 11],
            [480, 7.5],
            [540, 10],
          ] as const
        )
          .map(
            ([y, sp], i) =>
              `<path class="w-flow c-shine" d="M-20 ${n(y)}q60-6 120 0t120 0 120 0 120 0 120 0 120 0 120 0 120 0" style="--sp:${n(sp)}s;--d:${n(-i * 2)}s"/>`,
          )
          .join('') +
        `<path d="M424 338L268 600H632L476 338Z" fill="${K.ink}" opacity=".14" transform="translate(14 6)"/>${planks}${posts}${rails}` +
        `<g class="c-dust">${(
          [
            [-1, 0],
            [1, 0],
            [-1.6, -1],
            [1.6, -1],
          ] as const
        )
          .map(
            ([dx, dy], i) =>
              `<circle style="--dx:${n(dx)};--dy:${n(dy)}" cx="${n(450 + dx * 18)}" cy="${n(344 + dy * 4)}" r="${n(5 - (i % 2))}" fill="${K.cream}"/>`,
          )
          .join('')}</g>` +
        `<g class="c-ducks">${duck(220, 470, 0)}${duck(204, 480, -1, K.yelS)}</g>`,
    );
    // Near bank: the bridgehead with grass, flowers and two lamp posts; it passes below camera as we cross.
    const near = layer(
      'cl-near',
      0.85,
      `<path d="M0 640V500Q180 466 300 476H600Q720 466 900 500V640Z" fill="var(--grass)"/><path d="M0 640V520Q180 492 300 500H600Q720 492 900 520V640Z" fill="var(--grasss)"/>` +
        `<path d="M300 476H600L700 640H200Z" fill="#EADBB4"/><path d="M308 478H592L680 640H220Z" fill="#F4EBD0"/>` +
        (winter
          ? ''
          : (
              [
                [120, 540],
                [170, 580],
                [70, 600],
                [760, 556],
                [820, 590],
                [700, 600],
              ] as const
            )
              .map(
                ([x, y], i) =>
                  `<g class="c-flower" style="--d:${n(-i * 0.4)}s"><path d="M${n(x)} ${n(y + 12)}v-10" stroke="${K.leafS}" stroke-width="2"/>${(
                    [
                      [-5, 0],
                      [5, 0],
                      [0, -5],
                    ] as const
                  )
                    .map(
                      ([dx, dy]) =>
                        `<circle cx="${n(x + dx)}" cy="${n(y + dy)}" r="4.6" fill="${at(flowerColours, i)}"/>`,
                    )
                    .join('')}<circle cx="${n(x)}" cy="${n(y - 1)}" r="2.4" fill="${K.yelS}"/></g>`,
              )
              .join('')) +
        (
          [
            [40, 512],
            [860, 516],
          ] as const
        )
          .map(
            ([x, y], i) =>
              `<g class="w-sway" style="--d:${n(-i)}s">${[-8, 0, 8].map((dx) => `<path d="M${n(x)} ${n(y)}q${n(dx)} -22 ${n(dx * 1.8)} -44" stroke="var(--reed)" stroke-width="4" fill="none" stroke-linecap="round"/>`).join('')}</g>`,
          )
          .join('') +
        (
          [
            [292, 480],
            [608, 480],
          ] as const
        )
          .map(
            ([x, y], i) =>
              `<g><path d="M${n(x)} ${n(y)}v-60" stroke="${K.ink}" stroke-width="5" stroke-linecap="round"/><path d="M${n(x - 9)} ${n(y - 60)}h18l-4-10h-10Z" fill="${K.ink}"/><rect class="c-lamp" style="--i:${n(i)}" x="${n(x - 6)}" y="${n(y - 58)}" width="12" height="9" rx="2"/></g>`,
          )
          .join(''),
    );
    // Storks and a flock lift off from the town once the fog parts.
    const flock =
      `<div class="c-flock" aria-hidden="true">${[0, 1]
        .map(
          (i) =>
            `<svg class="c-flystork" style="--i:${n(i)}" viewBox="-14 -12 28 20"><path class="c-wing" d="M-2 -2Q-8 -10 -13 -6Q-8 -3 -2 0Z" fill="#FBF8F3"/><path d="M-12 -6.4l-1.6 1.6 3 .2Z" fill="${K.ink}"/>` +
            `<path d="M-6 0q6-3 12 0-6 2-12 0Z" fill="#FBF8F3"/><path d="M6 -.4q3-1 5-.6l3 .4-3 .6" stroke="${K.coral}" stroke-width="1" fill="none"/><path d="M-6 .4l-5 2M-6 .6l-5 2.6" stroke="${K.coral}" stroke-width=".8"/>` +
            `<path class="c-wing" d="M-2 -2Q4 -10 10 -8Q5 -3 -2 0Z" fill="${K.ink}"/></svg>`,
        )
        .join('')}` +
      [0, 1, 2, 3]
        .map(
          (i) =>
            `<svg class="c-flybird" style="--i:${n(i)}" viewBox="0 0 20 8"><path d="M1 6q4-6 9 0 5-6 9 0" stroke="${K.ink}" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`,
        )
        .join('') +
      `</div>`;
    return [far + townL + fogL + river + near, glowT + flock];
  }

  return { cineScene };
}

/** Out-of-focus framing in the very front: two-tone leaves in the lower corners (no blur filters). */
export const cineFg = (): string =>
  `<div class="cl cl-fg" style="--k:1.3" aria-hidden="true">` +
  `<svg class="fg-l" viewBox="0 0 200 200"><path d="M-20 210Q10 90 90 40Q60 120 70 210Z" fill="var(--fg)"/><path d="M-20 210Q40 120 150 96Q90 150 100 210Z" fill="var(--fgs)"/><path d="M-20 210Q0 150 40 110Q30 160 40 210Z" fill="var(--fg)"/></svg>` +
  `<svg class="fg-r" viewBox="0 0 200 200"><path d="M220 210Q190 90 110 40Q140 120 130 210Z" fill="var(--fgs)"/><path d="M220 210Q160 120 50 96Q110 150 100 210Z" fill="var(--fg)"/></svg></div>`;

export type CineState = Readonly<{ id: 'bridge'; shot: 'a' | 'b'; end: boolean }>;

export type CinematicView = Readonly<{
  cine: CineState;
  wx: WeatherSnapshot;
  time: Phase;
  /** The characters' weather gear. */
  gear: string;
  avatar: AvatarConfig;
  /** The form of Podi the learner has seen. */
  podiStage: number;
  tier: MedalTier | null;
  reduced: boolean;
  /** The planes from cineScene(). */
  scene: readonly [string, string];
  t: (key: MapCopyKey, ...args: (string | number)[]) => string;
}>;

/** The bridge cinematic's markup (bridge-cinematic.js cineHTML()): sky, the camera's planes, the characters, the title. */
export function cinematicHTML(v: CinematicView): string {
  const { cine: c, wx, time: tm, gear: g, t } = v;
  const tier = v.tier
    ? t(v.tier === 'gold' ? 'tierGold' : v.tier === 'silver' ? 'tierSilver' : 'tierBronze')
    : null;
  const wxLayer =
    (wx.condition === 'rain' || wx.condition === 'storm'
      ? `<div class="w-rain"><i></i><i></i></div>`
      : '') +
    (wx.condition === 'snow' ? `<div class="w-snow"><i></i><i></i></div>` : '') +
    (wx.condition === 'fog' ? `<div class="w-fogbands"><i></i><i></i><i></i></div>` : '') +
    (wx.condition === 'storm' ? `<div class="w-stormglow"></div>` : '');
  const clouds = (
    [
      [8, 60, -10],
      [18, 80, -40],
      [4, 70, -25],
    ] as const
  )
    .slice(0, wx.condition === 'sunny' ? 1 : 3)
    .map(
      ([top, dur, d]) =>
        `<span class="w-cloud-track" style="top:${n(top)}%;--dur:${n(dur)}s;--d:${n(d)}s"><span class="c-cloud"></span></span>`,
    )
    .join('');
  const confetti = Array.from(
    { length: 18 },
    (_, i) =>
      `<i style="--x:${n((i * 37 + 11) % 100)}%;--d:${(i * 0.17).toFixed(2)}s;--r:${n((i * 47) % 360)}deg;--c:${at([K.yel, K.coral, K.teal, K.cream, K.lilac], i)}"></i>`,
  ).join('');
  const motes = Array.from(
    { length: 10 },
    (_, i) =>
      `<i style="--x:${n((i * 29 + 7) % 96)}%;--y:${n(38 + ((i * 17) % 44))}%;--d:${(-i * 0.9).toFixed(1)}s;--s:${(0.7 + (i % 3) * 0.3).toFixed(1)}"></i>`,
  ).join('');
  const [scene, glow] = v.scene;
  const podi = (o: { anim?: string; mood?: string; size: number; view?: 'back' }) =>
    renderDragon({ stage: v.podiStage, ...o });
  return (
    `<section class="w-cine is-book${c.end ? ' is-end' : ''}${v.reduced ? ' is-static' : ''}" data-shot="${c.shot}" data-time="${tm}" data-wx="${wx.condition}" data-season="${wx.season}" role="dialog" aria-modal="true" aria-labelledby="cine-title" aria-describedby="cine-desc">` +
    `<div class="c-sky" aria-hidden="true"><span class="c-sun"></span>${tm === 'night' ? '<span class="c-stars"></span>' : ''}${clouds}</div>` +
    `<div class="c-world"><div class="c-cam">${scene}` +
    `<div class="cl cl-chars" style="--k:1" aria-hidden="true"><span class="c-av">${renderAvatar(v.avatar, { view: 'back', weather: g, size: 120, anim: 'idle' })}</span>` +
    `<span class="c-podi c-podi-back">${podi({ view: 'back', size: 140 })}</span><span class="c-podi c-podi-turn">${podi({ anim: 'point', mood: 'happy', size: 140 })}</span></div>` +
    `<div class="cl cl-hero" aria-hidden="true"><span class="c-av">${renderAvatar(v.avatar, { weather: g, size: 130, anim: 'wave' })}</span><span class="c-podi">${podi({ anim: 'celebrate', mood: 'happy', size: 160 })}</span></div>` +
    cineFg() +
    `<div class="c-tint" aria-hidden="true"></div>${glow}</div></div>` +
    `<div class="c-wx" aria-hidden="true">${wxLayer}</div><div class="c-shade" aria-hidden="true"></div><div class="c-confetti" aria-hidden="true">${confetti}</div><div class="c-motes" aria-hidden="true">${motes}</div>` +
    `<div class="c-bars" aria-hidden="true"><i></i><i></i></div>` +
    `<div class="w-cine-title"><p class="w-cine-kicker">${t('cineChapter')}</p><h2 id="cine-title" tabindex="-1">${t('r_town')}</h2><p class="w-cine-sub">${t('cineSub')}</p>` +
    `<ul class="w-cine-chips"><li>${icon('check')}${t('achBridge')}</li>${tier ? `<li>${icon('sparkle')}${esc(t('achTest', tier))}</li>` : ''}<li>${icon('pin')}${t('achRegion', t('r_town'))}</li></ul>` +
    `<button type="button" class="btn btn-primary w-cine-continue" data-action="close">${t('cineContinue')}${gameCoreIcon('arrow')}</button></div>` +
    `<p id="cine-desc" class="sr-only">${esc(t('cineDesc'))}</p>` +
    `<button type="button" class="w-cine-skip" data-action="cineskip">${t('skip')}${icon('arrow')}</button></section>`
  );
}
