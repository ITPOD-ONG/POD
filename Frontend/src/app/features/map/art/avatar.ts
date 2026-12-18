/*
 * The learner's avatar: a layered SVG rig (the prototype's shared/avatar.js, Design Lab proposal; final character art
 * pending approval). The avatar leads on the map; Podi travels alongside as companion.
 *
 * One rig, independent layers in fixed slots (back → front):
 *   shadow → hair-back → backpack → legs/bottom → shoes → arm-l → torso/top → extra (scarf, pin) →
 *   arm-r → neck → head [ears, face, eyewear] → hair-front → hat
 * All option values are whitelisted keys; colours come only from the palettes below, so no user-supplied value is
 * ever written into SVG markup.
 *
 * Only the Living Picture-Book style is ported: the prototype drew every avatar in it. Its unused soft-3D (clay) and
 * plush (image sprite) styles were removed with the migration.
 */
const SKIN: readonly string[] = ['#F3D2B5', '#E7B892', '#C98F6B', '#B27A55', '#8A5A3C', '#5E3B28'];
const HAIR_C: readonly string[] = [
  '#2A211C',
  '#5C4330',
  '#8E4A2B',
  '#D9B26A',
  '#A8A69A',
  '#127370',
];
const TOP_C: readonly string[] = [
  '#127370',
  '#FFC83D',
  '#1E2A3B',
  '#E2725B',
  '#8E7CC3',
  '#F4EFE6',
  '#4F8A5E',
];
const BOTTOM_C: readonly string[] = [
  '#1E2A3B',
  '#3F6E9E',
  '#B59B6A',
  '#3B3F46',
  '#127370',
  '#8E4A2B',
];
const HAIR = ['short', 'curly', 'long', 'bun', 'braids', 'buzz'] as const;
const TOPS = ['tee', 'hoodie', 'jacket'] as const;
const BOTTOMS = ['trousers', 'shorts', 'skirt'] as const;
const HATS = ['none', 'cap', 'headphones', 'strawhat', 'bandana'] as const;
const EYES = ['none', 'glasses', 'shades'] as const;
const EXTRAS = ['none', 'backpack', 'scarf', 'starpin'] as const;

export type Hair = (typeof HAIR)[number];
export type Top = (typeof TOPS)[number];
export type Bottom = (typeof BOTTOMS)[number];
export type Hat = (typeof HATS)[number];
export type Eyes = (typeof EYES)[number];
export type Extra = (typeof EXTRAS)[number];
/** A cleaned avatar: palette indices and whitelisted keys only. */
export type AvatarConfig = {
  skin: number;
  hair: Hair;
  hairC: number;
  top: Top;
  topC: number;
  bottom: Bottom;
  bottomC: number;
  hat: Hat;
  eyes: Eyes;
  extra: Extra;
};
/** Cosmetics that are earned through map surprises rather than available from the start. */
export const UNLOCKABLE = { strawhat: 'hat', bandana: 'hat', starpin: 'extra' } as const;

export const DEFAULT: AvatarConfig = {
  skin: 2,
  hair: 'short',
  hairC: 1,
  top: 'hoodie',
  topC: 0,
  bottom: 'trousers',
  bottomC: 0,
  hat: 'none',
  eyes: 'none',
  extra: 'backpack',
};

const pick = <T extends string>(list: readonly T[], v: unknown, d: T): T =>
  list.includes(v as T) ? (v as T) : d;
const idx = (list: readonly unknown[], v: unknown, d: number): number =>
  Number.isInteger(v) && (v as number) >= 0 && (v as number) < list.length ? (v as number) : d;
/** Whitelists every option; anything unknown falls back to the default. */
export function clean(
  c: Readonly<Partial<Record<keyof AvatarConfig, unknown>>> = {},
): AvatarConfig {
  return {
    skin: idx(SKIN, c.skin, DEFAULT.skin),
    hair: pick(HAIR, c.hair, DEFAULT.hair),
    hairC: idx(HAIR_C, c.hairC, DEFAULT.hairC),
    top: pick(TOPS, c.top, DEFAULT.top),
    topC: idx(TOP_C, c.topC, DEFAULT.topC),
    bottom: pick(BOTTOMS, c.bottom, DEFAULT.bottom),
    bottomC: idx(BOTTOM_C, c.bottomC, DEFAULT.bottomC),
    hat: pick(HATS, c.hat, 'none'),
    eyes: pick(EYES, c.eyes, 'none'),
    extra: pick(EXTRAS, c.extra, 'none'),
  };
}
const shade = (hex: string, k = -0.16): string => {
  const n = parseInt(hex.slice(1), 16),
    f = (v: number) => Math.max(0, Math.min(255, Math.round(v + (k < 0 ? v * k : (255 - v) * k))));
  return (
    '#' +
    [n >> 16, (n >> 8) & 255, n & 255]
      .map(f)
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
};
const INK = '#1E2A3B',
  TEAL = '#127370',
  YEL = '#FFC83D',
  YEL_D = '#E0A82A',
  CREAM = '#FBF8F3';

/* ------------------------------------------------------------ hair */
function hairBack(st: Hair, c: string): string {
  if (st === 'long')
    return `<path d="M17 27Q16 10 32 10T47 27V49Q47 52 44 52H20Q17 52 17 49Z" fill="${c}"/>`;
  if (st === 'bun') return `<circle cx="32" cy="9.5" r="6.2" fill="${c}"/>`;
  if (st === 'braids')
    return `<g fill="${c}">${[33, 39, 45, 51].map((y) => `<ellipse cx="17.2" cy="${y}" rx="3.1" ry="3.6"/><ellipse cx="46.8" cy="${y}" rx="3.1" ry="3.6"/>`).join('')}</g><g fill="${YEL}"><rect x="15" y="54" width="4.4" height="2.6" rx="1.3"/><rect x="44.6" y="54" width="4.4" height="2.6" rx="1.3"/></g>`;
  return '';
}
function hairFront(st: Hair, c: string): string {
  switch (st) {
    case 'curly':
      return `<g fill="${c}">${(
        [
          [19, 22, 5],
          [22, 15.5, 5.4],
          [28, 11.5, 5.6],
          [35, 11, 5.6],
          [41.5, 14, 5.4],
          [45.4, 20.5, 5],
          [25, 18, 4.2],
          [38.5, 17.5, 4.4],
          [31.5, 16.5, 4.2],
        ] as const
      )
        .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`)
        .join('')}</g>`;
    case 'long':
      return `<path d="M17.6 28Q17 11 32 11T46.4 28Q44 19 36 17.5Q30 22 18.6 26.6Z" fill="${c}"/>`;
    case 'bun':
      return `<path d="M18 26Q18.4 13 32 13T46 26Q41 18.8 32 18.8T18 26Z" fill="${c}"/>`;
    case 'braids':
      return `<path d="M17.6 28Q17.4 12 32 12T46.4 28Q43 19.5 32 19.5Q31 16.5 28 16.6Q21.5 18 17.6 28Z" fill="${c}"/>`;
    case 'buzz':
      return `<path d="M18.6 23.5Q19.4 12.4 32 12.4T45.4 23.5Q40.5 17.6 32 17.6T18.6 23.5Z" fill="${c}" opacity=".88"/>`;
    default:
      return `<path d="M17.8 27Q16.6 11 32 11.2Q46.2 11.4 46.2 25.6Q43.8 19.4 36 18.2Q27 17.6 22.4 21.6Q19.6 24 17.8 27Z" fill="${c}"/>`;
  }
}

/* ------------------------------------------------------------ hat, eyewear, extras */
function hat(k: Hat): string {
  switch (k) {
    case 'cap':
      return `<path d="M18 21.5Q18.4 8.6 32 8.6T46 21.5Z" fill="${TEAL}"/><path d="M15.5 21.2Q32 17.6 48.5 21.2Q49 24.2 46 24.2H18Q15 24.2 15.5 21.2Z" fill="${shade(TEAL)}"/><circle cx="32" cy="9.4" r="1.6" fill="${YEL}"/><path d="M26 12.4Q30 10.6 34 11.2" stroke="${YEL}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
    case 'headphones':
      return `<path d="M17.4 27Q17 8.6 32 8.6T46.6 27" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="13.4" y="22.4" width="7" height="11" rx="3.2" fill="${TEAL}"/><rect x="43.6" y="22.4" width="7" height="11" rx="3.2" fill="${TEAL}"/><rect x="15.6" y="25" width="2.6" height="5.8" rx="1.3" fill="${YEL}"/><rect x="45.8" y="25" width="2.6" height="5.8" rx="1.3" fill="${YEL}"/>`;
    case 'strawhat':
      return `<ellipse cx="32" cy="18.6" rx="23" ry="5.4" fill="#E9C873"/><path d="M21 18.6Q21 6.6 32 6.6T43 18.6Z" fill="#F0D58E"/><path d="M21.2 15.4Q32 18.2 42.8 15.4V18.4Q32 21 21.2 18.4Z" fill="${TEAL}"/><path d="M12 19.4Q32 23.4 52 19.4" stroke="#D2AE55" stroke-width="1.1" fill="none"/>`;
    case 'bandana':
      return `<path d="M18.4 20.4Q32 14 45.6 20.4L45.2 24.6Q32 19.6 18.8 24.6Z" fill="${TEAL}"/><circle cx="26" cy="20.6" r=".95" fill="${YEL}"/><circle cx="32" cy="19.2" r=".95" fill="${YEL}"/><circle cx="38" cy="20.6" r=".95" fill="${YEL}"/><path d="M45 21.6l5.6-2.4-1.4 4.4 2.4 3.6-6.4-2.4Z" fill="${shade(TEAL)}"/>`;
    default:
      return '';
  }
}
function eyewear(k: Eyes): string {
  if (k === 'glasses')
    return `<g fill="none" stroke="${INK}" stroke-width="1.4"><circle cx="26.4" cy="28.4" r="4.3"/><circle cx="37.6" cy="28.4" r="4.3"/><path d="M30.7 28.2h2.6M22.1 27.6 18.6 26.4M41.9 27.6l3.5-1.2"/></g>`;
  if (k === 'shades')
    return `<g fill="${INK}"><rect x="21.6" y="25.4" width="9.4" height="6" rx="2.8"/><rect x="33" y="25.4" width="9.4" height="6" rx="2.8"/><rect x="30.4" y="26.6" width="3.2" height="1.4"/></g><path d="M23.4 27.2h3" stroke="#fff" stroke-opacity=".5" stroke-width="1" stroke-linecap="round"/>`;
  return '';
}
function extraBack(k: Extra): string {
  return k === 'backpack'
    ? `<rect x="15" y="44" width="34" height="22" rx="7" fill="${YEL_D}"/><rect x="18" y="41.6" width="28" height="7" rx="3.5" fill="${YEL}"/>`
    : '';
}
function extraFront(k: Extra, topC: string): string {
  if (k === 'backpack')
    return `<path d="M22.6 45.4l2.6 18M41.4 45.4l-2.6 18" stroke="${YEL}" stroke-width="2.6" stroke-linecap="round"/>`;
  if (k === 'scarf')
    return `<path d="M22.4 43.4Q32 49.4 41.6 43.4L41 47.8Q32 52.6 23 47.8Z" fill="${YEL}"/><path d="M36 48.6l1.2 10.2 4 -1-1.4-10.4Z" fill="${YEL_D}"/>`;
  if (k === 'starpin')
    return `<path d="M37.4 50.2l1.3 2.7 2.9.4-2.1 2 .5 2.9-2.6-1.4-2.6 1.4.5-2.9-2.1-2 2.9-.4Z" fill="${YEL}" stroke="${topC === YEL ? INK : YEL_D}" stroke-width=".7" stroke-linejoin="round"/>`;
  return '';
}

/* ------------------------------------------------------------ clothing */
function top(st: Top, c: string): string {
  const d = shade(c),
    torso = `<path d="M20.6 51Q20.6 43 28 42.4H36Q43.4 43 43.4 51V64.6Q43.4 67 41 67H23Q20.6 67 20.6 64.6Z" fill="${c}"/>`;
  if (st === 'hoodie')
    return (
      `<path d="M23.6 43.6Q32 49.6 40.4 43.6L39 41.4H25Z" fill="${d}"/>` +
      torso +
      `<path d="M25 59.6h14v4.6Q39 66 37.4 66H26.6Q25 66 25 64.2Z" fill="${d}"/><path d="M29.4 46.8v5.6M34.6 46.8v5.6" stroke="${c === '#F4EFE6' ? INK : CREAM}" stroke-width="1.1" stroke-linecap="round"/>`
    );
  if (st === 'jacket')
    return (
      torso +
      `<path d="M28.6 42.6h6.8L34 67h-4Z" fill="${CREAM}"/><path d="M32 46v21" stroke="${d}" stroke-width="1"/><path d="M28 42.6l2.6 7.4-3.4 1.6ZM36 42.6l-2.6 7.4 3.4 1.6Z" fill="${d}"/>`
    );
  return (
    torso + `<path d="M27.6 42.6Q32 46.6 36.4 42.6" stroke="${d}" stroke-width="1.4" fill="none"/>`
  );
}
function bottom(st: Bottom, c: string, skin: string): string {
  const d = shade(c);
  if (st === 'skirt')
    return `<rect class="av-leg-l" x="25" y="66" width="6" height="19" rx="3" fill="${skin}"/><rect class="av-leg-r" x="33" y="66" width="6" height="19" rx="3" fill="${skin}"/><path d="M21.4 64H42.6L45.6 75.4Q46 77 44.4 77H19.6Q18 77 18.4 75.4Z" fill="${c}"/><path d="M26 66.4 25 76M32 66.4V76M38 66.4l1 9.6" stroke="${d}" stroke-width="1"/>`;
  if (st === 'shorts')
    return `<g class="av-leg-l"><rect x="24.6" y="64" width="7" height="22" rx="3.4" fill="${skin}"/><rect x="23.6" y="64" width="8.6" height="11" rx="3" fill="${c}"/></g><g class="av-leg-r"><rect x="32.4" y="64" width="7" height="22" rx="3.4" fill="${skin}"/><rect x="31.8" y="64" width="8.6" height="11" rx="3" fill="${c}"/></g>`;
  return `<rect class="av-leg-l" x="24.4" y="63" width="7.4" height="23" rx="3.6" fill="${c}"/><rect class="av-leg-r" x="32.2" y="63" width="7.4" height="23" rx="3.6" fill="${d}"/>`;
}

/* ------------------------------------------------------------ weather gear
 * Added on top of the learner's look; never replaces a chosen hat or extra:
 *   rain / storm → umbrella + open raincoat + rain boots; snow → beanie (only if no hat), scarf, mittens;
 *   wind → scarf with a fluttering tail. Sunny, cloudy and fog need no gear. */
let bookN = 0;
export const GEAR: Readonly<Record<string, 'rain' | 'snow' | 'wind'>> = {
  rain: 'rain',
  storm: 'rain',
  snow: 'snow',
  wind: 'wind',
};
const umbrella = (): string =>
  `<g class="av-umbrella"><path d="M45.8 63 46.4 6" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>` +
  `<path d="M22 7Q46.4 -17 70.8 7q-4.9-3.4-9.8 0-4.9-3.4-9.7 0-4.9-3.4-9.8 0-4.9-3.4-9.7 0-4.9-3.4-9.8 0Z" fill="${TEAL}"/>` +
  `<path d="M46.4 -5Q38 0 36.6 7M46.4 -5q8.4 5 9.8 12" stroke="${shade(TEAL)}" stroke-width="1.2" fill="none"/><circle cx="46.4" cy="-5.6" r="1.4" fill="${YEL}"/></g>`;
const beanie = (): string =>
  `<path d="M18.2 22.4Q18.6 9.6 32 9.6T45.8 22.4Z" fill="${YEL}"/><rect x="16.8" y="19.6" width="30.4" height="5.4" rx="2.7" fill="${TEAL}"/><circle cx="32" cy="8.8" r="3" fill="${CREAM}"/>`;
const scarf = (flutter: boolean): string =>
  `<path d="M22.4 43.4Q32 49.4 41.6 43.4L41 47.8Q32 52.6 23 47.8Z" fill="${YEL}"/><path d="M26 46.6l1.6.9M31.4 48.4h1.6M37 47.4l1.6-.8" stroke="${TEAL}" stroke-width="1.2" stroke-linecap="round"/>` +
  `<g class="${flutter ? 'av-scarf-tail' : ''}"><path d="M37 48.4${flutter ? 'l9.6 3.2 1.6-3.8-10-2.4Z' : 'l1.2 10.2 4-1-1.4-10.4Z'}" fill="${YEL_D}"/></g>`;
const raincoat = (): string =>
  `<path d="M20.4 51Q20.4 42.8 28 42.2h1.4L27.6 67.4H23Q20.4 67.4 20.4 64.6Z" fill="${YEL}"/><path d="M43.6 51Q43.6 42.8 36 42.2h-1.4l1.8 25.2H41q2.6 0 2.6-2.8Z" fill="${YEL}"/><path d="M27.6 67.4 29.4 42.2M36.4 67.4 34.6 42.2" stroke="${YEL_D}" stroke-width=".9"/>`;

/** Back view hair: covers most of the head; style-specific shapes on top. */
function hairBackView(st: Hair, c: string): string {
  const cover = `<path d="M17.6 26Q17.6 11 32 11T46.4 26V30Q46.4 37.4 39.6 39.4H24.4Q17.6 37.4 17.6 30Z" fill="${c}"${st === 'buzz' ? ' opacity=".8"' : ''}/>`;
  if (st === 'curly')
    return (
      cover +
      `<g fill="${c}">${(
        [
          [19, 22, 5],
          [22.5, 15, 5.4],
          [29, 11.6, 5.6],
          [36, 11.6, 5.6],
          [42, 15, 5.4],
          [45.4, 22, 5],
          [20, 30, 4.6],
          [44, 30, 4.6],
          [26, 35, 4.4],
          [38, 35, 4.4],
          [32, 36, 4.4],
        ] as const
      )
        .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`)
        .join('')}</g>`
    );
  if (st === 'long')
    return `<path d="M17 27Q16 10 32 10T47 27V50Q47 53 44 53H20Q17 53 17 50Z" fill="${c}"/>`;
  if (st === 'bun') return cover + `<circle cx="32" cy="10" r="6.2" fill="${c}"/>`;
  if (st === 'braids') return cover + hairBack('braids', c);
  return cover;
}
function hatBack(k: Hat): string {
  if (k === 'cap')
    return `<path d="M18 21.5Q18.4 8.6 32 8.6T46 21.5Z" fill="${TEAL}"/><path d="M27 21.4h10v2.6H27Z" fill="${shade(TEAL)}"/>`;
  if (k === 'bandana')
    return `<path d="M18.4 20.4Q32 14 45.6 20.4L45.2 24.6Q32 19.6 18.8 24.6Z" fill="${TEAL}"/><path d="M29 22l3 2.6 3-2.6-.6 6.4-2.4-2-2.4 2Z" fill="${shade(TEAL)}"/>`;
  return hat(k);
}

const at = (list: readonly string[], i: number): string => list[i] ?? '';

export type AvatarRenderOptions = {
  size?: number;
  anim?: string;
  view?: 'back';
  bust?: boolean;
  weather?: string;
  label?: string;
  cls?: string;
};

export function render(cfg: AvatarConfig, o: AvatarRenderOptions = {}): string {
  const c = clean(cfg),
    skin = at(SKIN, c.skin),
    skinD = shade(skin, -0.12),
    hc = at(HAIR_C, c.hairC),
    tc = at(TOP_C, c.topC),
    bc = at(BOTTOM_C, c.bottomC);
  const size = o.size || 72,
    anim = o.anim || 'idle',
    back = o.view === 'back',
    gear = o.bust ? null : (o.weather !== undefined ? GEAR[o.weather] : undefined) || null;
  // Living Picture-Book: two-tone flat. One crisp shade tone on the side away from the top-left light, clipped to the
  // head and torso silhouettes; works over every colour option.
  const bid = `ab${++bookN}`;
  const bookTorso = `<path clip-path="url(#${bid}t)" d="M35.4 38H50V70H35.4ZM18 61.6H50V70H18Z" fill="#1E2A3B" opacity=".17"/>`;
  const bookHead = `<path clip-path="url(#${bid}h)" fill-rule="evenodd" d="M0 0H64V60H0ZM44.4 23A15.4 15.4 0 1 0 13.6 23A15.4 15.4 0 1 0 44.4 23Z" fill="#1E2A3B" opacity=".15"/>`;
  const TORSO =
    'M20.6 51Q20.6 43 28 42.4H36Q43.4 43 43.4 51V64.6Q43.4 67 41 67H23Q20.6 67 20.6 64.6Z';
  const vb = o.bust ? '8 4 48 48' : '0 0 64 96';
  const a11y = o.label
    ? `role="img" aria-label="${o.label.replace(/[&<>"']/g, '')}"`
    : 'aria-hidden="true"';
  const sleeveC = gear === 'rain' ? YEL : c.top === 'tee' ? tc : shade(tc, -0.06),
    handC = gear === 'snow' ? TEAL : skin;
  const arm = (side: 'l' | 'r') => {
    const x = side === 'l' ? 15.4 : 42.6,
      tee = c.top === 'tee' && gear !== 'rain';
    return (
      `<g class="av-arm-${side}"><rect x="${x}" y="44.6" width="6" height="${tee ? 8 : 18}" rx="3" fill="${sleeveC}"/>` +
      (tee
        ? `<rect x="${x + 0.4}" y="50" width="5.2" height="12.4" rx="2.6" fill="${skin}"/>`
        : '') +
      `<circle cx="${x + 3}" cy="63.4" r="3.2" fill="${handC}"/></g>`
    );
  };
  const shoeC = gear === 'rain' ? YEL_D : gear === 'snow' ? '#8E4A2B' : INK;
  const legs = `<g class="av-legs">${bottom(c.bottom, bc, skin)}<rect class="av-shoe-l" x="22.6" y="83.4" width="10" height="5.2" rx="2.6" fill="${shoeC}"/><rect class="av-shoe-r" x="31.4" y="83.4" width="10" height="5.2" rx="2.6" fill="${shoeC}"/></g>`;
  const neck = `<rect x="29" y="37.4" width="6" height="6.4" rx="2.4" fill="${skinD}"/>`;
  const ears = `<circle cx="17.8" cy="28.4" r="3" fill="${skinD}"/><circle cx="46.2" cy="28.4" r="3" fill="${skinD}"/>`;
  const headGear = gear === 'snow' && c.hat === 'none' ? beanie() : '';
  const neckGear =
    (gear === 'snow' || gear === 'wind') && c.extra !== 'scarf' ? scarf(gear === 'wind') : '';
  let inner: string;
  if (back) {
    const torso =
      `<path d="M20.6 51Q20.6 43 28 42.4H36Q43.4 43 43.4 51V64.6Q43.4 67 41 67H23Q20.6 67 20.6 64.6Z" fill="${gear === 'rain' ? YEL : tc}"/>` +
      (c.top === 'hoodie' && gear !== 'rain'
        ? `<path d="M23 44Q32 39.6 41 44Q41 52.4 32 53.4Q23 52.4 23 44Z" fill="${shade(tc)}"/>`
        : '') +
      (gear === 'rain'
        ? `<path d="M23 44Q32 39.6 41 44Q41 52.4 32 53.4Q23 52.4 23 44Z" fill="${YEL_D}"/>`
        : '');
    const pack =
      c.extra === 'backpack'
        ? `<rect x="20.6" y="45" width="22.8" height="20" rx="6" fill="${YEL_D}"/><rect x="23.4" y="47.4" width="17.2" height="7" rx="3" fill="${YEL}"/><rect x="26" y="57.6" width="12" height="5" rx="2" fill="${shade(YEL_D)}"/>`
        : '';
    inner =
      legs +
      `<g class="av-body">${arm('l')}${arm('r')}${torso}${bookTorso}${pack}${neckGear}${neck}` +
      `<g class="av-head">${ears}<circle cx="32" cy="26" r="14.4" fill="${skin}"/>${hairBackView(c.hair, hc)}` +
      `${hatBack(c.hat)}${headGear}${bookHead}</g></g>`;
  } else {
    const hb = hairBack(c.hair, hc);
    inner =
      hb +
      extraBack(c.extra) +
      legs +
      `<g class="av-body">${arm('l')}${top(c.top, tc)}${gear === 'rain' ? raincoat() : ''}${bookTorso}${extraFront(c.extra, tc)}${neckGear}${arm('r')}` +
      neck +
      `<g class="av-head">${ears}<circle cx="32" cy="26" r="14.4" fill="${skin}"/>` +
      `<g class="av-eyes"><ellipse cx="26.4" cy="28.4" rx="1.9" ry="2.3" fill="${INK}"/><ellipse cx="37.6" cy="28.4" rx="1.9" ry="2.3" fill="${INK}"/><circle cx="27" cy="27.6" r=".65" fill="#fff"/><circle cx="38.2" cy="27.6" r=".65" fill="#fff"/></g>` +
      `<circle cx="23.2" cy="32.6" r="2.3" fill="#E2725B" opacity=".22"/><circle cx="40.8" cy="32.6" r="2.3" fill="#E2725B" opacity=".22"/>` +
      `<path d="M29 33.4Q32 36 35 33.4" stroke="${INK}" stroke-width="1.4" fill="none" stroke-linecap="round"/>` +
      eyewear(c.eyes) +
      hairFront(c.hair, hc) +
      hat(c.hat) +
      headGear +
      bookHead +
      `</g></g>`;
  }
  return (
    `<svg class="avatar avatar-anim-${anim}${o.bust ? ' avatar-bust' : ''}${back ? ' avatar-back' : ''} ${o.cls || ''}" viewBox="${vb}" width="${size}" height="${o.bust ? size : Math.round(size * 1.5)}" ${a11y} focusable="false">` +
    `<defs><clipPath id="${bid}h"><circle cx="32" cy="26" r="14.4"/><path d="M17.6 26Q17.6 11 32 11T46.4 26V39H17.6Z"/></clipPath><clipPath id="${bid}t"><path d="${TORSO}"/></clipPath></defs>` +
    (o.bust
      ? ''
      : `<ellipse class="av-shadow" cx="32" cy="91" rx="14" ry="3.4" fill="rgba(30,42,59,.18)"/>`) +
    `<g class="av-all">${inner}</g>${gear === 'rain' ? umbrella() : ''}</svg>`
  );
}

/** Every option, in the studio's order. */
export const OPTIONS = {
  skin: SKIN,
  hairC: HAIR_C,
  topC: TOP_C,
  bottomC: BOTTOM_C,
  hair: HAIR,
  top: TOPS,
  bottom: BOTTOMS,
  hat: HATS,
  eyes: EYES,
  extra: EXTRAS,
} as const;

/** Whether `v` is a cosmetic still to be found on the map (the studio shows it locked). */
export function isLocked(v: string | number, owned: ReadonlySet<string>): boolean {
  return Object.hasOwn(UNLOCKABLE, v) && !owned.has(String(v));
}

/**
 * The studio's shuffle (book.js rand()): any look, colour and clothes, and only the hats and extras the learner owns
 * or that need no finding. `random` returns [0, 1), called once per option in the prototype's order.
 */
export function randomLook(owned: ReadonlySet<string>, random: () => number): AvatarConfig {
  const r = (l: number) => Math.floor(random() * l),
    free = <T extends string>(l: readonly T[]) => l.filter((v) => !isLocked(v, owned)),
    hats = free(HATS),
    extras = free(EXTRAS);
  return clean({
    skin: r(SKIN.length),
    hair: HAIR[r(HAIR.length)],
    hairC: r(HAIR_C.length),
    top: TOPS[r(3)],
    topC: r(TOP_C.length),
    bottom: BOTTOMS[r(3)],
    bottomC: r(BOTTOM_C.length),
    hat: hats[r(hats.length)],
    eyes: EYES[r(3)],
    extra: extras[r(extras.length)],
  });
}
