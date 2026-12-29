/*
 * The drawing kit of the lesson's village (Phase 10.1): the people, houses, trees and small things that the
 * situations in village-scenes.ts are put together from. Original vector drawings in the map's own picture-book
 * language (ART_BIBLE.md): flat two-tone shapes, one light from the top-left, no outlines, the map's palette (K).
 *
 * Everything here returns markup without scripts or outside references, drawn in a 320 × 240 scene. People stand
 * with their feet at the point they are given. The same few people, houses and places come back in every scene, so
 * that the village is one place and no single picture can be learned instead of the word.
 *
 * Movement is only named here (a class on the group that may move: cs-wave, cs-sway, cs-smoke, cs-drift, cs-bob);
 * the lesson's stylesheet moves it, and only in the one large scene of a step, never under calm or reduced motion.
 */
import { rd } from '../../art/draw-kit';
import { K, type Pair } from '../../scene/palette';

const n = (v: number): string => String(rd(v));
const INK = K.ink;

/* ------------------------------------------------------------------ people ------------------------------------ */

export type HairStyle = 'short' | 'braids' | 'curly' | 'bob' | 'bun';
export type Person = Readonly<{
  skin: string;
  hair: string;
  style: HairStyle;
  top: Pair;
  /** Trousers or shorts: the legs' colour. A skirt: its colour, over bare legs. */
  bottom: string;
  skirt?: boolean;
  shorts?: boolean;
  shoes: string;
  /** Short sleeves: the forearms are bare. */
  tee?: boolean;
}>;

/** The children of the village. They are the same in every scene. */
export const ANA: Person = {
  skin: '#E2B38E',
  hair: '#3B2A22',
  style: 'braids',
  top: [K.yel, K.yelS],
  bottom: K.teal,
  skirt: true,
  shoes: K.terra,
  tee: true,
};
export const MIHAI: Person = {
  skin: '#F1CFB1',
  hair: '#9A5F33',
  style: 'short',
  top: [K.coral, K.terraS],
  bottom: '#2C3A50',
  shorts: true,
  shoes: K.ink,
  tee: true,
};
export const ILKA: Person = {
  skin: '#A8714F',
  hair: '#2A211D',
  style: 'curly',
  top: [K.lilac, '#7D6EAD'],
  bottom: '#F4EDE0',
  shoes: K.tealS,
};
export const BAKER: Person = {
  skin: '#F1CFB1',
  hair: '#6B5A4E',
  style: 'bun',
  top: ['#F7F2E8', '#DDD3C0'],
  bottom: '#5B87B5',
  shoes: K.woodS,
};

export type Pose = Readonly<{
  /** Which way the body goes: 1 to the right, -1 to the left. */
  dir?: 1 | -1;
  /** 'side': seen walking or standing sideways; 'front': facing us; 'back': seen from behind (walking away, with stride). */
  view?: 'side' | 'front' | 'back';
  /** The head looks back over the shoulder (a side view only). */
  lookBack?: boolean;
  /** Legs apart in a step. */
  stride?: boolean;
  /**
   * The arm nearer to us and the farther one, in degrees: 0 hangs, 90 points ahead, 140 is raised to wave; a negative
   * angle points behind. Seen from the front or the back, the near arm is the right one and both are raised outwards.
   */
  near?: number;
  far?: number;
  /** The raised arm waves (it is the one that moves in a live scene). */
  wave?: 'near' | 'far';
  /** The mouth is open: this one is speaking. */
  speaks?: boolean;
  pack?: string;
  /** Markup held in the near hand and in the far one, drawn around (0, 0). */
  hold?: string;
  holdFar?: string;
  /** Size: 1 is a child about 74 high. */
  s?: number;
  hat?: 'chef' | 'straw';
  apron?: boolean;
}>;

const HEAD_Y = -60,
  HEAD_R = 12.6,
  /** The hair stands a little off the head. */
  HAIR_R = HEAD_R + 0.9,
  SHOULDER_Y = -44.5,
  HIP_Y = -25,
  UPPER = 10.2,
  FORE = 10.6;

type View = 'side' | 'front' | 'back';
const rad = (deg: number): number => (deg * Math.PI) / 180;
/** A point around the head: 0° is its top, 90° its right side. */
const onHead = (deg: number, r: number): readonly [number, number] => [
  Math.sin(rad(deg)) * r,
  HEAD_Y - Math.cos(rad(deg)) * r,
];

const shade = (hex: string, by = 0.2): string => {
  const v = parseInt(hex.slice(1), 16),
    f = (c: number): string =>
      Math.round(Math.max(0, c * (1 - by)))
        .toString(16)
        .padStart(2, '0');
  return `#${f(v >> 16)}${f((v >> 8) & 255)}${f(v & 255)}`;
};

/** A plait hanging from (x, y): three links that get smaller, a band, and the end of the hair under it. */
function plait(x: number, y: number, c: string, d: string): string {
  const links = [0, 1, 2]
    .map(
      (i) =>
        `<ellipse cx="${n(x + (i % 2 ? 0.7 : -0.7))}" cy="${n(y + i * 4.5)}" rx="${n(3.5 - i * 0.3)}" ry="3.300" fill="${i % 2 ? d : c}"/>`,
    )
    .join('');
  const by = y + 12.4;
  return (
    `<path d="M${n(x - 2.3)} ${n(by)}h4.600l-.500 5.200q-1.800 1.300-3.600 0Z" fill="${c}"/>` +
    links +
    `<rect x="${n(x - 2.9)}" y="${n(by - 1.3)}" width="5.800" height="2.800" rx="1.400" fill="${K.coral}"/>`
  );
}

/**
 * The hair, in two layers: `under` lies behind the head (plaits, a bun), `over` on it. `look`: where the face
 * looks in a side view (1 ahead, -1 back over the shoulder), 0 from the front.
 */
function hair(p: Person, view: View, look: number): Readonly<{ under: string; over: string }> {
  const c = p.hair,
    d = shade(c),
    y = HEAD_Y,
    R = HAIR_R,
    fx = look * 4;
  if (view === 'back') {
    const [sx, sy] = onHead(30, R),
      disc =
        `<circle cx="0" cy="${n(y)}" r="${n(R)}" fill="${c}"/>` +
        `<path d="M${n(sx)} ${n(sy)}A${n(R)} ${n(R)} 0 0 1 ${n(sx)} ${n(2 * y - sy)}Q${n(R - 5)} ${n(y)} ${n(sx)} ${n(sy)}Z" fill="${d}"/>`;
    switch (p.style) {
      case 'braids':
        return { under: '', over: disc + plait(-7, y + 11, c, d) + plait(7, y + 11, c, d) };
      case 'curly':
        return {
          under: '',
          over:
            disc +
            [-150, -110, -70, -30, 10, 50, 90, 130, 170]
              .map((a, i) => {
                const [cx, cy] = onHead(a, R - 0.4);
                return `<circle cx="${n(cx)}" cy="${n(cy)}" r="5" fill="${i > 4 ? d : c}"/>`;
              })
              .join('') +
            `<circle cx="0" cy="${n(y)}" r="${n(R - 2)}" fill="${c}"/>`,
        };
      case 'bun':
        return {
          under: '',
          over: disc + `<circle cx="0" cy="${n(y + 3)}" r="5.600" fill="${d}"/>`,
        };
      default:
        return { under: '', over: disc };
    }
  }
  // The hairline, from the right temple to the left one: each style has its own.
  const line =
    p.style === 'braids'
      ? // a parting in the middle
        `Q${n(HEAD_R - 0.4)} ${n(y - 7.6)} ${n(fx)} ${n(y - 10.8)}Q${n(-HEAD_R + 0.4)} ${n(y - 7.6)} ${n(-R)} ${n(y + 1.5)}`
      : p.style === 'short'
        ? // a fringe swept to one side
          `L${n(HEAD_R - 1)} ${n(y - 3.4)}Q${n(fx + 8)} ${n(y - 9.4)} ${n(fx + 0.5)} ${n(y - 7.4)}Q${n(fx - 4.6)} ${n(y - 5.4)} ${n(-HEAD_R + 1)} ${n(y - 5)}L${n(-R)} ${n(y + 1.5)}`
        : `Q${n(HEAD_R - 0.6)} ${n(y - 6)} ${n(fx + 5.4)} ${n(y - 7.4)}Q${n(fx)} ${n(y - 9.6)} ${n(fx - 5.4)} ${n(y - 7.4)}Q${n(-HEAD_R + 0.6)} ${n(y - 6)} ${n(-R)} ${n(y + 1.5)}`;
  const [sx, sy] = onHead(32, R),
    cap =
      `<path d="M${n(-R)} ${n(y + 1.5)}A${n(R)} ${n(R)} 0 0 1 ${n(R)} ${n(y + 1.5)}${line}Z" fill="${c}"/>` +
      // the side away from the light
      `<path d="M${n(sx)} ${n(sy)}A${n(R)} ${n(R)} 0 0 1 ${n(R)} ${n(y + 1.5)}Q${n(HEAD_R - 0.6)} ${n(y - 6)} ${n(HEAD_R - 3.6)} ${n(y - 7.4)}Q${n(sx + 1)} ${n(y - 9)} ${n(sx)} ${n(sy)}Z" fill="${d}"/>`;
  switch (p.style) {
    case 'braids':
      return {
        under: look
          ? plait(-look * (HEAD_R - 1.4), y + 7, c, d)
          : plait(-HEAD_R - 0.4, y + 6, c, d) + plait(HEAD_R + 0.4, y + 6, c, d),
        over: cap,
      };
    case 'curly': {
      // Curls around the top of the head and down its sides; never over the face.
      const from = look > 0 ? -112 : -92,
        to = look < 0 ? 112 : look > 0 ? 58 : 92,
        curls: string[] = [];
      for (let a = from; a <= to + 0.1; a += (to - from) / 8) {
        const [cx, cy] = onHead(a, R),
          low = Math.abs(a) > 70;
        curls.push(
          `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(low ? 4.4 : 5.3)}" fill="${a > 24 ? d : c}"/>`,
        );
      }
      return { under: '', over: cap + curls.join('') };
    }
    case 'bob':
      return {
        under: `<path d="M${n(-R - 0.6)} ${n(y - 2)}V${n(y + 11)}q0 3.400 3.400 3.400h${n(2 * R - 5.6)}q3.400 0 3.400-3.400V${n(y - 2)}Z" fill="${d}"/>`,
        over: cap,
      };
    case 'bun': {
      const [bx, by] = onHead(look ? -look * 104 : 0, R + 2.2);
      return { under: `<circle cx="${n(bx)}" cy="${n(by)}" r="5.200" fill="${d}"/>`, over: cap };
    }
    default: {
      // a tuft at the crown
      const [tx, ty] = onHead(-look * 14 - 6, R - 0.6);
      return {
        under: '',
        over:
          cap +
          `<path d="M${n(tx - 3)} ${n(ty + 1)}q1-5.400 6.600-4.600-2.600 1.600-2.200 5Z" fill="${c}"/>`,
      };
    }
  }
}

function face(p: Person, look: number, speaks: boolean): string {
  const y = HEAD_Y,
    x = look * 3.9,
    // A cheek stays on the face: on a turned head the leading one would pass the edge of the head.
    cheek = (cx: number): string =>
      `<circle cx="${n(Math.max(-8.2, Math.min(8.2, cx)))}" cy="${n(y + 5.6)}" r="2.300" fill="${K.coral}" opacity=".28"/>`,
    brow = shade(p.hair, 0.1),
    eye = (ex: number, far: boolean): string =>
      `<ellipse cx="${n(ex)}" cy="${n(y + 1.6)}" rx="${n(far ? 1.4 : 1.7)}" ry="2.100" fill="${INK}"/><circle cx="${n(ex + 0.55)}" cy="${n(y + 0.9)}" r=".600" fill="#fff"/>` +
      `<path d="M${n(ex - 2.3)} ${n(y - 3)}q2.300-1.700 4.600 0" fill="none" stroke="${brow}" stroke-width="1.100" stroke-linecap="round" opacity=".85"/>`,
    mouth = speaks
      ? `<path d="M${n(x - 3.2)} ${n(y + 6)}h6.400q0 4.600-3.200 4.600t-3.200-4.600Z" fill="${INK}"/><path d="M${n(x - 1.7)} ${n(y + 9.4)}q1.700-1.500 3.400 0-.600 1.200-1.700 1.200t-1.700-1.200Z" fill="${K.coral}"/>`
      : `<path d="M${n(x - 3.2)} ${n(y + 6.4)}q3.200 3.200 6.400 0" stroke="${INK}" stroke-width="1.400" fill="none" stroke-linecap="round"/>`;
  return eye(x - 4.6, look > 0) + eye(x + 4.6, look < 0) + cheek(x - 7.6) + cheek(x + 7.6) + mouth;
}

/** Two small arcs on the outer side of a hand: it is waving. They stay clear of the face. */
const waveMarks = (x: number, y: number, way: number): string =>
  `<g fill="none" stroke="${INK}" stroke-width="1.500" stroke-linecap="round" opacity=".45"><path d="M${n(x + way * 6.6)} ${n(y - 4.4)}q${n(way * 3.4)} 4.400 0 8.800"/><path d="M${n(x + way * 10.4)} ${n(y - 2.8)}q${n(way * 2.2)} 2.800 0 5.600"/></g>`;

/**
 * A person with their feet at (x, y). Drawn going to the right and mirrored for the left, so the light stays where
 * it is only roughly: at this size the eye does not notice, and every pose exists in both directions.
 */
export function person(x: number, y: number, p: Person, pose: Pose = {}): string {
  const s = pose.s ?? 1,
    dir = pose.dir ?? 1,
    view = pose.view ?? 'side',
    side = view === 'side',
    look = side ? (pose.lookBack ? -1 : 1) : 0,
    [top, topS] = p.top,
    skinS = shade(p.skin, 0.12);
  /** A leg from the hip at `hx`, swung by `deg`; `lift` raises its foot (a step seen from behind). */
  const leg = (hx: number, deg: number, farLeg: boolean, lift = 0): string => {
    const skin = farLeg ? skinS : p.skin,
      cloth = farLeg ? shade(p.bottom, 0.14) : p.bottom,
      long = 23 - lift;
    return (
      `<g transform="rotate(${n(deg)} ${n(hx)} ${n(HIP_Y)})">` +
      (p.skirt || p.shorts
        ? `<rect x="${n(hx - 3.2)}" y="${n(HIP_Y)}" width="6.400" height="${n(long)}" rx="3.200" fill="${skin}"/>`
        : `<rect x="${n(hx - 3.4)}" y="${n(HIP_Y)}" width="6.800" height="${n(long)}" rx="3.400" fill="${cloth}"/>`) +
      (p.shorts
        ? `<rect x="${n(hx - 3.9)}" y="${n(HIP_Y - 1)}" width="7.800" height="12.400" rx="2.600" fill="${cloth}"/>`
        : '') +
      `<rect x="${n(hx - 3.7)}" y="${n(HIP_Y + long - 2.6)}" width="10.200" height="5.400" rx="2.700" fill="${p.shoes}"/></g>`
    );
  };
  /**
   * An arm from the shoulder at `sx`, with an elbow. `deg`: 0 hangs, 90 points ahead, 140 is raised to wave, and a
   * negative angle points behind. `out`: the side it opens to (1 ahead or to the right, -1 to the left).
   */
  const arm = (
    sx: number,
    deg: number,
    out: 1 | -1,
    farArm: boolean,
    waving: boolean,
    held = '',
  ): string => {
    const a = Math.abs(deg),
      way = out * (deg < 0 ? -1 : 1),
      sleeve = farArm ? topS : top,
      skin = farArm ? skinS : p.skin,
      sy = SHOULDER_Y + 1.6,
      // the upper arm and the forearm: a raised arm bends up at the elbow and opens away from the head, a reaching
      // one is almost straight, a hanging one bends a little forward
      [u, f] =
        a >= 100 ? [a - 30, Math.min(172, a + 12)] : a >= 45 ? [a - 12, a + 6] : [a - 4, a + 10],
      ex = sx + way * Math.sin(rad(u)) * UPPER,
      ey = sy + Math.cos(rad(u)) * UPPER,
      hx = ex + way * Math.sin(rad(f)) * FORE,
      hy = ey + Math.cos(rad(f)) * FORE,
      // a short sleeve ends above the elbow
      cx = sx + (ex - sx) * 0.72,
      cy = sy + (ey - sy) * 0.72,
      line = (d: string, colour: string, width: number): string =>
        `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${n(width)}" stroke-linecap="round" stroke-linejoin="round"/>`,
      // the thumb, on the side the arm bends to
      tx = hx - way * Math.cos(rad(f)) * 2.9,
      ty = hy + Math.sin(rad(f)) * 2.9 - 0.6,
      hand =
        `<circle cx="${n(tx)}" cy="${n(ty)}" r="1.700" fill="${skin}"/>` +
        `<circle cx="${n(hx)}" cy="${n(hy)}" r="${n(waving ? 3.9 : 3.5)}" fill="${skin}"/>`,
      forearm =
        line(`M${n(ex)} ${n(ey)}L${n(hx)} ${n(hy)}`, p.tee ? skin : sleeve, 5.6) +
        hand +
        (held ? `<g transform="translate(${n(hx)} ${n(hy + 1.6)})">${held}</g>` : '') +
        (waving ? waveMarks(hx, hy - 1, way) : ''),
      upper = p.tee
        ? line(`M${n(sx)} ${n(sy)}L${n(ex)} ${n(ey)}`, skin, 5.6) +
          line(`M${n(sx)} ${n(sy)}L${n(cx)} ${n(cy)}`, sleeve, 6.6)
        : line(`M${n(sx)} ${n(sy)}L${n(ex)} ${n(ey)}`, sleeve, 6.2),
      // A near arm that hangs across the body casts a shadow on it, away from the light: that sets it off without an
      // outline.
      under =
        !farArm && side && a < 45
          ? `<g transform="translate(1.300 .900)">${line(
              `M${n(sx)} ${n(sy + 2)}L${n(ex)} ${n(ey)}L${n(hx)} ${n(hy)}`,
              shade(topS, 0.1),
              5.6,
            )}</g>`
          : '';
    return (
      under +
      upper +
      (waving
        ? `<g class="cs-wave" style="transform-origin:${n(ex)}px ${n(ey)}px">${forearm}</g>`
        : forearm)
    );
  };
  const step = pose.stride ? 17 : 0,
    near = pose.near ?? (side ? (pose.stride ? -16 : 4) : 6),
    far = pose.far ?? (side ? (pose.stride ? 20 : -4) : 6);
  const torso =
    `<path d="M-8.400 ${n(HIP_Y + 2)}V${n(SHOULDER_Y + 4)}q0-7.400 8.400-7.400t8.400 7.400V${n(HIP_Y + 2)}q0 2.600-2.600 2.600H-5.800q-2.600 0-2.600-2.600Z" fill="${top}"/>` +
    `<path d="M3.400 ${n(SHOULDER_Y - 3)}q5 1.200 5 7V${n(HIP_Y + 2)}q0 2.600-2.600 2.600H3.400Z" fill="${topS}"/>`;
  const skirt = p.skirt
    ? `<path d="M-8.400 ${n(HIP_Y - 5)}h16.800l3.600 13.800q-12 2.400-24 0Z" fill="${p.bottom}"/><path d="M4 ${n(HIP_Y - 5)}h4.400l3.600 13.800q-2.600.600-5.400.900Z" fill="${shade(p.bottom)}"/>`
    : '';
  const apron = pose.apron
    ? `<path d="M-6 ${n(SHOULDER_Y + 3)}h12v${n(HIP_Y - SHOULDER_Y + 9)}q-6 2.600-12 0Z" fill="#fff"/><path d="M2.600 ${n(SHOULDER_Y + 3)}H6v${n(HIP_Y - SHOULDER_Y + 9)}q-1.600.800-3.400 1.200Z" fill="#E6E1D6"/>`
    : '';
  const pack = pose.pack
    ? view === 'back'
      ? `<rect x="-8.600" y="${n(SHOULDER_Y - 1)}" width="17.200" height="18" rx="5.400" fill="${pose.pack}"/><rect x="-5.800" y="${n(SHOULDER_Y + 8)}" width="11.600" height="6" rx="2.400" fill="${shade(pose.pack)}"/>`
      : `<rect x="-14.600" y="${n(SHOULDER_Y - 1)}" width="8.600" height="18" rx="4" fill="${pose.pack}"/><rect x="-14.600" y="${n(SHOULDER_Y + 9)}" width="8.600" height="8" rx="3.600" fill="${shade(pose.pack)}"/>`
    : '';
  const hat =
    pose.hat === 'chef'
      ? `<path d="M-9 ${n(HEAD_Y - 7.6)}h18v-6.500q4-.600 4-4.800 0-5.600-6.200-5-2.600-4.200-8-1.200-6.200-1.600-6.800 4-1 4.800 3 6.800Z" fill="#fff"/><path d="M4 ${n(HEAD_Y - 7.6)}h5v-6.500q4-.600 4-4.800 0-5.600-6.200-5 3 2.400 1.200 7.300Z" fill="#E6E1D6"/>`
      : pose.hat === 'straw'
        ? `<ellipse cx="0" cy="${n(HEAD_Y - 8.6)}" rx="18" ry="3.600" fill="${K.ochreS}"/><path d="M-9.600 ${n(HEAD_Y - 9)}q0-9.400 9.600-9.400t9.600 9.400Z" fill="${K.ochre}"/><path d="M-9.600 ${n(HEAD_Y - 9.4)}h19.200v2.200h-19.200Z" fill="${K.coral}"/>`
        : '';
  const locks = hair(p, view, look);
  const ear = (ex: number): string =>
    `<circle cx="${n(ex)}" cy="${n(HEAD_Y + 2.4)}" r="2.800" fill="${skinS}"/>`;
  const head =
    (view === 'back' ? '' : ear(side ? -look * 11.8 : -12.2) + (side ? '' : ear(12.2))) +
    locks.under +
    `<circle cx="0" cy="${n(HEAD_Y)}" r="${n(HEAD_R)}" fill="${p.skin}"/>` +
    (view === 'back'
      ? ''
      : `<path d="M4.600 ${n(HEAD_Y - HEAD_R + 0.9)}a${n(HEAD_R)} ${n(HEAD_R)} 0 0 1 0 ${n(2 * HEAD_R - 1.8)}a${n(HEAD_R * 1.5)} ${n(HEAD_R * 1.5)} 0 0 0 0-${n(2 * HEAD_R - 1.8)}Z" fill="${INK}" opacity=".07"/>` +
        face(p, look, !!pose.speaks)) +
    locks.over +
    hat;
  const turned = pose.lookBack ? `<g transform="rotate(-8 0 ${n(HEAD_Y + 8)})">${head}</g>` : head;
  const neck = `<rect x="-2.900" y="${n(SHOULDER_Y - 5.6)}" width="5.800" height="5.400" rx="2" fill="${skinS}"/>`;
  // Seen sideways, a raised arm starts from the edge of the body it is raised towards; an arm that hangs, from the
  // middle. Seen from the front or the back, the two arms are at the two sides and open outwards.
  const at = (deg: number, mid: number): number => (deg > 60 ? 6 : deg < -60 ? -6 : mid),
    farArm = side
      ? arm(at(far, -1.4), far, 1, true, pose.wave === 'far', pose.holdFar)
      : arm(-7.8, far, -1, true, pose.wave === 'far', pose.holdFar),
    nearArm = side
      ? arm(at(near, 1.4), near, 1, false, pose.wave === 'near', pose.hold)
      : arm(7.8, near, 1, false, pose.wave === 'near', pose.hold);
  const walking = !!pose.stride && !side;
  const body =
    (view === 'back' ? '' : pack) +
    leg(side ? -1.2 : -4, side ? step : 0, true) +
    (side ? farArm : '') +
    leg(side ? 1.2 : 4, side ? -step : 0, false, walking ? 3.2 : 0) +
    torso +
    skirt +
    apron +
    neck +
    (view === 'back' ? pack : '') +
    (side ? '' : farArm) +
    turned +
    nearArm;
  return (
    `<g transform="translate(${n(x)} ${n(y)}) scale(${n(dir * s)} ${n(s)})">` +
    `<ellipse cx="1.500" cy=".800" rx="${n(pose.stride && side ? 15 : 12)}" ry="3" fill="${INK}" opacity=".16"/>` +
    (pose.stride
      ? `<g class="cs-bob"><g transform="rotate(${n(side ? 4 : 0)} 0 ${n(HIP_Y)})">${body}</g></g>`
      : body) +
    `</g>`
  );
}

/** Small puffs behind someone who is walking: they show which way the walk goes. Drawn where the walker came from. */
export const dust = (x: number, y: number, dir: 1 | -1): string =>
  `<g fill="#fff" opacity=".7"><ellipse cx="${n(x - dir * 4)}" cy="${n(y - 1)}" rx="4.4" ry="2.200"/><ellipse cx="${n(x - dir * 12)}" cy="${n(y - 2.4)}" rx="3" ry="1.600"/><ellipse cx="${n(x - dir * 18)}" cy="${n(y - 1.2)}" rx="1.900" ry="1.100"/></g>`;

/* ------------------------------------------------------------------ sky and land ------------------------------ */

/**
 * The light of a scene: full day, late afternoon ('gold'), early morning ('dawn') and night. A night scene is drawn in
 * its own muted colours and then covered by `nightfall()`; what shines (the moon, stars, windows, lamps) is drawn
 * after it.
 */
export type Daylight = 'day' | 'gold' | 'dawn' | 'night';
type Light = Readonly<{
  sky: string;
  glow: string;
  far: Pair;
  land: Pair;
  sun: string;
  halo: string;
  win: string;
  /** Trees and bushes, and the leaves at a picture's lower corners. */
  leaf: Pair;
  corner: Pair;
  /** Beaten earth, and the stones in it. */
  lane: string;
  cobble: string;
  /** The far village's roofs and walls, a lamp's glass, and still water. */
  roofFar: string;
  wallFar: string;
  glass: string;
  water: string;
}>;
const LIGHT: Readonly<Record<Daylight, Light>> = {
  day: {
    sky: '#CBE8EE',
    glow: '#E6F4EC',
    far: ['#BCDCA8', '#A3CF97'],
    land: ['#D2E29E', '#A9C86F'],
    sun: K.yel,
    halo: '#FFF3C4',
    win: '#BFE3E6',
    leaf: [K.leaf, K.leafS],
    corner: ['#3F8A4C', '#2A6B40'],
    lane: '#EFE0BC',
    cobble: '#E2CFA4',
    roofFar: '#D98A66',
    wallFar: '#F6EBD3',
    glass: '#F7F1DE',
    water: K.water,
  },
  gold: {
    sky: '#FAD9AE',
    glow: '#FDEBCD',
    far: ['#DCCB95', '#C4BD80'],
    land: ['#DDD68F', '#B7BC68'],
    sun: '#F6A04A',
    halo: '#FCD79A',
    win: '#FFE08A',
    leaf: ['#8DAE56', '#5E8A43'],
    corner: ['#7E9C4C', '#577C3B'],
    lane: '#E9D2A0',
    cobble: '#D8BE86',
    roofFar: '#C9744A',
    wallFar: '#F1DDB6',
    glass: '#FFE08A',
    water: '#8CC3B8',
  },
  // Early morning: a rosy sky that turns pale yellow where the sun comes up, and fresh, cool greens.
  dawn: {
    sky: '#F6C9CF',
    glow: '#FFF2C4',
    far: ['#C6DEC0', '#ABD0AC'],
    land: ['#D3E6A8', '#A8CC7C'],
    sun: '#FFD23F',
    halo: '#FFF0B0',
    win: '#D6ECEA',
    leaf: ['#5FAE6A', '#3F8A56'],
    corner: ['#3F8A4C', '#2A6B40'],
    lane: '#F1E3C2',
    cobble: '#E4D3AC',
    roofFar: '#D98A66',
    wallFar: '#F6EBD3',
    glass: '#F7F1DE',
    water: '#9FD3CF',
  },
  // Night, before `nightfall()` darkens it: the day's shapes in cooler colours, with no sun.
  night: {
    sky: '#7C8FCB',
    glow: '#A9B6DE',
    far: ['#8FB4A6', '#7BA596'],
    land: ['#A9C592', '#84A873'],
    sun: '#FFF6D6',
    halo: '#FFF6D6',
    win: '#FFE08A',
    leaf: ['#4E9463', '#35744F'],
    corner: ['#3A7C50', '#285E42'],
    lane: '#D9CFB4',
    cobble: '#C9BE9E',
    roofFar: '#B97A62',
    wallFar: '#E6DCC6',
    glass: '#FFE08A',
    water: '#7FB6C4',
  },
};
export const lightOf = (time: Daylight): Light => LIGHT[time];

/** Two birds far off in the sky. */
export const birds = (x: number, y: number): string =>
  `<g fill="none" stroke="${INK}" stroke-width="1.300" stroke-linecap="round" opacity=".45"><path d="M${n(x)} ${n(y)}q3-3.400 5.500 0 2.500-3.400 5.500 0"/><path d="M${n(x + 16)} ${n(y - 7)}q2.200-2.600 4 0 1.800-2.600 4 0"/></g>`;

export const cloud = (x: number, y: number, s = 1): string =>
  `<g class="cs-drift" transform="translate(${n(x)} ${n(y)}) scale(${n(s)})" fill="#fff" opacity=".9"><ellipse cx="0" cy="0" rx="17" ry="6.400"/><circle cx="-6" cy="-4.600" r="6.400"/><circle cx="4" cy="-7" r="8"/><circle cx="12" cy="-2.600" r="5"/></g>`;

/** Sky, sun, two rows of far hills and the land up to `horizon`. */
export function backdrop(
  time: Daylight,
  o: Readonly<{
    horizon?: number;
    sun?: readonly [number, number];
    clouds?: readonly (readonly [number, number, number])[];
  }> = {},
): string {
  const L = LIGHT[time],
    h = o.horizon ?? 150,
    [sx, sy] =
      o.sun ?? (time === 'day' ? [262, 40] : time === 'dawn' ? [150, h - 26] : [58, h - 34]),
    // The rising sun's rays, over the hills it comes up behind.
    rays =
      time === 'dawn'
        ? `<g stroke="${L.sun}" stroke-width="2.400" stroke-linecap="round" opacity=".75">${[
            -70, -42, -14, 14, 42, 70,
          ]
            .map((a) => {
              const r = (a * Math.PI) / 180;
              return `<path d="M${n(sx + Math.sin(r) * 24)} ${n(sy - Math.cos(r) * 24)}L${n(sx + Math.sin(r) * 34)} ${n(sy - Math.cos(r) * 34)}"/>`;
            })
            .join('')}</g>`
        : '';
  return (
    // The one gradient of a scene: the sky's wash. Its id is the same wherever a sky of this light is drawn.
    `<defs><linearGradient id="cs-sky-${time}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${L.sky}"/><stop offset="1" stop-color="${L.glow}"/></linearGradient></defs>` +
    `<rect width="320" height="${n(h + 4)}" fill="url(#cs-sky-${time})"/>` +
    (time === 'night'
      ? ''
      : `<circle cx="${n(sx)}" cy="${n(sy)}" r="27" fill="${L.halo}" opacity=".7"/><circle cx="${n(sx)}" cy="${n(sy)}" r="16.500" fill="${L.sun}"/>` +
        rays) +
    (
      o.clouds ?? [
        [70, 38, 1],
        [196, 26, 0.72],
      ]
    )
      .map(([cx, cy, cs]) => cloud(cx, cy, cs))
      .join('') +
    `<path d="M0 ${n(h - 18)}Q52 ${n(h - 46)} 112 ${n(h - 22)}T232 ${n(h - 30)}T320 ${n(h - 26)}V${n(h + 4)}H0Z" fill="${L.far[0]}"/>` +
    `<path d="M0 ${n(h - 6)}Q70 ${n(h - 26)} 150 ${n(h - 8)}T320 ${n(h - 14)}V${n(h + 4)}H0Z" fill="${L.far[1]}"/>` +
    `<rect y="${n(h)}" width="320" height="${n(240 - h)}" fill="${L.land[0]}"/>` +
    `<path d="M0 ${n(h)}H320v7Q240 ${n(h + 1)} 160 ${n(h + 6)}T0 ${n(h + 5)}Z" fill="${L.far[1]}" opacity=".55"/>`
  );
}

/** Soft darker patches in the grass, and leaves at the picture's lower corners: the ground is not one flat colour. */
export function ground(
  time: Daylight,
  patches: readonly (readonly [number, number, number])[],
  corners: 'l' | 'r' | 'both' | 'none' = 'both',
): string {
  const L = LIGHT[time],
    [a, b] = L.corner,
    leaf = (x: number, flip: number): string =>
      `<g transform="translate(${n(x)} 241) scale(${n(flip * 0.78)} .78)"><path d="M-6 0Q-4 -22 14 -30Q12 -12 4 0Z" fill="${a}"/><path d="M4 0Q12 -12 14 -30Q22 -14 16 0Z" fill="${b}"/><path d="M12 0Q20 -14 34 -16Q32 -6 24 0Z" fill="${a}"/><path d="M-12 0Q-16 -12 -8 -20Q-4 -10 -4 0Z" fill="${b}"/></g>`;
  return (
    patches
      .map(
        ([x, y, w]) =>
          `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(w)}" ry="${n(w * 0.16)}" fill="${L.land[1]}" opacity=".5"/>`,
      )
      .join('') +
    (corners === 'l' || corners === 'both' ? leaf(8, 1) : '') +
    (corners === 'r' || corners === 'both' ? leaf(312, -1) : '')
  );
}

/** A few tiny roofs and a spire on the far hill: the rest of the village. */
export const farVillage = (x: number, y: number, time: Daylight): string => {
  const roof = LIGHT[time].roofFar,
    wall = LIGHT[time].wallFar;
  return (
    `<g transform="translate(${n(x)} ${n(y)})">` +
    `<rect x="16" y="-16" width="5" height="16" fill="${wall}"/><path d="M14.500 -16 18.500 -27 22.500 -16Z" fill="${roof}"/>` +
    [0, 9, 26, 35]
      .map(
        (dx, i) =>
          `<rect x="${n(dx)}" y="${n(-6 - (i % 2))}" width="8" height="${n(6 + (i % 2))}" fill="${wall}"/><path d="M${n(dx - 1)} ${n(-6 - (i % 2))}l5-4.600 5 4.600Z" fill="${roof}"/>`,
      )
      .join('') +
    `</g>`
  );
};

/** A path of beaten earth from a d attribute, with its darker edge. */
export const lane = (d: string, time: Daylight): string =>
  `<path d="${d}" fill="${LIGHT[time].lane}"/>`;

export const tuft = (x: number, y: number, time: Daylight): string =>
  `<path d="M${n(x - 4)} ${n(y)}q1-5.600 2.600-6.400.400 3 1.400 4.400.800-4.600 2.800-6 .400 4 1.600 8Z" fill="${LIGHT[time].land[1]}"/>`;

export const flower = (x: number, y: number, c: string): string =>
  `<path d="M${n(x)} ${n(y)}v-6.500" stroke="${K.leafS}" stroke-width="1.300"/><circle cx="${n(x)}" cy="${n(y - 8)}" r="2.900" fill="${c}"/><circle cx="${n(x)}" cy="${n(y - 8)}" r="1.100" fill="${c === K.yel ? K.terra : K.yel}"/>`;

export const sunflower = (x: number, y: number, h = 30): string =>
  `<g class="cs-sway" style="transform-origin:${n(x)}px ${n(y)}px"><path d="M${n(x)} ${n(y)}V${n(y - h)}" stroke="${K.leafS}" stroke-width="2.200" stroke-linecap="round"/>` +
  `<path d="M${n(x)} ${n(y - h * 0.4)}q-8-3-9.600-9 7.600 0 9.600 6Z" fill="${K.leaf}"/><path d="M${n(x)} ${n(y - h * 0.56)}q7-2 8.600-7.600-7 0-8.600 5Z" fill="${K.leafS}"/>` +
  `<circle cx="${n(x)}" cy="${n(y - h)}" r="8" fill="${K.yel}"/><path d="M${n(x + 2)} ${n(y - h - 7.7)}a8 8 0 0 1 0 15.400a11 11 0 0 0 0-15.400Z" fill="${K.yelS}"/><circle cx="${n(x)}" cy="${n(y - h)}" r="4" fill="${K.woodS}"/></g>`;

export function tree(x: number, y: number, s = 1, time: Daylight = 'day'): string {
  const [a, b] = LIGHT[time].leaf;
  return (
    `<g transform="translate(${n(x)} ${n(y)}) scale(${n(s)})">` +
    `<ellipse cx="4" cy="1" rx="22" ry="4.400" fill="${INK}" opacity=".13"/>` +
    `<path d="M-4.400 0q1.800-14 .800-30h7.600q-1 16 .800 30Z" fill="${K.wood}"/><path d="M1 -30h3q-1 16 .800 30H1.500Z" fill="${K.woodS}"/>` +
    `<g class="cs-sway" style="transform-origin:0px -30px"><circle cx="-14" cy="-40" r="16" fill="${a}"/><circle cx="13" cy="-42" r="18" fill="${a}"/><circle cx="-1" cy="-58" r="19" fill="${a}"/>` +
    `<path d="M13 -24a18 18 0 0 0 17.300-23.200A19 19 0 0 0 10 -73.400a26 26 0 0 1 7.400 24.400A22 22 0 0 1 13 -24Z" fill="${b}"/>` +
    `<circle cx="-9" cy="-55" r="3" fill="#fff" opacity=".16"/><circle cx="-19" cy="-42" r="2.200" fill="#fff" opacity=".16"/></g></g>`
  );
}

export const bush = (x: number, y: number, s = 1, time: Daylight = 'day'): string => {
  const [a, b] = LIGHT[time].leaf;
  return `<g transform="translate(${n(x)} ${n(y)}) scale(${n(s)})"><circle cx="-8" cy="-7" r="8" fill="${a}"/><circle cx="3" cy="-10" r="10.500" fill="${a}"/><path d="M3 .500a10.500 10.500 0 0 0 7.500-18a14 14 0 0 1-3.500 18Z" fill="${b}"/><rect x="-16" y="-3" width="30" height="3.500" rx="1.700" fill="${b}"/></g>`;
};

/** A wooden fence from x0 to x1 with its posts' feet at y. */
export function fence(
  x0: number,
  x1: number,
  y: number,
  o: Readonly<{ h?: number; gap?: number }> = {},
): string {
  const h = o.h ?? 22,
    gap = o.gap ?? 13;
  let posts = '';
  for (let x = x0; x <= x1 + 0.1; x += gap)
    posts +=
      `<path d="M${n(x - 2.8)} ${n(y)}V${n(y - h + 3)}l2.800-3.600 2.800 3.600V${n(y)}Z" fill="${K.wood}"/>` +
      `<path d="M${n(x + 0.6)} ${n(y)}V${n(y - h)}l2.200 3V${n(y)}Z" fill="${K.woodS}"/>`;
  const rail = (ry: number): string =>
    `<rect x="${n(x0 - 5)}" y="${n(ry)}" width="${n(x1 - x0 + 10)}" height="3.800" rx="1.200" fill="${K.wood}"/><rect x="${n(x0 - 5)}" y="${n(ry + 2.4)}" width="${n(x1 - x0 + 10)}" height="1.400" fill="${K.woodS}"/>`;
  return `<g>${rail(y - h * 0.72)}${rail(y - h * 0.34)}${posts}</g>`;
}

/* ------------------------------------------------------------------ houses ------------------------------------ */

export type House = Readonly<{
  w: number;
  h: number;
  wall?: Pair;
  roof?: Pair;
  /** How high the roof rises above the wall. */
  rise?: number;
  /** The door's place along the wall (0–1), or none. */
  door?: number | null;
  /** The door stands open: the room behind it is dark, the leaf is swung aside. */
  open?: boolean;
  doorC?: Pair;
  /** Windows by their place along the wall (0–1), and their size. */
  windows?: readonly number[];
  winW?: number;
  winH?: number;
  doorW?: number;
  shutters?: string;
  boxes?: boolean;
  chimney?: number;
  smoke?: boolean;
}>;

export function windowAt(
  x: number,
  y: number,
  time: Daylight,
  o: Readonly<{ w?: number; h?: number; shutters?: string; box?: boolean }> = {},
): string {
  const w = o.w ?? 17,
    h = o.h ?? 19,
    L = LIGHT[time];
  return (
    (o.shutters
      ? `<rect x="${n(x - w / 2 - 6.4)}" y="${n(y - h)}" width="5.800" height="${n(h)}" rx="1" fill="${o.shutters}"/><rect x="${n(x + w / 2 + 0.6)}" y="${n(y - h)}" width="5.800" height="${n(h)}" rx="1" fill="${shade(o.shutters, 0.16)}"/>`
      : '') +
    `<rect x="${n(x - w / 2 - 1.6)}" y="${n(y - h - 1.6)}" width="${n(w + 3.2)}" height="${n(h + 3.2)}" rx="2" fill="#fff"/>` +
    `<rect x="${n(x - w / 2)}" y="${n(y - h)}" width="${n(w)}" height="${n(h)}" rx="1" fill="${L.win}"/>` +
    `<path d="M${n(x - w / 2)} ${n(y - h)}h${n(w)}v${n(h * 0.42)}Z" fill="#fff" opacity=".35"/>` +
    `<path d="M${n(x)} ${n(y - h)}v${n(h)}M${n(x - w / 2)} ${n(y - h / 2)}h${n(w)}" stroke="#fff" stroke-width="1.600"/>` +
    (o.box
      ? `<rect x="${n(x - w / 2 - 2.4)}" y="${n(y + 1.4)}" width="${n(w + 4.8)}" height="5" rx="1.400" fill="${K.woodS}"/>` +
        [-6, -1, 4.5]
          .map(
            (dx, i) =>
              `<circle cx="${n(x + dx)}" cy="${n(y + 0.6)}" r="2.600" fill="${[K.coral, K.yel, '#F4A7B0'][i] ?? K.coral}"/>`,
          )
          .join('') +
        `<path d="M${n(x - w / 2 - 1)} ${n(y + 1.6)}q3-3.600 5 0 2-3 4.400 0 2.600-3.400 5 0 2-2.600 4.600 0Z" fill="${K.leafS}"/>`
      : '')
  );
}

export function doorAt(
  x: number,
  y: number,
  o: Readonly<{ w?: number; h?: number; c?: Pair; open?: boolean }> = {},
): string {
  const w = o.w ?? 20,
    h = o.h ?? 36,
    [c, cs] = o.c ?? [K.teal, K.tealS],
    arch = `M${n(x - w / 2)} ${n(y)}V${n(y - h + w / 2)}a${n(w / 2)} ${n(w / 2)} 0 0 1 ${n(w)} 0V${n(y)}Z`;
  return (
    `<path d="M${n(x - w / 2 - 2.6)} ${n(y)}V${n(y - h + w / 2)}a${n(w / 2 + 2.6)} ${n(w / 2 + 2.6)} 0 0 1 ${n(w + 5.2)} 0V${n(y)}Z" fill="${K.stone}"/>` +
    (o.open
      ? `<path d="${arch}" fill="#4A3A33"/><path d="M${n(x - w / 2)} ${n(y)}V${n(y - h + w / 2)}a${n(w / 2)} ${n(w / 2)} 0 0 1 3-6.800V${n(y)}Z" fill="#2E2420"/>` +
        // the leaf, swung out to the side
        `<path d="M${n(x + w / 2)} ${n(y)}V${n(y - h + w / 2 - 1)}l8.600 2.400V${n(y + 2.6)}Z" fill="${c}"/><path d="M${n(x + w / 2 + 5)} ${n(y + 1.6)}V${n(y - h + w / 2 + 0.4)}l3.600 1V${n(y + 2.6)}Z" fill="${cs}"/><circle cx="${n(x + w / 2 + 2.6)}" cy="${n(y - h * 0.44)}" r="1.300" fill="${K.yel}"/>`
      : `<path d="${arch}" fill="${c}"/><path d="M${n(x + 2)} ${n(y)}V${n(y - h + 0.2)}a${n(w / 2)} ${n(w / 2)} 0 0 1 ${n(w / 2 - 2)} ${n(w / 2 - 0.2)}V${n(y)}Z" fill="${cs}"/>` +
        `<path d="M${n(x)} ${n(y)}V${n(y - h + 1)}" stroke="${cs}" stroke-width="1"/><circle cx="${n(x + w / 2 - 4.4)}" cy="${n(y - h * 0.44)}" r="1.500" fill="${K.yel}"/>`) +
    `<rect x="${n(x - w / 2 - 5)}" y="${n(y - 1)}" width="${n(w + 10)}" height="4.400" rx="1" fill="${K.stoneS}"/><rect x="${n(x - w / 2 - 5)}" y="${n(y - 1)}" width="${n(w + 10)}" height="1.800" rx=".900" fill="${K.stone}"/>`
  );
}

/** A cottage seen from the front, the left end of its wall's foot at (x, y). */
export function cottage(x: number, y: number, time: Daylight, o: House): string {
  const [wall, wallS] = o.wall ?? [K.wall, K.wallS],
    [roof, roofS] = o.roof ?? [K.terra, K.terraS],
    rise = o.rise ?? o.h * 0.62,
    yt = y - o.h,
    over = 7;
  let s =
    `<path d="M${n(x)} ${n(y)}h${n(o.w + 10)}l5 4.500H${n(x + 5)}Z" fill="${INK}" opacity=".1"/>` +
    `<rect x="${n(x)}" y="${n(yt)}" width="${n(o.w)}" height="${n(o.h)}" fill="${wall}"/>` +
    `<rect x="${n(x + o.w * 0.8)}" y="${n(yt)}" width="${n(o.w * 0.2)}" height="${n(o.h)}" fill="${wallS}"/>` +
    `<rect x="${n(x)}" y="${n(yt)}" width="${n(o.w)}" height="5" fill="${INK}" opacity=".1"/>` +
    `<rect x="${n(x)}" y="${n(y - 5)}" width="${n(o.w)}" height="5" fill="${K.stone}"/><rect x="${n(x + o.w * 0.8)}" y="${n(y - 5)}" width="${n(o.w * 0.2)}" height="5" fill="${K.stoneS}"/>`;
  if (o.chimney !== undefined) {
    const cx = x + o.w * o.chimney;
    s +=
      `<rect x="${n(cx - 5)}" y="${n(yt - rise - 9)}" width="10" height="${n(rise * 0.7)}" fill="${K.stone}"/><rect x="${n(cx + 1)}" y="${n(yt - rise - 9)}" width="4" height="${n(rise * 0.7)}" fill="${K.stoneS}"/><rect x="${n(cx - 6.4)}" y="${n(yt - rise - 11.6)}" width="12.800" height="3.600" rx="1" fill="${K.stoneS}"/>` +
      (o.smoke
        ? `<g class="cs-smoke" fill="#fff">${[0, 1, 2].map((i) => `<circle cx="${n(cx + 2 + i * 4)}" cy="${n(yt - rise - 17 - i * 8)}" r="${n(3.4 + i * 1.5)}" opacity="${n(0.8 - i * 0.2)}"/>`).join('')}</g>`
        : '');
  }
  // The roof: a broad plane with scalloped rows of tiles, its right end in shade.
  const rx0 = x - over,
    rx1 = x + o.w + over,
    slope = rise * 0.5;
  s +=
    `<path d="M${n(rx0)} ${n(yt + 2)}L${n(rx0 + slope)} ${n(yt - rise)}H${n(rx1 - slope)}L${n(rx1)} ${n(yt + 2)}Z" fill="${roof}"/>` +
    `<path d="M${n(rx1 - slope - o.w * 0.16)} ${n(yt - rise)}H${n(rx1 - slope)}L${n(rx1)} ${n(yt + 2)}H${n(rx1 - o.w * 0.2)}Z" fill="${roofS}"/>`;
  for (let row = 1; row <= 2; row++) {
    const ry = yt - rise + (rise * row) / 3 + 1.5,
      inset = slope * (1 - row / 3) + 3,
      from = rx0 + inset,
      to = rx1 - inset;
    let d = `M${n(from)} ${n(ry)}`;
    for (let tiles = Math.floor((to - from) / 9); tiles > 0; tiles--) d += `q4.500 4.400 9 0`;
    s += `<path d="${d}" fill="none" stroke="${roofS}" stroke-width="1.500" opacity=".8"/>`;
  }
  s += `<rect x="${n(rx0)}" y="${n(yt)}" width="${n(o.w + 2 * over)}" height="3.600" rx="1.200" fill="${roofS}"/>`;
  for (const at of o.windows ?? [])
    s += windowAt(x + o.w * at, yt + o.h * 0.6, time, {
      ...(o.shutters ? { shutters: o.shutters } : {}),
      ...(o.winW ? { w: o.winW } : {}),
      ...(o.winH ? { h: o.winH } : {}),
      box: !!o.boxes,
    });
  if (o.door !== null && o.door !== undefined)
    s += doorAt(x + o.w * o.door, y, {
      h: Math.min(o.doorW ? 58 : 38, o.h * 0.74),
      ...(o.doorW ? { w: o.doorW } : {}),
      open: !!o.open,
      ...(o.doorC ? { c: o.doorC } : {}),
    });
  return s;
}

/** A street lamp with its foot at (x, y). */
export const lamp = (x: number, y: number, time: Daylight): string =>
  `<rect x="${n(x - 1.4)}" y="${n(y - 46)}" width="2.800" height="46" fill="${K.ink}" opacity=".8"/><path d="M${n(x - 5)} ${n(y - 46)}h10l-2-9h-6Z" fill="${LIGHT[time].glass}"/><path d="M${n(x - 6.4)} ${n(y - 55)}h12.800l-2.400-3.600h-8Z" fill="${K.ink}" opacity=".8"/><rect x="${n(x - 3.6)}" y="${n(y - 2.4)}" width="7.200" height="2.400" fill="${K.ink}" opacity=".8"/>`;

export const bench = (x: number, y: number): string =>
  `<rect x="${n(x - 21)}" y="${n(y - 22)}" width="42" height="5" rx="1.500" fill="${K.wood}"/><rect x="${n(x - 21)}" y="${n(y - 15.4)}" width="42" height="4" rx="1.500" fill="${K.wood}"/><rect x="${n(x - 23)}" y="${n(y - 10)}" width="46" height="4.600" rx="1.500" fill="${K.wood}"/><rect x="${n(x - 23)}" y="${n(y - 7.4)}" width="46" height="2" fill="${K.woodS}"/>` +
  `<path d="M${n(x - 18)} ${n(y)}v-22M${n(x + 18)} ${n(y)}v-22" stroke="${K.woodS}" stroke-width="3" stroke-linecap="round"/>`;

export const ball = (x: number, y: number, r = 6): string =>
  `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="#fff"/><path d="M${n(x + r * 0.2)} ${n(y - r)}a${n(r)} ${n(r)} 0 0 1 0 ${n(2 * r)}a${n(r * 1.5)} ${n(r * 1.5)} 0 0 0 0-${n(2 * r)}Z" fill="#DAD4C6"/><path d="M${n(x - r * 0.5)} ${n(y - r * 0.3)}l${n(r * 0.5)}-${n(r * 0.4)} ${n(r * 0.5)} ${n(r * 0.4)}-${n(r * 0.2)} ${n(r * 0.6)}h-${n(r * 0.6)}Z" fill="${K.teal}"/>`;

/** A wicker basket held by its handle (drawn around the hand). */
export const basket = (): string =>
  `<path d="M-6 2q6-9 12 0" fill="none" stroke="${K.woodS}" stroke-width="1.600"/><path d="M-7.400 2h14.800l-1.800 8.600H-5.600Z" fill="${K.ochre}"/><path d="M2 2h5.400l-1.800 8.600H2Z" fill="${K.ochreS}"/><path d="M-5 .600q2.600-3.600 5-.600 2.400-3 5 .600Z" fill="#F4E3C0"/>`;

/* ------------------------------------------------------------------ the grown-ups, and bedtime ---------------- */

/** Grandmother, and the man who sells fruit at the market. */
export const BUNICA: Person = {
  skin: '#EBC6A6',
  hair: '#D8D3CB',
  style: 'bun',
  top: ['#8FB7B0', '#6F9A93'],
  bottom: '#8A5670',
  skirt: true,
  shoes: K.woodS,
};
export const ION: Person = {
  skin: '#D7A47C',
  hair: '#5A4636',
  style: 'short',
  top: ['#6FA05C', '#4F7F45'],
  bottom: '#6B4E37',
  shoes: K.woodS,
};
/** The same child dressed for bed: pyjamas of one soft colour, and slippers. */
export const inPyjamas = (p: Person, c: Pair): Person => ({
  skin: p.skin,
  hair: p.hair,
  style: p.style,
  top: c,
  bottom: c[0],
  shoes: c[1],
});

/* ------------------------------------------------------------------ morning and night ------------------------- */

/** A rooster crowing, its feet at (x, y): the morning's own sound, drawn. */
export const rooster = (x: number, y: number, dir: 1 | -1 = 1): string =>
  `<g transform="translate(${n(x)} ${n(y)}) scale(${n(dir)} 1)">` +
  `<path d="M-6 -10q-9-5-9-15 6 3 8 9Z" fill="${K.teal}"/><path d="M-6 -9q-12-1-14-9 7 0 11 4Z" fill="${K.ochre}"/><path d="M-5 -7q-11 3-15-2 7-3 12-2Z" fill="${K.terra}"/>` +
  `<path d="M-2 -2.400V0M2.400 -2.400V0" stroke="${K.ochreS}" stroke-width="1.500" stroke-linecap="round"/>` +
  `<ellipse cx="-1" cy="-8" rx="8" ry="6" fill="#FBF3E2"/><path d="M2.400 -10q.600-7 3.600-10.500l4.600 2.400q-1 6-3.600 10.500Z" fill="#FBF3E2"/>` +
  `<path d="M-1 -2a8 6 0 0 0 7.400-8.400a12 9 0 0 1-9 8.300Z" fill="#E2D6BC"/><path d="M-7 -9q4-4.400 9-1-2.400 5-8.400 3.600Z" fill="${K.ochre}"/>` +
  `<circle cx="8" cy="-20.500" r="4.100" fill="#FBF3E2"/><path d="M4.800 -23.400q-.400-4 2-3.400.600-2.800 2.800-1.400 2.200-1.200 2.200 2.600Z" fill="${K.coral}"/><path d="M9.600 -17.600q1.800 3-.200 4.600-1.800-1.400-1.200-4Z" fill="${K.coral}"/>` +
  `<path d="M11.700 -22l5.200-1.800-3.800 3.200Z" fill="${K.ochre}"/><path d="M11.800 -19.800l4.400 1.200-4.400 .800Z" fill="${K.ochreS}"/><circle cx="9.200" cy="-21.400" r=".850" fill="${INK}"/>` +
  `<g fill="none" stroke="${INK}" stroke-width="1.400" stroke-linecap="round" opacity=".45"><path d="M20 -28q3 3.400 1 7.400"/><path d="M24 -30.500q4.400 5.400 1.400 11.600"/></g></g>`;

/** Night falls over everything drawn so far: one veil of dark blue. What shines is drawn after it. */
export const nightfall = (): string =>
  `<rect width="320" height="240" fill="#121A42" opacity=".56"/>`;

/** The crescent moon with its soft ring of light, and stars at the points given. */
export const moon = (x: number, y: number, r = 15): string =>
  `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 1.7)}" fill="#FFF6D6" opacity=".1"/>` +
  `<path d="M${n(x + r * 0.5)} ${n(y - r * 0.866)}A${n(r)} ${n(r)} 0 1 0 ${n(x + r * 0.5)} ${n(y + r * 0.866)}A${n(r * 0.95)} ${n(r * 0.95)} 0 0 1 ${n(x + r * 0.5)} ${n(y - r * 0.866)}Z" fill="#FFF3C9"/>`;
export const stars = (points: readonly (readonly [number, number])[]): string =>
  `<g fill="#FFF6D6">${points.map(([x, y], i) => (i % 3 === 0 ? `<path d="M${n(x)} ${n(y - 3.4)}l1 2.400 2.400 1-2.400 1-1 2.400-1-2.400-2.400-1 2.400-1Z"/>` : `<circle cx="${n(x)}" cy="${n(y)}" r="${n(i % 2 ? 1 : 1.4)}" opacity=".9"/>`)).join('')}</g>`;

/** A soft warm light around (x, y). */
export const glow = (x: number, y: number, r: number): string =>
  `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="#FFE08A" opacity=".14"/><circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.6)}" fill="#FFE08A" opacity=".16"/>`;

/** The lit windows of a cottage drawn with the same numbers, and the warm room behind its open door. */
export function houseLights(x: number, y: number, o: House): string {
  const yt = y - o.h;
  let s = '';
  for (const at of o.windows ?? []) {
    const w = o.winW ?? 17,
      h = o.winH ?? 19,
      wx = x + o.w * at,
      wy = yt + o.h * 0.6;
    s +=
      glow(wx, wy - h / 2, Math.max(w, h) * 1.25) +
      `<rect x="${n(wx - w / 2)}" y="${n(wy - h)}" width="${n(w)}" height="${n(h)}" rx="1" fill="#FFD866"/>` +
      `<path d="M${n(wx - w / 2)} ${n(wy - h)}h${n(w)}v${n(h * 0.42)}Z" fill="#fff" opacity=".3"/>` +
      `<path d="M${n(wx)} ${n(wy - h)}v${n(h)}M${n(wx - w / 2)} ${n(wy - h / 2)}h${n(w)}" stroke="#FFF6D6" stroke-width="1.600"/>`;
  }
  if (o.open && o.door !== null && o.door !== undefined) {
    const w = o.doorW ?? 20,
      h = Math.min(o.doorW ? 58 : 38, o.h * 0.74),
      dx = x + o.w * o.door;
    s +=
      glow(dx, y - h * 0.5, h * 0.8) +
      `<path d="M${n(dx - w / 2)} ${n(y)}V${n(y - h + w / 2)}a${n(w / 2)} ${n(w / 2)} 0 0 1 ${n(w)} 0V${n(y)}Z" fill="#F4C56B"/>` +
      `<path d="M${n(dx - w / 2 - 4)} ${n(y + 3.4)}h${n(w + 8)}l10 12h${n(-w - 28)}Z" fill="#FFE08A" opacity=".2"/>`;
  }
  return s;
}

/** The light of a street lamp that stands with its foot at (x, y): its glass, the air around it, the ground under it. */
export const lampLight = (x: number, y: number): string =>
  glow(x, y - 50, 26) +
  `<path d="M${n(x - 5)} ${n(y - 46)}h10l-2-9h-6Z" fill="#FFE9A3"/><ellipse cx="${n(x)}" cy="${n(y + 2)}" rx="30" ry="6" fill="#FFE08A" opacity=".2"/>`;

/* ------------------------------------------------------------------ things for the hand ----------------------- */

/** A loaf of bread, an apple, a lantern and a teddy bear, each drawn around the hand that holds it. */
export const loaf = (): string =>
  `<ellipse cx="0" cy="1" rx="9" ry="4.400" fill="${K.ochre}"/><path d="M-5 -.400l2 2.600M-1 -1l2 2.600M3 -.400l2 2.600" stroke="${K.ochreS}" stroke-width="1.300" stroke-linecap="round"/>`;
export const apple = (): string =>
  `<circle cx="0" cy="0" r="4.200" fill="${K.coral}"/><path d="M0 -4q2.600-3.400 5-1.600-2 2.400-5 1.600Z" fill="${K.leafS}"/>`;
export const lantern = (): string =>
  `<path d="M-3 3q3-5 6 0" fill="none" stroke="${INK}" stroke-width="1.300"/><rect x="-4" y="3" width="8" height="11" rx="1.800" fill="#3A3F58"/><rect x="-2.600" y="4.600" width="5.200" height="7.800" rx="1" fill="#FFE08A"/>` +
  glow(0, 8.5, 16);
export const teddy = (): string =>
  `<circle cx="-3" cy="1.500" r="1.900" fill="${K.woodS}"/><circle cx="3" cy="1.500" r="1.900" fill="${K.woodS}"/><circle cx="0" cy="4.400" r="4.200" fill="${K.wood}"/><ellipse cx="0" cy="12" rx="4.800" ry="5.400" fill="${K.wood}"/>` +
  `<circle cx="0" cy="5.600" r="1.700" fill="#F1DDB6"/><circle cx="-1.500" cy="3.600" r=".600" fill="${INK}"/><circle cx="1.500" cy="3.600" r=".600" fill="${INK}"/>`;
