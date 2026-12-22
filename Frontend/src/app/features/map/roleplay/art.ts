import { clean, DEFAULT, OPTIONS, type AvatarConfig } from '../art/avatar';
import type { RigDef } from './rig';
import type { SceneEnv } from './scene';

/*
 * Roleplay art (the prototype's roleplay/rp-art.js, ported as it was): the restaurant interior, the worker Podi rig,
 * the learner's side-view rig, the props. PLACEHOLDER ART (unapproved), drawn in code. Living Picture-Book language:
 * flat two-tone volumes (a lit copy offset toward the top-left light, clipped to the silhouette), rounded shapes, no
 * outlines on characters, no filters. Characters are layered rigs: every part is its own <g data-b> drawn in rig-local
 * rest coordinates (facing right, feet at 0,0) and placed by the engine's forward kinematics. Props carry their grip
 * point at 0,0. Branding is data: the concept name ("Mama Manu", unapproved, not a partner) or a neutral fallback.
 *
 * Layout (world 440 × 300, character feet on y 272). Reach drives the composition: Podi's arm reaches ~59, the
 * learner's ~49, so the service counter (x 166–256) is short enough to hand things across, the salad bar and sauce
 * bottles sit at Podi's end of it (as in a real shaormerie) and the make line behind Podi is at shoulder height.
 */

let uid = 0;
const id = (p: string): string => `rp${p}${String(++uid)}`;
/** Two-tone volume (as in dragon.js): shade fill + lit copy shifted toward the light, clipped to the silhouette. */
function two(d: string, lit: string, shadeC: string, dx: number, dy: number): string {
  const c = id('c');
  return `<g><clipPath id="${c}"><path d="${d}"/></clipPath><path d="${d}" fill="${shadeC}"/><g clip-path="url(#${c})"><path transform="translate(${dx} ${dy})" d="${d}" fill="${lit}"/></g></g>`;
}
const E = (cx: number, cy: number, rx: number, ry: number): string =>
  `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
/** Capsule between two points (limbs). */
const cap = (x1: number, y1: number, x2: number, y2: number, w: number): string => {
  const a = Math.atan2(y2 - y1, x2 - x1),
    nx = (-Math.sin(a) * w) / 2,
    ny = (Math.cos(a) * w) / 2,
    r = w / 2;
  const f = (v: number) => Math.round(v * 100) / 100;
  return `M${f(x1 + nx)} ${f(y1 + ny)}L${f(x2 + nx)} ${f(y2 + ny)}A${r} ${r} 0 0 0 ${f(x2 - nx)} ${f(y2 - ny)}L${f(x1 - nx)} ${f(y1 - ny)}A${r} ${r} 0 0 0 ${f(x1 + nx)} ${f(y1 + ny)}Z`;
};
const shade = (hex: string, k = -0.16): string => {
  const n = parseInt(hex.slice(1), 16),
    f = (v: number) =>
      Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)));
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
  CREAM = '#FBF8F3';
// Podi identity (same values as dragon.js)
const K = {
  lit: '#2A9A92',
  shade: '#1D8079',
  deep: '#127370',
  belly: '#FFE7A6',
  bellyS: '#F4CF7C',
  muz: '#5CB8AE',
  muzS: '#45A398',
  plate: '#FFC83D',
  plateS: '#E8A923',
  blush: '#F0877C',
  wing: '#3FB0A6',
  wingS: '#22857D',
  rib: '#FFD36B',
};
// restaurant materials: honey wood, mint/aqua tiles, terracotta, beige, peach, muted coral, tomato, lettuce
const C = {
  wall: '#F7E8D2',
  wallS: '#EEDABD',
  beam: '#C98F57',
  beamS: '#AE7442',
  tile: '#CFE9E1',
  grout: '#B9DDD3',
  terra: '#EBA88B',
  terraG: '#DC9176',
  wood: '#E3A35C',
  woodS: '#C98544',
  woodL: '#EDB674',
  top: '#FBF3E2',
  topS: '#E7D9BD',
  floorA: '#EFD3AE',
  floorB: '#E6C496',
  floorS: '#D9AE7E',
  coral: '#E8806A',
  coralS: '#CC6A55',
  tomato: '#E5533D',
  cabbage: '#D5EBA6',
  cabbageS: '#A9CF6C',
  lettuce: '#7CC15A',
  lettuceS: '#5EA243',
  cuc: '#4FA247',
  cucL: '#CFE8A4',
  bread: '#F1D7A0',
  breadS: '#DDB676',
  meat: '#B4673A',
  meatS: '#8E4A2B',
  kraft: '#D9B27C',
  kraftS: '#C39760',
  navy: '#2A3646',
  aqua: '#D7F0EE',
  glass: '#E4F6F4',
  beige: '#EFE2CC',
  beigeS: '#E2D0B2',
};
/** The floor line, the counter top and Podi's make-line top (world y). */
export const FLOOR = 272,
  CT = 192,
  PT = 183;
const SHELF = 150;

/** A rig's art and its definition. The learner's head also says where the bubble sits above it (topAt). */
export type RigArt = Readonly<{
  svg: string;
  def: RigDef & Readonly<{ topAt?: readonly [number, number] }>;
}>;

/* ================================================================== learner: side view built from the saved avatar */
export function learner(cfg?: AvatarConfig | null): RigArt {
  const O = OPTIONS,
    c = clean(cfg ?? DEFAULT);
  const skin = O.skin[c.skin] ?? '#E0B08A',
    skinD = shade(skin, -0.12),
    skinF = shade(skin, -0.18),
    hc = O.hairC[c.hairC] ?? '#5C4330',
    hcD = shade(hc, -0.22);
  const tc = O.topC[c.topC] ?? TEAL,
    tcD = shade(tc, -0.2),
    bc = O.bottomC[c.bottomC] ?? INK,
    bcD = shade(bc, -0.22);
  const tee = c.top === 'tee',
    sleeve = tee ? tc : shade(tc, -0.04),
    light = ['#F4EFE6', '#FFC83D'].includes(tc);
  const HX = 3,
    HY = -134,
    HR = 25;
  // ---- legs (near / far) with knees: thigh bone (hip → knee) + shin bone (knee → foot, shoe included)
  const leg = (far: boolean) => {
    const x = far ? -3 : 3,
      col = far ? bcD : bc,
      sk = far ? skinF : skin,
      shoe = far ? '#121A26' : INK;
    const thighFill = c.bottom === 'trousers' ? col : sk;
    const shinFill = c.bottom === 'trousers' ? col : sk;
    return {
      thigh:
        `<g data-b="leg${far ? 'F' : 'N'}"><path d="${cap(x, -61, x, -33, 12.4)}" fill="${thighFill}"/>` +
        (c.bottom === 'shorts'
          ? `<path d="M${x - 6.8} -63h13.6v15q0 3.2-3.2 3.2h-7.2q-3.2 0-3.2-3.2Z" fill="${col}"/>`
          : '') +
        `</g>`,
      shin:
        `<g data-b="shin${far ? 'F' : 'N'}"><path d="${cap(x, -34, x, -8, 10.8)}" fill="${shinFill}"/>` +
        `<path d="M${x - 5.8} -7q0-3.2 3-3.2h7.2q7.4 0 8.6 6.6q.4 3.6-3.2 3.6H${x - 3}q-2.8 0-2.8-2.8Z" fill="${shoe}"/>` +
        `<path d="M${x - 5.2} -1.4h16" stroke="${far ? '#2A3646' : '#3A4A60'}" stroke-width="1.6" stroke-linecap="round"/></g>`,
    };
  };
  const LF = leg(true),
    LN = leg(false);
  const skirt =
    c.bottom === 'skirt'
      ? `<path d="M-15 -66H16L21.4 -41Q22 -38 19 -38H-18Q-21 -38 -20.4 -41Z" fill="${bc}"/><path d="M-3 -63 -5 -40M9 -63l2 23" stroke="${bcD}" stroke-width="1.1"/>`
      : '';
  // ---- torso by top style
  const TORSO =
    'M-13 -100Q-15 -107 -7.5 -107.6H7.6Q15.4 -107 16.2 -99L17.2 -66Q17.2 -57 9 -57H-8Q-15.4 -57 -15.4 -65Z';
  let top = two(TORSO, tc, tcD, -3, -2.4);
  if (c.top === 'hoodie')
    top += `<path d="M-15.4 -99Q-21 -104 -16 -111Q-9 -114 -3 -108Q-8 -103 -15.4 -99Z" fill="${tcD}"/><path d="M1 -76h14.6v9q0 3-3 3H1Z" fill="${tcD}" opacity=".7"/><path d="M9 -106v9M12 -105v8" stroke="${light ? INK : CREAM}" stroke-width="1.1" stroke-linecap="round"/>`;
  else if (c.top === 'jacket')
    top += `<path d="M10.5 -107.4H15.6Q16.8 -100 17.2 -66Q17.2 -60 13 -58L10.5 -58Z" fill="${CREAM}"/><path d="M10.5 -107L14 -96L9 -93Z" fill="${tcD}"/><path d="M10.6 -92v32" stroke="${tcD}" stroke-width="1"/>`;
  else top += `<path d="M2 -107.4Q8 -103 14 -107" stroke="${tcD}" stroke-width="1.5" fill="none"/>`;
  // ---- arms (bones arm → fore → hand); hand shapes are variants, CSS shows the one in data-hand-near/far
  const hands = (x: number, y: number, col: string) => {
    const d = shade(col, -0.14);
    return (
      `<g class="lh lh-rest"><circle cx="${x}" cy="${y}" r="5.3" fill="${col}"/></g>` +
      `<g class="lh lh-grip"><circle cx="${x}" cy="${y}" r="5.5" fill="${col}"/><path d="M${x + 1} ${y - 4.6}q4.4 1.4 4.6 4.6" stroke="${d}" stroke-width="1.3" fill="none" stroke-linecap="round"/></g>` +
      `<g class="lh lh-open"><path d="M${x - 4.6} ${y - 3.4}q.6-3 4.6-3q4.2.2 4.8 3.6l.5 6q0 3.8-3.8 4.2H${x - 1}q-3.6-.4-3.8-3.8Z" fill="${col}"/><path d="M${x + 4.4} ${y - 0.6}l4.6-3q1.6-.9 2.2.6q.4 1.2-.9 2.1L${x + 5.4} ${y + 3}" fill="${col}"/></g>` +
      `<g class="lh lh-point"><circle cx="${x}" cy="${y}" r="5" fill="${col}"/><path d="${cap(x + 2, y - 1.6, x + 10.6, y - 1.6, 3.6)}" fill="${col}"/></g>` +
      `<g class="lh lh-wave"><path d="M${x - 4.6} ${y + 3}q.6 3 4.6 3q4.2-.2 4.8-3.6l.5-6q0-3.8-3.8-4.2H${x - 1}q-3.6.4-3.8 3.8Z" fill="${col}"/><path d="${cap(x - 3, y - 4, x - 4, y - 10, 2.6)}" fill="${col}"/><path d="${cap(x, y - 5, x, y - 11.4, 2.6)}" fill="${col}"/><path d="${cap(x + 3, y - 4, x + 4, y - 10, 2.6)}" fill="${col}"/></g>`
    );
  };
  const arm = (far: boolean) => {
    const x = far ? -4 : 4,
      s = far ? shade(sleeve, -0.18) : sleeve,
      sk = far ? skinF : skin,
      fore = tee ? sk : s;
    return {
      up: `<g data-b="arm${far ? 'F' : 'N'}"><path d="${cap(x, -101, x, -77, tee ? 11.6 : 11.2)}" fill="${tee ? sk : s}"/>${tee ? `<path d="${cap(x, -101, x, -88, 12.4)}" fill="${far ? shade(tc, -0.2) : tc}"/>` : ''}</g>`,
      fore: `<g data-b="fore${far ? 'F' : 'N'}"><path d="${cap(x, -78, x, -57, 9.8)}" fill="${fore}"/>${!tee ? `<path d="M${x - 5} -60.5h10" stroke="${shade(s, -0.14)}" stroke-width="2.2" stroke-linecap="round"/>` : ''}</g>`,
      hand: `<g data-b="hand${far ? 'F' : 'N'}" class="lhand lhand-${far ? 'far' : 'near'}">${hands(x, -52, sk)}</g>`,
    };
  };
  const AF = arm(true),
    AN = arm(false);
  // ---- head, 3/4 view facing right (the avatar's eyes, blush and smile stay recognisable)
  const hairBack = (() => {
    switch (c.hair) {
      case 'long':
        return `<path d="M-20 -146Q-26 -120 -22 -98Q-19 -92 -12 -94L-4 -110Q-10 -128 -6 -152Z" fill="${hc}"/><path d="M-18 -118Q-20 -104 -17 -96" stroke="${hcD}" stroke-width="1.4" fill="none"/>`;
      case 'bun':
        return `<circle cx="-15" cy="-157" r="9.5" fill="${hc}"/><circle cx="-17.5" cy="-159.5" r="3.4" fill="${shade(hc, 0.16)}" opacity=".5"/>`;
      case 'braids':
        return `<g fill="${hc}">${[-118, -111, -104, -97].map((y, i) => `<ellipse cx="${-19 - i * 0.6}" cy="${y}" rx="4" ry="4.4"/>`).join('')}</g><rect x="-24" y="-93.5" width="7.4" height="3.2" rx="1.6" fill="${YEL}"/>`;
      default:
        return '';
    }
  })();
  const capHair =
    'M-21.6 -122Q-27 -150 -3 -160.4Q20 -168 29.4 -146.4Q24.6 -149.2 19.6 -147Q13 -153.6 5 -150.6Q-4 -148 -9.4 -140Q-12.6 -133 -14.4 -123Q-17.6 -119 -21.6 -122Z';
  const hairFront = (() => {
    switch (c.hair) {
      case 'curly':
        return `<g fill="${hc}">${(
          [
            [-19, -128, 6.4],
            [-20, -140, 6.8],
            [-14, -151, 7],
            [-3, -158, 7.2],
            [9, -159, 7],
            [20, -153, 6.6],
            [27, -145, 5.2],
            [-8, -146, 5.6],
            [5, -149, 5.4],
            [-13, -135, 5],
          ] as const
        )
          .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`)
          .join('')}</g>`;
      case 'buzz':
        return `<path d="M-20.4 -126Q-24 -150 -2 -158.6Q19 -165 27.6 -147Q15 -153 1.6 -151Q-11 -147.6 -15.6 -136Q-17 -130 -20.4 -126Z" fill="${hc}" opacity=".9"/>`;
      case 'bun':
        return `<path d="M-21 -126Q-25 -151 -2 -159.6Q19 -166 28.4 -147Q16 -151.6 3.6 -149.8Q-9.6 -147 -15 -136Q-17 -130 -21 -126Z" fill="${hc}"/>`;
      case 'long':
      case 'braids':
        return `<path d="${capHair}" fill="${hc}"/><path d="M19 -150Q25 -145 27 -137" stroke="${hcD}" stroke-width="1.3" fill="none" stroke-linecap="round"/>`;
      default:
        return `<path d="${capHair}" fill="${hc}"/><path d="M8 -160Q16 -158 22 -151" stroke="${shade(hc, 0.25)}" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".5"/>`;
    }
  })();
  const hat = (() => {
    switch (c.hat) {
      case 'cap':
        return `<path d="M-20 -142Q-19 -165 4 -166Q24 -166 27 -146Z" fill="${TEAL}"/><path d="M18 -148.4Q32 -150 39 -145.4Q40 -142.6 36.6 -142.4L19 -142Z" fill="${shade(TEAL)}"/><circle cx="3" cy="-165.4" r="1.8" fill="${YEL}"/>`;
      case 'headphones':
        return `<path d="M-14 -130Q-14 -166 6 -164Q24 -162 22 -142" stroke="${INK}" stroke-width="3.4" fill="none" stroke-linecap="round"/><rect x="-13" y="-138" width="10" height="14" rx="4.4" fill="${TEAL}"/><rect x="-10.6" y="-135" width="3.6" height="8" rx="1.8" fill="${YEL}"/>`;
      case 'strawhat':
        return `<ellipse cx="4" cy="-150" rx="35" ry="6.4" fill="#E9C873"/><path d="M-12 -150Q-12 -170 4 -170Q20 -170 20 -150Z" fill="#F0D58E"/><path d="M-12 -155.6Q4 -151 20 -155.6V-151Q4 -146.6 -12 -151Z" fill="${TEAL}"/>`;
      case 'bandana':
        return `<path d="M-20 -142Q2 -156 27 -145L26.4 -139Q2 -148 -19.6 -136Z" fill="${TEAL}"/><circle cx="2" cy="-147.6" r="1.1" fill="${YEL}"/><circle cx="13" cy="-147" r="1.1" fill="${YEL}"/><path d="M-19 -139l-9-4 2.6 7-5 4 10-1.4Z" fill="${shade(TEAL)}"/>`;
      default:
        return '';
    }
  })();
  const eyewear =
    c.eyes === 'glasses'
      ? `<g fill="none" stroke="${INK}" stroke-width="1.5"><circle cx="9.4" cy="-135" r="5"/><circle cx="22" cy="-135.4" r="4.2"/><path d="M14.4 -135.4h3.4M4.4 -136L-6 -133"/></g>`
      : c.eyes === 'shades'
        ? `<g fill="${INK}"><rect x="3.6" y="-139.6" width="11.4" height="7.4" rx="3.2"/><rect x="17.4" y="-139.6" width="9" height="7" rx="3"/></g><path d="M4 -136.4l-9.4 3" stroke="${INK}" stroke-width="1.5"/><path d="M5.6 -137.4h3.4" stroke="#fff" stroke-opacity=".5" stroke-width="1.1" stroke-linecap="round"/>`
        : '';
  const hcl = id('h');
  const head =
    `<g data-b="head">` +
    hairBack +
    `<circle cx="-7.4" cy="-131" r="5.2" fill="${skinD}"/>` +
    `<clipPath id="${hcl}"><circle cx="${HX}" cy="${HY}" r="${HR}"/></clipPath><circle cx="${HX}" cy="${HY}" r="${HR}" fill="${skin}"/>` +
    `<path clip-path="url(#${hcl})" d="M-30 -150Q-14 -118 18 -104L-30 -100Z" fill="${INK}" opacity=".1"/>` +
    `<g class="lf-blush" style="opacity:var(--blush,.4)"><ellipse cx="6" cy="-126.4" rx="4" ry="2.6" fill="#E2725B" opacity=".55"/><ellipse cx="25" cy="-127" rx="2.6" ry="2.2" fill="#E2725B" opacity=".5"/></g>` +
    `<path d="M26.6 -133q2.6 2.6 .6 5.2" stroke="${skinD}" stroke-width="2" fill="none" stroke-linecap="round"/>` +
    `<g data-gaze><g class="le le-open"><ellipse cx="9.4" cy="-135" rx="2.7" ry="3.5" fill="${INK}"/><ellipse cx="21.6" cy="-135.4" rx="2.3" ry="3.2" fill="${INK}"/><circle cx="10.3" cy="-136.4" r=".95" fill="#fff"/><circle cx="22.4" cy="-136.7" r=".8" fill="#fff"/></g>` +
    `<g class="le le-wide"><ellipse cx="9.4" cy="-135.4" rx="3.3" ry="4.3" fill="${INK}"/><ellipse cx="21.6" cy="-135.8" rx="2.8" ry="3.9" fill="${INK}"/><circle cx="10.5" cy="-137" r="1.2" fill="#fff"/><circle cx="22.6" cy="-137.2" r="1" fill="#fff"/></g></g>` +
    `<g class="le le-happy" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"><path d="M6.4 -134.4q3-3.6 6 0"/><path d="M19.4 -134.8q2.4-3.2 4.8 0"/></g>` +
    `<g class="le le-closed" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"><path d="M6.6 -134.6q2.8 1.6 5.6 0"/><path d="M19.6 -135q2.2 1.4 4.4 0"/></g>` +
    `<g class="lb" fill="none" stroke="${hcD}" stroke-width="1.6" stroke-linecap="round"><path class="lb-neutral" d="M6.6 -141.6q3-1.6 6 0M19.6 -142q2.4-1.4 4.8 0"/>` +
    `<path class="lb-up" d="M6.4 -143.4q3-2.4 6.2-.6M19.4 -144q2.4-2 5-.4"/><path class="lb-worried" d="M6.6 -141q3.2-.2 6-2.4M19.8 -143.4q2.2 1.4 4.6 1.6"/><path class="lb-focus" d="M6.8 -140.4q3-.8 5.8.6M19.6 -140.4q2.4-.8 4.6-.2"/></g>` +
    `<g class="lm" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"><path class="lm-smile" d="M13.4 -125.4q3.8 3.4 7.6 0"/>` +
    `<path class="lm-flat" d="M14 -124.6h6"/><path class="lm-wavy" d="M13.2 -124.4q1.6-1.6 3.2 0t3.2 0t2.4 0"/>` +
    `<g class="lm-grin"><path d="M12.8 -126.4h8.8q-.6 5.6-4.4 5.6t-4.4-5.6Z" fill="${INK}" stroke="none"/><path d="M14.6 -123q2.6 1.6 5.2 0" stroke="#E2725B" stroke-width="1.6"/></g>` +
    `<g class="lm-talkA"><ellipse cx="17.2" cy="-124.6" rx="3" ry="2.3" fill="${INK}" stroke="none"/></g><g class="lm-talkO"><ellipse cx="17.2" cy="-124.6" rx="2" ry="2.6" fill="${INK}" stroke="none"/></g>` +
    `<g class="lm-talkE"><path d="M13.8 -125.6h6.8q-.4 2.8-3.4 2.8t-3.4-2.8Z" fill="${INK}" stroke="none"/></g><g class="lm-o"><ellipse cx="17.4" cy="-124.4" rx="1.9" ry="2.3" fill="${INK}" stroke="none"/></g></g>` +
    eyewear +
    hairFront +
    hat +
    `</g>`;
  // ---- extras
  const pack =
    c.extra === 'backpack'
      ? `<rect x="-27" y="-104" width="15" height="34" rx="6" fill="#E0A82A"/><rect x="-26" y="-101" width="7" height="27" rx="3.4" fill="${YEL}" opacity=".9"/><rect x="-25" y="-84" width="10" height="9" rx="3" fill="#C99322"/>`
      : '';
  const strap =
    c.extra === 'backpack'
      ? `<path d="M-12 -104Q2 -104 6 -98L5 -72" stroke="${YEL}" stroke-width="2.8" fill="none" stroke-linecap="round"/>`
      : '';
  const scarf =
    c.extra === 'scarf'
      ? `<path d="M-9 -110Q3 -104 13 -110L14 -104Q3 -98 -9 -104Z" fill="${YEL}"/><path d="M8 -104l3 15 4-1-2.4-15Z" fill="#E0A82A"/>`
      : '';
  const pin =
    c.extra === 'starpin'
      ? `<path d="M11.4 -93.6l1.3 2.7 2.9.4-2.1 2 .5 2.9-2.6-1.4-2.6 1.4.5-2.9-2.1-2 2.9-.4Z" fill="${YEL}" stroke="#E0A82A" stroke-width=".7" stroke-linejoin="round"/>`
      : '';
  const neck = `<rect x="-3.6" y="-112.6" width="8.4" height="8" rx="3" fill="${skinD}"/>`;
  const body = `<g data-b="body">${pack}${neck}${top}${strap}${scarf}${pin}</g>`;
  const svg =
    `<ellipse class="rp-shadow" cx="1" cy="0" rx="21" ry="4" fill="${INK}" opacity=".16"/>` +
    AF.up +
    AF.fore +
    AF.hand +
    `<g data-layer="learner-far"></g>` +
    LF.thigh +
    LF.shin +
    `<g data-b="hips">${skirt}</g>` +
    LN.thigh +
    LN.shin +
    body +
    head +
    AN.up +
    AN.fore +
    AN.hand +
    `<g data-layer="learner-near"></g>`;
  const def: RigArt['def'] = {
    bones: [
      { id: 'legF', p: [-3, -61] },
      { id: 'shinF', parent: 'legF', p: [-3, -34] },
      { id: 'legN', p: [3, -61] },
      { id: 'shinN', parent: 'legN', p: [3, -34] },
      { id: 'body', p: [1, -58] },
      { id: 'hips', parent: 'body', p: [1, -58] },
      { id: 'head', parent: 'body', p: [1, -109] },
      { id: 'armF', parent: 'body', p: [-4, -101] },
      { id: 'foreF', parent: 'armF', p: [-4, -78] },
      { id: 'handF', parent: 'foreF', p: [-4, -57] },
      { id: 'armN', parent: 'body', p: [4, -101] },
      { id: 'foreN', parent: 'armN', p: [4, -78] },
      { id: 'handN', parent: 'foreN', p: [4, -57] },
    ],
    arms: { near: ['armN', 'foreN', 'handN'], far: ['armF', 'foreF', 'handF'] },
    grip: { near: [4, -52], far: [-4, -52] },
    head: 'head',
    body: 'body',
    legs: ['legN', 'legF', 'shinN', 'shinF'],
    swing: [
      ['armN', 1],
      ['armF', -1],
    ],
    eyeAt: [15, -135],
    topAt: [3, -168],
    lookR: [1.6, 1.3],
    talkShapes: ['talkA', 'talkO', 'talkE', 'smile', 'talkA'],
    faces: {
      neutral: { eyes: 'open', brows: 'neutral', mouth: 'smile', blush: 0.35 },
      smile: { eyes: 'open', brows: 'neutral', mouth: 'smile', blush: 0.5 },
      happy: { eyes: 'happy', brows: 'up', mouth: 'grin', blush: 0.7 },
      think: { eyes: 'open', brows: 'focus', mouth: 'flat', blush: 0.3 },
      confused: { eyes: 'open', brows: 'worried', mouth: 'wavy', blush: 0.35 },
      surprised: { eyes: 'wide', brows: 'up', mouth: 'o', blush: 0.3 },
      sheepish: { eyes: 'happy', brows: 'worried', mouth: 'smile', blush: 0.85 },
      proud: { eyes: 'open', brows: 'up', mouth: 'grin', blush: 0.55 },
    },
  };
  return { svg, def };
}

/* ================================================================== worker Podi (always fully hatched in roleplay) */
export function podi(): RigArt {
  const hx = 12,
    hy = -122,
    r = 27;
  const mx = hx + r * 0.3,
    my = hy + r * 0.42,
    mrx = r * 0.74,
    mry = r * 0.4; // muzzle (dragon.js proportions)
  const horn = (x: number, y: number, s: number, tilt: number, back: boolean) =>
    `<g transform="rotate(${tilt} ${x} ${y})"><path d="M${x - s * 0.5} ${y}q${s * 0.2} ${-s * 1.5} ${s * 0.55} ${-s * 1.9}q${s * 0.45} ${s * 0.6} ${s * 0.45} ${s * 1.9}Z" fill="${back ? K.plateS : K.plate}"/>` +
    (back
      ? ''
      : `<path d="M${x + s * 0.1} ${y}q${s * 0.1} ${-s * 0.9} ${-s * 0.05} ${-s * 1.9}q${s * 0.45} ${s * 0.6} ${s * 0.45} ${s * 1.9}Z" fill="${K.plateS}"/>`) +
    `</g>`;
  const ex1 = hx - r * 0.36,
    ex2 = hx + r * 0.27,
    ey = hy - r * 0.1,
    ew = r * 0.15,
    eh = r * 0.2;
  const eye = (x: number, y: number, k = 1) =>
    `<ellipse cx="${x}" cy="${y}" rx="${ew * k}" ry="${eh * k}" fill="${INK}"/><circle cx="${x - ew * 0.35 * k}" cy="${y - eh * 0.4 * k}" r="${ew * 0.42 * k}" fill="#fff"/>`;
  const capD = 'M-2 -143.6Q0 -158 14 -158.6Q28 -158.4 30 -144.6Q15 -149 -2 -143.6Z';
  const head =
    `<g data-b="head">` +
    horn(hx - r * 0.42, hy - r * 0.74, r * 0.42, -18, true) +
    `<path d="M${hx - r * 0.95} ${hy - r * 0.1}l${-r * 0.34} ${-r * 0.3}l${r * 0.12} ${r * 0.46}Z" fill="${K.plate}"/><path d="M${hx - r * 0.9} ${hy + r * 0.22}l${-r * 0.3} ${-r * 0.05}l${r * 0.2} ${r * 0.3}Z" fill="${K.plateS}"/>` +
    two(E(hx, hy, r, r * 0.96), K.lit, K.shade, -r * 0.2, -r * 0.2) +
    two(E(mx, my, mrx, mry), K.muz, K.muzS, -r * 0.08, -r * 0.1) +
    `<g fill="${K.deep}"><ellipse cx="${mx + mrx * 0.42}" cy="${my - mry * 0.28}" rx="${r * 0.05}" ry="${r * 0.04}"/><ellipse cx="${mx + mrx * 0.72}" cy="${my - mry * 0.32}" rx="${r * 0.045}" ry="${r * 0.035}"/></g>` +
    `<ellipse class="pf-blush" style="opacity:var(--blush,.45)" cx="${hx - r * 0.62}" cy="${hy + r * 0.32}" rx="${r * 0.2}" ry="${r * 0.12}" fill="${K.blush}"/>` +
    `<g class="pm" stroke-linecap="round" stroke-linejoin="round">` +
    `<path class="pm-smile" d="M${mx - mrx * 0.15} ${my + mry * 0.25}q${mrx * 0.35} ${mry * 0.5} ${mrx * 0.72} ${-mry * 0.05}" fill="none" stroke="${INK}" stroke-width="${r * 0.065}"/>` +
    `<path class="pm-flat" d="M${mx - mrx * 0.05} ${my + mry * 0.38}h${mrx * 0.5}" fill="none" stroke="${INK}" stroke-width="${r * 0.06}"/>` +
    `<path class="pm-wavy" d="M${mx - mrx * 0.12} ${my + mry * 0.42}q${mrx * 0.14} ${-mry * 0.3} ${mrx * 0.28} 0t${mrx * 0.28} 0t${mrx * 0.2} -.4" fill="none" stroke="${INK}" stroke-width="${r * 0.06}"/>` +
    `<g class="pm-grin"><path d="M${mx - mrx * 0.2} ${my + mry * 0.1}h${mrx * 0.86}q${-mrx * 0.06} ${mry * 0.95} ${-mrx * 0.44} ${mry * 0.95}t${-mrx * 0.42} ${-mry * 0.95}Z" fill="${INK}"/><ellipse cx="${mx + mrx * 0.2}" cy="${my + mry * 0.82}" rx="${mrx * 0.2}" ry="${mry * 0.22}" fill="${K.blush}"/></g>` +
    `<g class="pm-laugh"><path d="M${mx - mrx * 0.26} ${my}h${mrx * 0.98}q${-mrx * 0.04} ${mry * 1.3} ${-mrx * 0.5} ${mry * 1.3}t${-mrx * 0.48} ${-mry * 1.3}Z" fill="${INK}"/><ellipse cx="${mx + mrx * 0.22}" cy="${my + mry * 1}" rx="${mrx * 0.24}" ry="${mry * 0.26}" fill="${K.blush}"/></g>` +
    `<g class="pm-o"><ellipse cx="${mx + mrx * 0.2}" cy="${my + mry * 0.5}" rx="${mrx * 0.15}" ry="${mry * 0.3}" fill="${INK}"/></g>` +
    `<g class="pm-talkA"><ellipse cx="${mx + mrx * 0.2}" cy="${my + mry * 0.45}" rx="${mrx * 0.26}" ry="${mry * 0.3}" fill="${INK}"/></g>` +
    `<g class="pm-talkO"><ellipse cx="${mx + mrx * 0.22}" cy="${my + mry * 0.45}" rx="${mrx * 0.17}" ry="${mry * 0.36}" fill="${INK}"/></g>` +
    `<g class="pm-talkE"><path d="M${mx - mrx * 0.1} ${my + mry * 0.25}h${mrx * 0.62}q-.4 ${mry * 0.5} ${-mrx * 0.31} ${mry * 0.5}t${-mrx * 0.31} ${-mry * 0.5}Z" fill="${INK}"/></g>` +
    `<path class="pm-smirk" d="M${mx + mrx * 0.02} ${my + mry * 0.42}q${mrx * 0.3} ${mry * 0.1} ${mrx * 0.56} ${-mry * 0.38}" fill="none" stroke="${INK}" stroke-width="${r * 0.065}"/></g>` +
    `<g data-gaze><g class="pe pe-open">${eye(ex1, ey)}${eye(ex2, ey - r * 0.02, 0.92)}</g><g class="pe pe-wide">${eye(ex1, ey - 1, 1.3)}${eye(ex2, ey - 1.4, 1.2)}</g>` +
    `<g class="pe pe-half">${eye(ex1, ey + 1)}${eye(ex2, ey + 0.6, 0.92)}</g></g>` +
    `<g class="pe pe-half"><path d="M${ex1 - ew * 1.5} ${ey - eh * 0.15}Q${ex1} ${ey - eh * 1.8} ${ex1 + ew * 1.5} ${ey - eh * 0.15}Z M${ex2 - ew * 1.4} ${ey - eh * 0.25}Q${ex2} ${ey - eh * 1.8} ${ex2 + ew * 1.4} ${ey - eh * 0.25}Z" fill="${K.lit}"/></g>` +
    `<g class="pe pe-happy" fill="none" stroke="${INK}" stroke-width="${r * 0.085}" stroke-linecap="round"><path d="M${ex1 - ew} ${ey + 1}q${ew} ${-eh * 1.3} ${2 * ew} 0"/><path d="M${ex2 - ew} ${ey + 0.5}q${ew} ${-eh * 1.3} ${2 * ew} 0"/></g>` +
    `<g class="pe pe-closed" fill="none" stroke="${INK}" stroke-width="${r * 0.07}" stroke-linecap="round"><path d="M${ex1 - ew} ${ey}q${ew} ${eh * 0.6} ${2 * ew} 0"/><path d="M${ex2 - ew} ${ey - 0.4}q${ew} ${eh * 0.6} ${2 * ew} 0"/></g>` +
    `<g class="pb" fill="none" stroke="${K.deep}" stroke-width="${r * 0.07}" stroke-linecap="round">` +
    `<path class="pb-neutral" d="M${ex1 - ew * 1.2} ${ey - eh * 1.75}q${ew * 1.2} ${-eh * 0.5} ${ew * 2.4} 0M${ex2 - ew * 1.1} ${ey - eh * 1.8}q${ew * 1.1} ${-eh * 0.5} ${ew * 2.2} 0"/>` +
    `<path class="pb-up" d="M${ex1 - ew * 1.2} ${ey - eh * 2.1}q${ew * 1.2} ${-eh * 0.9} ${ew * 2.4} -.2M${ex2 - ew * 1.1} ${ey - eh * 2.2}q${ew * 1.1} ${-eh * 0.9} ${ew * 2.2} -.2"/>` +
    `<path class="pb-worried" d="M${ex1 - ew * 1.2} ${ey - eh * 1.55}q${ew * 1.4} ${-eh * 0.1} ${ew * 2.4} ${-eh * 0.75}M${ex2 - ew * 1.1} ${ey - eh * 2.3}q${ew * 1} ${eh * 0.55} ${ew * 2.2} ${eh * 0.75}"/>` +
    `<path class="pb-focus" d="M${ex1 - ew * 1.2} ${ey - eh * 1.6}q${ew * 1.2} ${eh * 0.1} ${ew * 2.4} ${eh * 0.45}M${ex2 - ew * 1.1} ${ey - eh * 1.4}q${ew * 1.1} ${-eh * 0.35} ${ew * 2.2} ${-eh * 0.2}"/>` +
    `<path class="pb-one" d="M${ex1 - ew * 1.2} ${ey - eh * 1.6}q${ew * 1.2} ${eh * 0.1} ${ew * 2.4} ${eh * 0.3}M${ex2 - ew * 1.1} ${ey - eh * 2.35}q${ew * 1.1} ${-eh * 0.9} ${ew * 2.2} -.4"/></g>` +
    // service cap between the horns (cream with a coral band), then the front horn
    `<g><path d="${capD}" fill="${C.top}"/><path d="M-1.4 -146.4Q15 -151.4 29.6 -147.4L30 -144.6Q15 -149 -2 -143.6Z" fill="${C.coral}"/><path d="M27 -146.2q8-1.4 12.6 1.6q.6 2-2 2.2l-11 .4Z" fill="${C.topS}"/>` +
    `<circle cx="14" cy="-158.2" r="1.7" fill="${C.coral}"/><path d="M6 -154.6Q12 -157 20 -156" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".8"/></g>` +
    horn(hx + r * 0.36, hy - r * 0.8, r * 0.42, 16, false) +
    `</g>`;
  // body: pear torso, belly plates, back spikes, muted-coral waist apron with pocket pad, honey neckerchief, name badge.
  // The apron is a half apron: its hem ends where the stubby legs begin (the legs are drawn behind the torso, as in
  // dragon.js), and its bow sits on the waistband above the tail root so the tail leaves the body cleanly.
  const TORSO =
    'M4 -100C17 -100 27 -90 30 -72C33 -52 32 -32 23 -20C16 -11 -9 -11 -17 -20C-27 -32 -28 -56 -23 -74C-19 -90 -9 -100 4 -100Z';
  const spikes = [
    [-19.5, -86, 3.8, -55],
    [-24.6, -72, 3.8, -70],
    [-27, -56, 3.4, -82],
  ]
    .map(
      ([x = 0, y = 0, s = 0, a = 0]: readonly number[]) =>
        `<path transform="rotate(${a} ${x} ${y})" d="M${x - s} ${y + s * 0.4}L${x} ${y - s * 1.3}L${x + s} ${y + s * 0.4}Z" fill="${K.plate}"/>`,
    )
    .join('');
  const body =
    `<g data-b="body">${spikes}` +
    two(TORSO, K.lit, K.shade, -6, -3) +
    two(E(15, -58, 13.5, 27), K.belly, K.bellyS, -2.4, -3) +
    `<g stroke="${K.bellyS}" stroke-width="1.5" stroke-linecap="round" opacity=".8"><path d="M7 -76h15M5 -68h19M5 -60h20"/></g>` +
    two(
      'M-26 -47Q2 -52 33 -46L34.2 -33Q35 -19 28 -15.6Q9 -10.4 -5.6 -14.4L-5 -38Q-16 -40 -26 -40Z',
      C.coral,
      C.coralS,
      -2,
      -2,
    ) +
    `<path d="M-26.4 -47.6Q2 -53.6 33.6 -47.2L33.8 -42.4Q2 -48.6 -26.6 -42.4Z" fill="${C.coralS}"/>` +
    `<g fill="${C.coral}" stroke="${C.coralS}" stroke-width="1" stroke-linejoin="round"><path d="M-26.6 -46.2Q-31 -53.4 -36.4 -51.6Q-38.6 -49.4 -35.6 -46.6Q-31.8 -44.8 -26.6 -45.2Z"/>` +
    `<path d="M-26.6 -45Q-33.6 -44.2 -36.8 -41.8Q-37 -39.4 -34.2 -40Q-30 -41.4 -26.6 -43.8Z"/></g><ellipse cx="-27.2" cy="-45.2" rx="2.3" ry="2.7" fill="${C.coralS}"/>` +
    `<rect x="10" y="-35" width="17" height="13" rx="3" fill="${C.top}"/><g data-pocketpad><rect x="12.4" y="-40" width="7.4" height="8" rx="1.2" fill="#fff"/><path d="M13.6 -37.4h5M13.6 -35.4h5" stroke="${TEAL}" stroke-width=".8"/></g><path d="M22.6 -42.6l1.4 9" stroke="${YEL}" stroke-width="2.2" stroke-linecap="round"/>` +
    `<path d="M10 -35h17" stroke="${C.topS}" stroke-width="1.4"/>` +
    `<path d="M-4 -99Q11 -91 27 -97L21 -86Q15 -79 9 -75Q4 -85 -4 -99Z" fill="${YEL}"/><path d="M9 -75Q12 -83 21 -86L24 -91Q15 -85 9 -75Z" fill="${K.plateS}"/><circle cx="8.6" cy="-93" r="3.6" fill="${K.plateS}"/>` +
    `<rect x="-2" y="-50.6" width="12" height="6.6" rx="2.4" fill="${C.top}"/><path d="M1 -47.2h6" stroke="${TEAL}" stroke-width="1.3" stroke-linecap="round"/></g>`;
  const wing = (n: boolean) => {
    const d = n
      ? 'M-8 -86C-19 -96 -27 -110 -26 -126C-34 -116 -40 -103 -38 -89C-34 -91 -30 -89 -28 -84C-22 -87 -15 -86 -8 -86Z'
      : 'M-13 -90C-22 -100 -30 -112 -30 -126C-36 -116 -41 -104 -40 -92C-36 -94 -32 -92 -30 -88C-25 -90 -19 -89 -13 -90Z';
    return (
      `<g data-b="wing${n ? 'N' : 'F'}">` +
      two(d, n ? K.wing : K.wingS, n ? K.wingS : '#1A6F69', -2, -2) +
      `<path d="${n ? 'M-10 -87L-25 -121M-12 -87l-20 -6' : 'M-15 -91L-29 -121M-16 -90l-18 -4'}" fill="none" stroke="${K.rib}" stroke-width="1.6" stroke-linecap="round" opacity=".9"/></g>`
    );
  };
  // near foot: full foot with three toe claws; far foot (one stride behind, in shade): a shorter foot with two claws
  // that ends before the near heel, so the feet never read as one foot with toes at both ends
  const foot = (x: number, far: boolean) =>
    far
      ? `<path d="${cap(x, -29, x, -9, 14)}" fill="#0F625E"/><path d="M${x - 8} -12h10q7 0 8 6.4q.4 4.6-3.4 5.6H${x - 6}q-3 0-3-3Z" fill="#0F625E"/>` +
        `<g fill="${K.bellyS}"><circle cx="${x + 3.4}" cy="-.6" r="1.8"/><circle cx="${x + 7.4}" cy="-1.4" r="1.7"/></g>`
      : `<path d="${cap(x, -29, x, -9, 15)}" fill="${K.deep}"/><path d="M${x - 8} -12h12q9 0 10 7q.4 5-4 5H${x - 6}q-3 0-3-3Z" fill="${K.deep}"/>` +
        `<g fill="${K.belly}"><circle cx="${x + 6}" cy="-.4" r="2"/><circle cx="${x + 11}" cy="-.8" r="2"/><circle cx="${x + 15.6}" cy="-2.2" r="1.8"/></g>`;
  // three-fingered dragon hand variants: rest, grip, open, point, wave
  const hand = (x: number, y: number, col: string, colS: string) =>
    `<g class="ph ph-rest"><circle cx="${x}" cy="${y}" r="7" fill="${col}"/><g fill="${colS}"><circle cx="${x - 3.2}" cy="${y + 5.6}" r="2.2"/><circle cx="${x + 0.6}" cy="${y + 6.4}" r="2.2"/><circle cx="${x + 4.2}" cy="${y + 5}" r="2.1"/></g></g>` +
    `<g class="ph ph-grip"><circle cx="${x}" cy="${y}" r="7.4" fill="${col}"/><path d="M${x + 2} ${y - 6}q5.4 2 5.4 6.6" stroke="${colS}" stroke-width="2" fill="none" stroke-linecap="round"/></g>` +
    `<g class="ph ph-open"><path d="M${x - 6.4} ${y - 2}q0-6 6.4-6.6q6.4.4 6.6 6.6v5q0 5-5 5.4h-3q-5-.4-5-5.4Z" fill="${col}"/><g fill="${col}"><circle cx="${x - 4.8}" cy="${y + 8.6}" r="2.4"/><circle cx="${x}" cy="${y + 9.8}" r="2.4"/><circle cx="${x + 4.8}" cy="${y + 8.6}" r="2.3"/></g><path d="M${x + 6} ${y - 1}l5-4q2-1.2 2.8.6q.4 1.4-1 2.6l-5.6 5" fill="${col}"/></g>` +
    `<g class="ph ph-point"><circle cx="${x}" cy="${y}" r="7" fill="${col}"/><path d="${cap(x + 3, y - 1, x + 15, y - 1, 4.6)}" fill="${col}"/><circle cx="${x + 15}" cy="${y - 1}" r="1.4" fill="${K.belly}"/></g>` +
    `<g class="ph ph-wave"><path d="M${x - 6.4} ${y + 2}q0 6 6.4 6.6q6.4-.4 6.6-6.6v-5q0-5-5-5.4h-3q-5 .4-5 5.4Z" fill="${col}"/><g fill="${col}"><circle cx="${x - 4.8}" cy="${y - 8.4}" r="2.4"/><circle cx="${x}" cy="${y - 9.6}" r="2.4"/><circle cx="${x + 4.8}" cy="${y - 8.4}" r="2.3"/></g></g>`;
  // arms: shoulder → elbow 27, elbow → grip 30 (a working dragon reaches across the counter)
  const arm = (far: boolean) => {
    const x = far ? -6 : 16,
      col = far ? K.shade : K.lit,
      colS = far ? '#18706A' : K.shade;
    return {
      up: `<g data-b="arm${far ? 'F' : 'N'}"><path d="${cap(x, -86, x, -58, 13.6)}" fill="${col}"/>${far ? '' : `<path d="${cap(x - 2.6, -84, x - 2.6, -64, 4.4)}" fill="#3FB0A6" opacity=".6"/>`}</g>`,
      fore: `<g data-b="fore${far ? 'F' : 'N'}"><path d="${cap(x, -59, x, -34, 12.4)}" fill="${col}"/></g>`,
      hand: `<g data-b="hand${far ? 'F' : 'N'}" class="phand phand-${far ? 'far' : 'near'}">${hand(x, -28, col, colS)}</g>`,
    };
  };
  const AF = arm(true),
    AN = arm(false);
  const tail =
    `<g data-b="tail1">` +
    two(
      'M-16 -42C-30 -42 -42 -36 -50 -24C-53 -19 -50 -14 -45 -16C-37 -21 -29 -26 -18 -27Z',
      K.lit,
      K.shade,
      -1,
      -2.5,
    ) +
    `</g>` +
    `<g data-b="tail2">` +
    two(
      'M-48 -25C-54 -16 -62 -12 -72 -16C-78 -19 -80 -26 -78 -32C-74 -27 -68 -24 -62 -26C-56 -28 -52 -32 -50 -34Z',
      K.lit,
      K.shade,
      -1,
      -2,
    ) +
    `<path d="M-78 -31l-4.6-8.4 9 2.4Z" fill="${K.plate}"/><path d="M-77 -31l-1.6 4 4.4-.8Z" fill="${K.plateS}"/></g>`;
  // Depth (back → front): far wing, tail, far leg, far arm, near leg, torso + apron, near wing, head, near arm.
  // Both legs sit behind the torso (their hip pivots stay hidden through leans, bobs and the walk cycle); the far
  // foot stands a step behind the near one so the two feet read as a stable stance at phone size.
  const svg =
    `<ellipse class="rp-shadow" cx="2" cy="0" rx="33" ry="4.6" fill="${INK}" opacity=".15"/>` +
    wing(false) +
    tail +
    `<g data-b="legF">${foot(-10, true)}</g>` +
    AF.up +
    AF.fore +
    AF.hand +
    `<g data-layer="podi-far"></g>` +
    `<g data-b="legN">${foot(11, false)}</g>` +
    body +
    wing(true) +
    head +
    AN.up +
    AN.fore +
    AN.hand +
    `<g data-layer="podi-near"></g>`;
  const def: RigArt['def'] = {
    bones: [
      { id: 'legF', p: [-10, -26] },
      { id: 'legN', p: [11, -26] },
      { id: 'body', p: [4, -14] },
      { id: 'tail1', parent: 'body', p: [-18, -34] },
      { id: 'tail2', parent: 'tail1', p: [-48, -24] },
      { id: 'wingF', parent: 'body', p: [-13, -90] },
      { id: 'wingN', parent: 'body', p: [-8, -86] },
      { id: 'head', parent: 'body', p: [8, -97] },
      { id: 'armF', parent: 'body', p: [-6, -86] },
      { id: 'foreF', parent: 'armF', p: [-6, -59] },
      { id: 'handF', parent: 'foreF', p: [-6, -34] },
      { id: 'armN', parent: 'body', p: [16, -86] },
      { id: 'foreN', parent: 'armN', p: [16, -59] },
      { id: 'handN', parent: 'foreN', p: [16, -34] },
    ],
    arms: { near: ['armN', 'foreN', 'handN'], far: ['armF', 'foreF', 'handF'] },
    grip: { near: [16, -29], far: [-6, -29] },
    head: 'head',
    body: 'body',
    tail: ['tail1', 'tail2'],
    wings: ['wingF', 'wingN'],
    legs: ['legN', 'legF', null, null],
    eyeAt: [12, -125],
    topAt: [12, -162],
    lookR: [2.2, 1.8],
    talkShapes: ['talkA', 'talkO', 'talkE', 'smile', 'talkA', 'grin'],
    faces: {
      neutral: { eyes: 'open', brows: 'neutral', mouth: 'smile', blush: 0.35, tail: 0.5 },
      friendly: { eyes: 'open', brows: 'neutral', mouth: 'grin', blush: 0.5, tail: 0.8 },
      curious: { eyes: 'open', brows: 'one', mouth: 'o', blush: 0.3, tail: 0.4 },
      confused: { eyes: 'half', brows: 'worried', mouth: 'wavy', blush: 0.3, tail: 0.25 },
      surprised: { eyes: 'wide', brows: 'up', mouth: 'o', blush: 0.3, tail: 0 },
      amused: { eyes: 'happy', brows: 'up', mouth: 'laugh', blush: 0.65, tail: 1 },
      smirk: { eyes: 'open', brows: 'one', mouth: 'smirk', blush: 0.5, tail: 0.7 },
      encouraging: { eyes: 'open', brows: 'up', mouth: 'grin', blush: 0.55, tail: 0.8 },
      happy: { eyes: 'happy', brows: 'neutral', mouth: 'grin', blush: 0.7, tail: 1.1 },
      celebrate: { eyes: 'happy', brows: 'up', mouth: 'laugh', blush: 0.85, tail: 1.5 },
      thinking: { eyes: 'half', brows: 'focus', mouth: 'flat', blush: 0.3, tail: 0.3 },
      focus: { eyes: 'open', brows: 'focus', mouth: 'smile', blush: 0.35, tail: 0.4 },
    },
  };
  return { svg, def };
}

/** What the restaurant is drawn for: the brand, the learner's look, the detail level. */
export type RestaurantOptions = Readonly<{
  brand?: string;
  avatar?: AvatarConfig | null;
  lite?: boolean;
}>;

/* ================================================================== props (grip point at 0,0) */
export const PROPS = {
  flatbread: () =>
    `<g data-part="bread"><path d="M-21 1Q-22 -3.4 -17 -4.2Q0 -6.4 17 -4.2Q22 -3.4 21 1Q0 4.4 -21 1Z" fill="${C.bread}"/><path d="M-21 1Q0 4.4 21 1Q20 3.4 16 3.6Q0 5.4 -16 3.6Q-20 3.4 -21 1Z" fill="${C.breadS}"/>` +
    `<g fill="#CFA25E" opacity=".7"><ellipse cx="-11" cy="-2.6" rx="2" ry=".8"/><ellipse cx="4" cy="-3.4" rx="2.4" ry=".9"/><ellipse cx="13" cy="-2.2" rx="1.6" ry=".7"/></g></g>`,
  wrapFill: () =>
    `<g data-part="meat" style="display:none"><g fill="${C.meat}"><rect x="-14" y="-8.6" width="9" height="4.4" rx="2.2" transform="rotate(-8 -10 -6)"/><rect x="-5" y="-9.4" width="10" height="4.6" rx="2.3" transform="rotate(6 0 -7)"/><rect x="5" y="-8.4" width="9" height="4.2" rx="2.1" transform="rotate(-5 9 -6)"/></g><g fill="${C.meatS}"><rect x="-11" y="-6" width="7" height="2" rx="1"/><rect x="1" y="-6.4" width="7" height="2" rx="1"/></g></g>` +
    `<g data-part="cabbage" style="display:none" fill="none" stroke-linecap="round"><path d="M-15 -9q3-3 6 0t6 0t6 0t6 0t6 0" stroke="${C.cabbageS}" stroke-width="2.6"/><path d="M-13 -11q3-2.4 6 0t6 0t6 0t6 0" stroke="${C.cabbage}" stroke-width="2.4"/></g>` +
    `<g data-part="tomato" style="display:none"><g fill="${C.tomato}"><path d="M-12 -10.4a4.2 4.2 0 0 1 8.4 0Z"/><path d="M-1 -11.4a4.4 4.4 0 0 1 8.8 0Z"/><path d="M9 -10.4a4 4 0 0 1 8 0Z"/></g><g fill="#F6A592"><circle cx="-7.8" cy="-11.8" r="1"/><circle cx="3.4" cy="-12.8" r="1"/><circle cx="13" cy="-11.8" r=".9"/></g></g>` +
    `<g data-part="cucumber" style="display:none"><g fill="${C.cuc}"><ellipse cx="-6" cy="-13.4" rx="3.8" ry="2.7"/><ellipse cx="6.4" cy="-14" rx="3.8" ry="2.7"/><ellipse cx="15" cy="-12.2" rx="3.4" ry="2.5"/></g><g fill="${C.cucL}"><ellipse cx="-6" cy="-13.6" rx="2.5" ry="1.7"/><ellipse cx="6.4" cy="-14.2" rx="2.5" ry="1.7"/><ellipse cx="15" cy="-12.4" rx="2.2" ry="1.5"/></g></g>` +
    `<path data-part="sauceR" style="display:none" d="M-14 -15.6l4 2.8 4-3.2 4 3.2 4-3.2 4 3.2 4-3.2 4 2.8" fill="none" stroke="#D94430" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path data-part="sauceC" style="display:none" d="M-12 -17.8l4 2.6 4-3.2 4 3.2 4-3.2 4 3.2 4-3.2 3 2" fill="none" stroke="#F5DC8E" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  rolled: () =>
    `<g data-part="rolled" style="display:none"><path d="M-22 -9Q-24 -9 -24 -6.4V-1.6Q-24 1 -22 1H21Q24 1 24 -2V-6Q24 -9 21 -9Z" fill="${C.bread}"/>` +
    `<path d="M-6 -10.4H22Q25 -10.4 25 -7.4V-.6Q25 2.4 22 2.4H-6Z" fill="${C.top}"/><path d="M-6 -6.6H25" stroke="${TEAL}" stroke-width="1.6"/><path d="M-6 -4.2H25" stroke="${YEL}" stroke-width="1"/>` +
    `<circle cx="-24.2" cy="-6.4" r="2" fill="${C.cabbage}"/><circle cx="-25" cy="-3" r="1.8" fill="${C.tomato}"/><circle cx="-23.4" cy="-1" r="1.6" fill="${C.cuc}"/><circle cx="-22.6" cy="-8.6" r="1.4" fill="${C.meat}"/><path d="M-24.6 -4.6q1.4-1 2.6 0" stroke="#D94430" stroke-width="1.2" fill="none"/></g>`,
  pinch: (kind: string) =>
    kind === 'cabbage'
      ? `<g fill="none" stroke-linecap="round"><path d="M-6 0q2-3 4 0t4 0t4 0" stroke="${C.cabbageS}" stroke-width="2.8"/><path d="M-5 -2.4q2-2.4 4 0t4 0" stroke="${C.cabbage}" stroke-width="2.6"/></g>`
      : kind === 'tomato'
        ? `<g fill="${C.tomato}"><path d="M-7 1a3.8 3.8 0 0 1 7.6 0Z"/><path d="M-1 -1a3.8 3.8 0 0 1 7.6 0Z"/></g><g fill="#F6A592"><circle cx="-3.2" cy="-.2" r=".9"/><circle cx="2.8" cy="-2.2" r=".9"/></g>`
        : kind === 'cucumber'
          ? `<g fill="${C.cuc}"><ellipse cx="-3.4" cy="0" rx="3.6" ry="2.6"/><ellipse cx="3.4" cy="-1.6" rx="3.6" ry="2.6"/></g><g fill="${C.cucL}"><ellipse cx="-3.4" cy="-.2" rx="2.3" ry="1.6"/><ellipse cx="3.4" cy="-1.8" rx="2.3" ry="1.6"/></g>`
          : `<g fill="${C.meat}"><rect x="-7" y="-2.6" width="8" height="4" rx="2" transform="rotate(-10 -3 -.6)"/><rect x="0" y="-3.4" width="8" height="4" rx="2" transform="rotate(8 4 -1.4)"/></g>`,
  apple: (lit?: boolean) =>
    `<path d="M0 -6.4C-4.8 -9 -9 -6 -8.6 -.6C-8.2 4.6 -4.2 8 0 6.6C4.2 8 8.2 4.6 8.6 -.6C9 -6 4.8 -9 0 -6.4Z" fill="${lit ? '#E8513F' : '#D8402F'}"/><path d="M-6.4 -3.6Q-6 -6.6 -2.6 -6.6" stroke="#F58C76" stroke-width="1.8" fill="none" stroke-linecap="round"/>` +
    `<path d="M0 -6.4q.4-3 2-4.4" stroke="#7A4A26" stroke-width="1.5" fill="none" stroke-linecap="round"/><path d="M1.6 -9.6q4.4-2.4 6.6.6q-3.6 2-6.6-.6Z" fill="${C.lettuce}"/>`,
  garlic: () =>
    `<path d="M0 -8.4Q-1 -4 -6.6 -2Q-9.4 3 -6 6.4Q0 9 6 6.4Q9.4 3 6.6 -2Q1 -4 0 -8.4Z" fill="#F7F1E4"/><path d="M0 -6Q-2.4 2 -1.6 7.6M0 -6Q2.6 2 2 7.6M-4.4 -1.6Q-6 3 -4 6.8M4.4 -1.6Q6 3 4 6.8" stroke="#D6B8D4" stroke-width="1" fill="none"/><path d="M-1 -8.4q1-3 2.6-3.4" stroke="#C9B48A" stroke-width="1.4" fill="none" stroke-linecap="round"/>`,
  cucumberWhole: () =>
    `<path d="${cap(-15, 0, 15, 0, 8.8)}" fill="${C.cuc}"/><path d="${cap(-13, -2, 13, -2, 2.6)}" fill="#7CC15A" opacity=".75"/><g fill="#3D8636"><circle cx="-7" cy="1.6" r=".8"/><circle cx="1" cy="1" r=".8"/><circle cx="8" cy="1.4" r=".8"/></g><path d="M15 -1l3.2-1.4" stroke="#7A4A26" stroke-width="1.4" stroke-linecap="round"/>`,
  cutlery: () =>
    `<g transform="rotate(-8)"><rect x="-5.6" y="2" width="3" height="11" rx="1.4" fill="${TEAL}"/><path d="M-6.4 2v-8q0-2 1.6-2.4q1.6.4 1.6 2.4v8" fill="#E6E2D8"/><path d="M-7 -6.6v-5M-5.4 -6.6v-5M-3.8 -6.6v-5" stroke="#E6E2D8" stroke-width="1" stroke-linecap="round"/></g>` +
    `<g transform="rotate(10)"><rect x="2.4" y="2" width="3" height="11" rx="1.4" fill="${TEAL}"/><path d="M2.6 2h2.8v-13q-2.8 1-2.8 5Z" fill="#E6E2D8"/></g>`,
  bottle: (red?: boolean) =>
    `<path d="M-5 -10Q-5 -13 -2.6 -13H2.6Q5 -13 5 -10V8Q5 11 2 11H-2Q-5 11 -5 8Z" fill="${red ? '#D94430' : '#F3DE97'}"/><path d="M-5 -10Q-5 -13 -2.6 -13H0V11H-2Q-5 11 -5 8Z" fill="${red ? '#E8634E' : '#FAEDB8'}"/>` +
    `<rect x="-4" y="-16.6" width="8" height="4.4" rx="1.6" fill="${red ? C.top : '#E8A923'}"/><path d="M-1.2 -16.6L-.4 -21.6H.4L1.2 -16.6Z" fill="${red ? C.top : '#E8A923'}"/>` +
    `<rect x="-3.2" y="-4" width="6.4" height="6.4" rx="1.6" fill="${C.top}" opacity=".92"/><path d="M-1.6 -.8h3.2" stroke="${red ? '#C43F2C' : '#B8862B'}" stroke-width="1.2" stroke-linecap="round"/>`,
  pad: () =>
    `<rect x="-5" y="-6.4" width="10" height="12.8" rx="1.4" fill="#fff"/><rect x="-5" y="-6.4" width="10" height="3" rx="1.2" fill="${C.coral}"/><path d="M-3 -.6h6M-3 1.8h6M-3 4.2h4" stroke="${TEAL}" stroke-width=".9" stroke-linecap="round"/>`,
  ticket: () =>
    `<path d="M-4.6 -6h9.2v11.2l-1.5-1.1-1.5 1.1-1.5-1.1-1.5 1.1-1.6-1.1-1.6 1.1Z" fill="#fff"/><path d="M-2.8 -3h5.6M-2.8 -.6h5.6M-2.8 1.8h3.4" stroke="${C.coral}" stroke-width=".9" stroke-linecap="round"/>`,
  card: () =>
    `<rect x="-9" y="-5.8" width="18" height="11.6" rx="2.4" fill="${TEAL}"/><rect x="-9" y="-5.8" width="18" height="4" rx="2" fill="#2A9A8F"/><rect x="-6.6" y="-1.4" width="4.6" height="3.6" rx=".9" fill="${YEL}"/><path d="M3 -1.4q1.4 1.8 0 3.6M5.2 -2.6q2.4 3 0 6" stroke="${CREAM}" stroke-width=".9" fill="none" stroke-linecap="round"/>`,
  terminal: () =>
    `<path d="M-8 -14Q-8 -17 -5 -17H5Q8 -17 8 -14V12Q8 15 5 15H-5Q-8 15 -8 12Z" fill="${C.navy}"/><path d="M-8 -14Q-8 -17 -5 -17H0V15H-5Q-8 15 -8 12Z" fill="#344457"/>` +
    `<rect x="-5.6" y="-14" width="11.2" height="10" rx="1.6" fill="${C.aqua}"/><g fill="#8FA3B8"><circle cx="-3.4" cy="0" r="1.1"/><circle cx="0" cy="0" r="1.1"/><circle cx="3.4" cy="0" r="1.1"/><circle cx="-3.4" cy="3.6" r="1.1"/><circle cx="0" cy="3.6" r="1.1"/><circle cx="3.4" cy="3.6" r="1.1"/></g>` +
    `<rect x="-3.6" y="7.4" width="7.2" height="3" rx="1.2" fill="${YEL}"/>` +
    `<g data-part="twave"><path d="M-2 -10.4q1.6 1.4 0 3M.2 -11.6q2.6 2.6 0 5.4M2.4 -12.6q3.6 3.6 0 7.4" stroke="${TEAL}" stroke-width=".9" fill="none" stroke-linecap="round"/></g>` +
    `<g data-part="tprice" style="display:none"><rect x="-5.6" y="-14" width="11.2" height="10" rx="1.6" fill="#EAF8F1"/><text x="0" y="-7.2" text-anchor="middle" class="rp-t" font-size="4.4" font-weight="800" fill="${INK}">20 lei</text></g>` +
    `<g data-part="tok" style="display:none"><rect x="-5.6" y="-14" width="11.2" height="10" rx="1.6" fill="#DFF5EA"/><circle cx="0" cy="-9" r="3.6" fill="#2A9A8F"/><path d="M-1.8 -9l1.2 1.3 2.4-2.6" stroke="#fff" stroke-width="1.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`,
  plate: () =>
    `<path d="M-20 -2Q-20 -4 -16 -4H16Q20 -4 20 -2L17 2Q16 3 13 3H-13Q-16 3 -17 2Z" fill="${CREAM}"/><path d="M-17 2Q-16 3 -13 3H13Q16 3 17 2L18 .6H-18Z" fill="#E4DCCB"/><path d="M-16 -4H16" stroke="${TEAL}" stroke-width="1.2" opacity=".55"/>`,
  bag: () =>
    `<path d="M-9 -12H9L10 10Q10 12 8 12H-8Q-10 12 -10 10Z" fill="${C.kraft}"/><path d="M0 -12H9L10 10Q10 12 8 12H0Z" fill="${C.kraftS}"/><path d="M-9 -12l2 -3h14l2 3" fill="${C.kraftS}"/>` +
    `<path d="M-4 -12q0-6 4-6t4 6" stroke="#8E6A3C" stroke-width="1.4" fill="none"/><circle cx="-1" cy="0" r="3.4" fill="${TEAL}"/><path d="M-2.6 0h3.2" stroke="${CREAM}" stroke-width="1.1" stroke-linecap="round"/>`,
  // side view of a cafeteria tray (its depth, ~46 long), plate, the rolled shaorma in paper and a napkin
  tray: () =>
    `<path d="M-22 -3H22Q24 -3 23.4 -1L22 2Q21.4 4 19 4H-19Q-21.4 4 -22 2L-23.4 -1Q-24 -3 -22 -3Z" fill="#2A9A8F"/><path d="M-22 1H22L21.4 2.6Q21 4 19 4H-19Q-21 4 -21.4 2.6Z" fill="${TEAL}"/>` +
    `<g data-part="trayPlate" transform="translate(-3 -5.2) scale(.8)"><path d="M-20 -2Q-20 -4 -16 -4H16Q20 -4 20 -2L17 2Q16 3 13 3H-13Q-16 3 -17 2Z" fill="${CREAM}"/><path d="M-17 2Q-16 3 -13 3H13Q16 3 17 2L18 .6H-18Z" fill="#E4DCCB"/></g>` +
    `<g data-part="trayWrap" style="display:none" transform="translate(-3 -8.2) scale(.8)"><path d="M-17 -7Q-19 -7 -19 -5V-1Q-19 1 -17 1H16Q19 1 19 -1.6V-4.6Q19 -7 16 -7Z" fill="${C.bread}"/><path d="M-4 -8.4H17Q20 -8.4 20 -5.6V-.6Q20 2 17 2H-4Z" fill="${C.top}"/><path d="M-4 -5.2H20" stroke="${TEAL}" stroke-width="1.5"/><path d="M-4 -3H20" stroke="${YEL}" stroke-width="1"/>` +
    `<circle cx="-19" cy="-4.6" r="1.9" fill="${C.cabbage}"/><circle cx="-19.6" cy="-1.6" r="1.7" fill="${C.tomato}"/><circle cx="-18" cy="-6.8" r="1.3" fill="${C.meat}"/><path d="M-19.6 -3.4q1-1 2.2 0" stroke="#D94430" stroke-width="1" fill="none"/></g>` +
    `<g data-part="napkin" transform="translate(17.4 -4.4) scale(.8)"><path d="M-5 0L0 -4L5 0L0 4Z" fill="${YEL}"/><path d="M-5 0L0 4L5 0Z" fill="#E8A923"/></g>`,
  register: () =>
    `<path d="M-13 0V-11Q-13 -14 -10 -14H10Q13 -14 13 -11V0Z" fill="${C.top}"/><path d="M-13 0V-11Q-13 -14 -10 -14H-2V0Z" fill="#fff" opacity=".6"/><rect x="-13" y="-4" width="26" height="4" rx="1" fill="${C.topS}"/>` +
    `<g fill="#C9BDA3"><rect x="-1" y="-11" width="4" height="2.4" rx="1"/><rect x="4.4" y="-11" width="4" height="2.4" rx="1"/><rect x="-1" y="-7.6" width="4" height="2.4" rx="1"/><rect x="4.4" y="-7.6" width="4" height="2.4" rx="1"/></g>` +
    `<path d="M-8 -14v-34" stroke="${C.navy}" stroke-width="2.4" stroke-linecap="round"/><rect x="-21" y="-66" width="26" height="18" rx="3.4" fill="${C.navy}"/><rect x="-19" y="-64" width="22" height="14" rx="2.4" fill="#24404A"/>` +
    `<g data-part="ridle"><circle cx="-12" cy="-57" r="1.2" fill="#4E8C86"/><circle cx="-8" cy="-57" r="1.2" fill="#4E8C86"/><circle cx="-4" cy="-57" r="1.2" fill="#4E8C86"/></g>` +
    `<g data-part="rprice" style="display:none"><rect x="-19" y="-64" width="22" height="14" rx="2.4" fill="#2E5D5A"/><text x="-8" y="-54.4" text-anchor="middle" class="rp-t" font-size="7.4" font-weight="800" fill="#BFF3DE">20 lei</text></g>`,
  sparkle: () =>
    `<g class="rp-spark">${[
      [0, -10, 3.6],
      [-9, -2, 2.6],
      [8, 2, 3],
      [-3, 8, 2.2],
      [11, -9, 2],
    ]
      .map(
        ([x = 0, y = 0, s = 0]: readonly number[]) =>
          `<path d="M${x} ${y - s}Q${x + s * 0.2} ${y - s * 0.2} ${x + s} ${y}Q${x + s * 0.2} ${y + s * 0.2} ${x} ${y + s}Q${x - s * 0.2} ${y + s * 0.2} ${x - s} ${y}Q${x - s * 0.2} ${y - s * 0.2} ${x} ${y - s}Z" fill="${YEL}"/>`,
      )
      .join('')}</g>`,
  heart: () =>
    `<path d="M0 4.6C-6 .6 -7.4 -2 -6.6 -4.4C-5.8 -6.6 -2.6 -7 0 -4.4C2.6 -7 5.8 -6.6 6.6 -4.4C7.4 -2 6 .6 0 4.6Z" fill="${C.coral}"/>`,
};
const prop = (key: string, inner: string, hidden?: boolean): string =>
  `<g data-prop="${key}" class="rp-prop rp-prop-${key}"${hidden ? ' style="display:none"' : ''}>${inner}</g>`;

/* ================================================================== restaurant */
function floor(): string {
  const VPx = 220,
    VPy = 30,
    Y = [206, 212, 220, 230, 243, 259, 279, 304],
    cols: number[] = [];
  for (let x = -100; x <= 540; x += 40) cols.push(x);
  const X = (xf: number, y: number) => (VPx + ((xf - VPx) * (y - VPy)) / (300 - VPy)).toFixed(1);
  let out = `<rect x="0" y="206" width="440" height="94" fill="${C.floorA}"/>`;
  for (let r = 0; r < Y.length - 1; r++)
    for (let c = 0; c < cols.length - 1; c++) {
      if ((r + c) % 2) continue;
      const y0 = Y[r] ?? 0,
        y1 = Y[r + 1] ?? 0;
      out += `<path d="M${X(cols[c] ?? 0, y0)} ${y0}L${X(cols[c + 1] ?? 0, y0)} ${y0}L${X(cols[c + 1] ?? 0, y1)} ${y1}L${X(cols[c] ?? 0, y1)} ${y1}Z" fill="${C.floorB}"/>`;
    }
  return out + `<rect x="0" y="206" width="440" height="4" fill="${C.floorS}" opacity=".5"/>`;
}
const wrapIcon = (x: number, y: number, s = 1): string =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-6 6L0 -7L6 6Z" fill="${C.bread}"/><path d="M-3.4 0L0 -7L3.4 0Z" fill="${C.lettuce}"/><circle cx="-1" cy="-2" r="1.2" fill="${C.tomato}"/><path d="M-6 6L6 6L4.4 2L-4.4 2Z" fill="${C.top}"/><path d="M-5 4h10" stroke="${TEAL}" stroke-width="1"/></g>`;
export function restaurant(o: RestaurantOptions = {}): SceneEnv {
  const brand = o.brand === 'neutral' ? 'neutral' : 'concept';
  const L = learner(o.avatar),
    Pd = podi();
  const cone = (x: number, y: number, w: number, h: number, op: number) =>
    `<path class="rp-cone" d="M${x - 8} ${y}L${x + 8} ${y}L${x + w / 2} ${y + h}L${x - w / 2} ${y + h}Z" fill="url(#rpCone)" opacity="${op}"/>`;
  const lamp = (x: number, y: number, col: string) =>
    `<g class="rp-lamp" style="transform-origin:${x}px 12px"><path d="M${x} 12V${y}" stroke="${C.navy}" stroke-width="1.2"/>` +
    `<path d="M${x - 12} ${y + 11}Q${x - 12} ${y} ${x} ${y}Q${x + 12} ${y} ${x + 12} ${y + 11}Z" fill="${col}"/><path d="M${x - 12} ${y + 11}Q${x - 12} ${y} ${x} ${y}V${y + 11}Z" fill="#fff" opacity=".25"/>` +
    `<ellipse cx="${x}" cy="${y + 11.4}" rx="6" ry="2.4" fill="#FFF6D2"/></g>`;
  // wall sign: compact, so it stays inside the counter view on every stage shape (no official logo; a plain name plate)
  const signText =
    brand === 'concept'
      ? `<text x="322.6" y="42.2" text-anchor="middle" class="rp-t" font-size="10.4" font-weight="800" fill="${TEAL}" textLength="52" lengthAdjust="spacingAndGlyphs">Mama Manu</text><text x="322.6" y="52.4" text-anchor="middle" class="rp-t" font-size="5" font-weight="800" letter-spacing="1.1" fill="${C.coralS}">SHAORMERIE</text>`
      : `<text x="322.6" y="42.6" text-anchor="middle" class="rp-t" font-size="10.2" font-weight="800" fill="${TEAL}" textLength="54" lengthAdjust="spacingAndGlyphs">Shaormerie</text><text x="322.6" y="52.4" text-anchor="middle" class="rp-t" font-size="5" font-weight="800" letter-spacing="1.1" fill="${C.coralS}">FAST-FOOD</text>`;
  const defs =
    `<defs><linearGradient id="rpCone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE3A3"/><stop offset="1" stop-color="#FFE3A3" stop-opacity="0"/></linearGradient>` +
    `<radialGradient id="rpGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFB35C" stop-opacity=".6"/><stop offset="1" stop-color="#FFB35C" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="rpVig" cx=".5" cy=".55" r=".78"><stop offset=".6" stop-color="#6A4424" stop-opacity="0"/><stop offset="1" stop-color="#6A4424" stop-opacity=".16"/></radialGradient>` +
    `<clipPath id="rpSpitClip"><path d="M407 102L429 102L425 164L411 164Z"/></clipPath></defs>`;
  // ---- room shell: wall, terracotta make-line splash, aqua wainscot, floor, ceiling beam
  const room =
    `<rect width="440" height="208" fill="${C.wall}"/><rect y="12" width="440" height="6" fill="${C.wallS}"/>` +
    `<rect x="294" y="88" width="146" height="${PT - 88}" fill="${C.terra}"/><g stroke="${C.terraG}" stroke-width=".9">` +
    [...Array(12).keys()].map((j) => `<path d="M294 ${96 + j * 8}H440"/>`).join('') +
    [...Array(10).keys()]
      .map((i) =>
        [...Array(12).keys()]
          .map((j) => `<path d="M${294 + i * 16 + (j % 2) * 8} ${88 + j * 8}v8"/>`)
          .join(''),
      )
      .join('') +
    `</g>` +
    `<rect y="158" width="294" height="50" fill="${C.tile}"/><g stroke="${C.grout}" stroke-width=".8">${[170, 182, 194].map((y) => `<path d="M0 ${y}H294"/>`).join('')}` +
    [...Array(19).keys()]
      .map(
        (i) =>
          `<path d="M${i * 16 + 8} 158v12M${i * 16} 170v12M${i * 16 + 8} 182v12M${i * 16} 194v14"/>`,
      )
      .join('') +
    `</g>` +
    `<rect y="154.6" width="294" height="4" fill="${TEAL}"/><rect y="157.8" width="294" height="1.4" fill="#0E5755"/>` +
    floor() +
    `<rect width="440" height="13" fill="${C.beam}"/><rect y="10" width="440" height="3" fill="${C.beamS}"/>`;
  // ---- entrance door (teal) with glass, open sign and bell; the doorway shows the street
  const door =
    `<g class="rp-door"><rect x="10" y="84" width="58" height="124" rx="5" fill="${C.beam}"/><rect x="14" y="89" width="50" height="119" fill="#BFE6EC"/>` +
    `<path d="M14 160Q30 150 46 156T64 152V208H14Z" fill="#9BD49B"/><path d="M14 178Q34 172 64 180V208H14Z" fill="#E2CFAE"/><circle cx="50" cy="118" r="10" fill="#FFF3C4" opacity=".9"/>` +
    `<g data-door><rect x="14" y="89" width="50" height="119" fill="#2A9A8F"/><rect x="56" y="89" width="8" height="119" fill="${TEAL}"/>` +
    `<rect x="20" y="97" width="38" height="52" rx="4" fill="${C.aqua}"/><path d="M26 97L20 108V97ZM46 97L20 140V124L38 97Z" fill="#fff" opacity=".55"/><rect x="20" y="186" width="38" height="16" rx="2" fill="${TEAL}"/>` +
    `<circle cx="57" cy="160" r="2.6" fill="${YEL}"/><g data-opensign><path d="M33 118L39 110L45 118" stroke="${C.navy}" stroke-width=".8" fill="none"/><rect x="26" y="118" width="26" height="10" rx="2" fill="${C.top}"/>` +
    `<text x="39" y="125.6" text-anchor="middle" class="rp-t" font-size="5.4" font-weight="800" fill="${C.coralS}">DESCHIS</text></g></g>` +
    `<g data-bell><path d="M39 76v3" stroke="${C.navy}" stroke-width="1"/><path d="M34.6 85q0-6 4.4-6t4.4 6Z" fill="${YEL}"/><circle cx="39" cy="86" r="1.3" fill="#E8A923"/></g></g>`;
  // ---- window with café curtain and a plant, dining table at depth
  const win =
    `<g><rect x="76" y="58" width="62" height="78" rx="5" fill="${C.top}"/><rect x="81" y="63" width="52" height="68" rx="3" fill="#CFEEF0"/><path d="M81 112Q98 98 114 106T133 100V131H81Z" fill="#A9DDA2"/><circle cx="119" cy="95" r="11" fill="#8FD08F"/><circle cx="108" cy="99" r="8" fill="#9BD49B"/>` +
    `<path d="M86 63L81 70V63ZM102 63L81 94V82L94 63Z" fill="#fff" opacity=".6"/><path d="M107 63v68" stroke="${C.top}" stroke-width="3"/>` +
    `<path d="M81 104H133V124Q128 128 124 124Q120 128 116 124Q111 128 107 124Q103 128 98 124Q94 128 90 124Q85 128 81 124Z" fill="${C.coral}" opacity=".92"/><path d="M81 104H133" stroke="${C.coralS}" stroke-width="2"/>` +
    [...Array(6).keys()]
      .map(
        (i) =>
          `<path d="M${85 + i * 9} 106V122" stroke="#F4A894" stroke-width="2.4" opacity=".5"/>`,
      )
      .join('') +
    `<rect x="72" y="134" width="70" height="5" rx="2" fill="${C.wood}"/><path d="M118 134l2-9h10l2 9Z" fill="#D07A55"/><g data-leaf fill="${C.lettuce}"><path d="M125 125q-8-6-6-14q6 4 6 14Z"/><path d="M125 125q7-8 13-6q-4 7-13 6Z"/><path d="M125 125q0-10 4-14q2 7-4 14Z" fill="${C.lettuceS}"/></g></g>` +
    `<g class="rp-dining"><ellipse cx="104" cy="225" rx="30" ry="4" fill="${INK}" opacity=".1"/><rect x="66" y="184" width="9" height="40" rx="3" fill="${TEAL}"/><rect x="62" y="196" width="19" height="5" rx="2" fill="#2A9A8F"/>` +
    `<rect x="134" y="184" width="9" height="40" rx="3" fill="${TEAL}"/><rect x="128" y="196" width="19" height="5" rx="2" fill="#2A9A8F"/>` +
    `<rect x="101" y="181" width="6" height="42" fill="${C.woodS}"/><ellipse cx="104" cy="222.6" rx="13" ry="3" fill="${C.woodS}"/><rect x="78" y="176" width="52" height="6" rx="3" fill="${C.wood}"/><rect x="78" y="179.6" width="52" height="2.4" rx="1.2" fill="${C.woodS}"/>` +
    `<path d="M98 176q-1-7 2-9h8q3 2 2 9Z" fill="${C.aqua}"/><path d="M104 167q-1-8 3-12" stroke="${C.lettuceS}" stroke-width="1.2" fill="none"/><circle cx="107" cy="155" r="3.4" fill="${YEL}"/><circle cx="107" cy="155" r="1.3" fill="#E8A923"/>` +
    `<rect x="116" y="170" width="9" height="6" rx="1.4" fill="${C.top}"/><path d="M117 170l3.6-4 3.6 4" fill="#fff"/></g>`;
  // ---- chalk menu board + restaurant sign + lamps
  const menu =
    `<g class="rp-menu"><path d="M190 12v16M250 12v16" stroke="${C.navy}" stroke-width="1"/><g transform="translate(0 6)"><rect x="166" y="22" width="106" height="74" rx="7" fill="${C.beam}"/><rect x="171" y="27" width="96" height="64" rx="4" fill="#15504B"/>` +
    `<text x="219" y="39.6" text-anchor="middle" class="rp-t" font-size="9.2" font-weight="800" letter-spacing="1.2" fill="#FFD36B">MENIU</text><path d="M198 43h42" stroke="#FFD36B" stroke-width=".8" stroke-dasharray="2 2"/>` +
    `<g class="rp-t" font-size="7" font-weight="700" fill="#F4EAD6"><text x="188" y="55.6" lang="ro">Shaorma</text><text x="188" y="67.4" lang="ro">Salată</text><text x="188" y="79.2" lang="ro">Limonadă</text>` +
    `<text x="260" y="55.6" text-anchor="end" fill="#FFD36B">20 lei</text><text x="260" y="67.4" text-anchor="end" fill="#FFD36B">15 lei</text><text x="260" y="79.2" text-anchor="end" fill="#FFD36B">8 lei</text></g>` +
    `${wrapIcon(180, 53.4, 0.6)}<g transform="translate(180 65)"><path d="M0 3q-5-2-3-7q4 0 3 7Z" fill="${C.lettuce}"/><path d="M0 3q5-2 3-7q-4 0-3 7Z" fill="${C.lettuceS}"/></g><g transform="translate(180 77)"><circle r="3.4" fill="#FFE27A"/><path d="M-1.4 -1.4l2.8 2.8M1.4 -1.4l-2.8 2.8" stroke="#E8C040" stroke-width=".7"/></g></g></g>` +
    `<g class="rp-sign"><path d="M290 12v14M348 12v14" stroke="${C.navy}" stroke-width="1"/><rect x="278" y="25" width="80" height="35" rx="10" fill="${TEAL}"/><rect x="280.6" y="27.6" width="74.8" height="29.8" rx="8" fill="#FFF7E6"/>${wrapIcon(288, 43.4, 0.5)}${signText}</g>`;
  const lights =
    cone(104, 51, 92, 130, 0.22) +
    cone(219, 114, 116, 80, 0.24) +
    lamp(104, 40, YEL) +
    lamp(219, 103, C.coral);
  // ---- make line behind Podi. Shelf: takeaway bags, apple bowl, cutlery cup, garlic dish.
  //      Prep counter: register (raised customer display), terminal cradle, meat warming pan, bread box, tray stack.
  const make =
    `<g class="rp-make">` +
    `<rect x="330" y="${SHELF}" width="78" height="4.6" rx="2" fill="${C.wood}"/><rect x="330" y="${SHELF + 3}" width="78" height="1.8" fill="${C.woodS}"/><path d="M338 ${SHELF + 4}l6 8M400 ${SHELF + 4}l-6 8" stroke="${C.woodS}" stroke-width="2.2" stroke-linecap="round"/>` +
    // bags (stack) at 340
    `<rect x="333" y="${SHELF - 18}" width="12" height="18" rx="1.4" fill="${C.kraftS}"/><rect x="336" y="${SHELF - 16}" width="12" height="16" rx="1.4" fill="${C.kraft}"/><circle cx="342" cy="${SHELF - 8}" r="2.4" fill="${TEAL}"/>` +
    // apple bowl at 358 (apple props sit in it)
    `<path d="M348 ${SHELF}q0-7.6 10-7.6t10 7.6Z" fill="${C.aqua}"/><path d="M348 ${SHELF}q0-7.6 10-7.6v7.6Z" fill="#fff" opacity=".45"/>` +
    // cutlery cup at 380
    `<path d="M375 ${SHELF}l1.4-11h7.2l1.4 11Z" fill="${C.aqua}"/><path d="M375 ${SHELF}l1.4-11h3.6V${SHELF}Z" fill="#fff" opacity=".5"/><g data-cup><path d="M378 ${SHELF - 11}v-6M380.6 ${SHELF - 11}v-7.4M383 ${SHELF - 11}v-5" stroke="#E6E2D8" stroke-width="1.6" stroke-linecap="round"/><path d="M378 ${SHELF - 17.6}v1.8M383 ${SHELF - 16.4}v1.6" stroke="${TEAL}" stroke-width="2" stroke-linecap="round"/></g>` +
    // garlic dish at 398
    `<ellipse cx="398" cy="${SHELF - 0.4}" rx="8" ry="1.8" fill="${C.top}"/>` +
    // prep counter at depth (top PT), cabinet doors, plinth
    `<rect x="298" y="${PT + 4}" width="112" height="${244 - PT - 4}" fill="${C.beige}"/><g stroke="${C.beigeS}" stroke-width="1.2">${[326, 354, 382].map((x) => `<path d="M${x} ${PT + 10}v44"/>`).join('')}</g>` +
    `<g fill="${C.woodS}">${[312, 340, 368, 396].map((x) => `<rect x="${x - 4}" y="${PT + 22}" width="8" height="2" rx="1"/>`).join('')}</g><rect x="298" y="238" width="112" height="6" fill="${C.wood}"/>` +
    `<rect x="294" y="${PT - 1}" width="118" height="6" rx="2" fill="${C.top}"/><rect x="294" y="${PT + 3}" width="118" height="2" fill="${C.topS}"/>` +
    // terminal cradle at 342
    `<rect x="335" y="${PT - 4}" width="14" height="4" rx="1.6" fill="${C.navy}"/>` +
    // meat warming pan at 358
    `<rect x="349" y="${PT - 8}" width="18" height="7" rx="2" fill="#F6F1E6"/><rect x="349" y="${PT - 8}" width="18" height="2.6" rx="1.2" fill="${TEAL}"/><g fill="${C.meat}"><rect x="351" y="${PT - 11.4}" width="7" height="4" rx="2"/><rect x="357" y="${PT - 12}" width="8" height="4.4" rx="2.2"/></g>` +
    // bread box at 378
    `<rect x="368" y="${PT - 13}" width="21" height="12" rx="2" fill="${C.wood}"/><rect x="368" y="${PT - 13}" width="21" height="3" rx="1.4" fill="${C.woodS}"/><ellipse cx="378.5" cy="${PT - 13.6}" rx="9.4" ry="1.7" fill="${C.bread}"/><ellipse cx="378.5" cy="${PT - 15.4}" rx="8.8" ry="1.6" fill="${C.breadS}"/>` +
    // tray stack at 399
    `<g>${[0, 1, 2].map((i) => `<rect x="389" y="${PT - 3 - i * 2.6}" width="21" height="2.4" rx="1.2" fill="${i % 2 ? TEAL : '#2A9A8F'}"/>`).join('')}</g>` +
    `</g>`;
  // vertical rotating grill (shaorma spit) on its own stand with a heating panel
  const grill =
    `<g class="rp-grill"><rect x="406" y="170" width="32" height="68" rx="4" fill="#2A9A8F"/><rect x="406" y="170" width="32" height="6" rx="3" fill="${TEAL}"/><rect x="410" y="186" width="24" height="40" rx="3" fill="#24857F"/>` +
    `<rect x="431" y="96" width="8" height="72" rx="3" fill="${C.navy}"/><g><rect x="432.6" y="102" width="4.8" height="60" rx="2.4" fill="#F4A64A"/>${[110, 122, 134, 146, 158].map((y) => `<path d="M433.6 ${y}h3" stroke="#E5702A" stroke-width="2" stroke-linecap="round"/>`).join('')}</g>` +
    `<ellipse data-heatglow cx="427" cy="132" rx="16" ry="34" fill="url(#rpGlow)"/>` +
    `<path d="M418 90V170" stroke="${C.navy}" stroke-width="2.2"/><rect x="408" y="96" width="20" height="5" rx="2.4" fill="${YEL}"/>` +
    `<path d="M407 102L429 102L425 164L411 164Z" fill="${C.meat}"/>` +
    `<g clip-path="url(#rpSpitClip)"><g data-spit>${[...Array(12).keys()].map((i) => `<path d="M${392 + i * 6} 102l-2 62" stroke="${C.meatS}" stroke-width="2.4" opacity=".55"/><path d="M${395 + i * 6} 102l-2 62" stroke="#D08850" stroke-width="1.2" opacity=".6"/>`).join('')}</g>` +
    `<path d="M407 102h7l-3 62h-4Z" fill="#E0A066" opacity=".35"/><path d="M424 102h6l-4 62h-4Z" fill="#7A3A1E" opacity=".35"/></g>` +
    `<path d="M407 102q11 4 22 0" stroke="#D08850" stroke-width="1.4" fill="none"/><rect x="406" y="164" width="24" height="5" rx="2" fill="#F6F1E6"/>` +
    `<g data-steam fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M412 94q-3-6 0-11t0-11"/><path d="M421 92q3-6 0-11t0-11"/></g></g>`;
  // ---- service counter (between the characters): wood front, register end, salad bar with sneeze guard at Podi's end
  const counter =
    `<g class="rp-counter"><ellipse cx="211" cy="${FLOOR}" rx="50" ry="4" fill="${INK}" opacity=".13"/>` +
    [166, 184, 202, 220, 238]
      .map(
        (x, i) =>
          `<rect x="${x}" y="${CT + 6}" width="18" height="${FLOOR - CT - 6}" fill="${i % 2 ? C.woodL : C.wood}"/><path d="M${x + 18} ${CT + 6}v${FLOOR - CT - 16}" stroke="${C.woodS}" stroke-width="1"/>`,
      )
      .join('') +
    `<rect x="244" y="${CT + 6}" width="12" height="${FLOOR - CT - 6}" fill="${C.woodS}" opacity=".5"/><rect x="166" y="248" width="90" height="4" fill="${TEAL}"/><rect x="166" y="${FLOOR - 10}" width="90" height="10" fill="${TEAL}"/><rect x="166" y="${FLOOR - 10}" width="90" height="2.4" fill="#0E5755"/>` +
    `<g transform="translate(206 224)"><ellipse rx="12.4" ry="9.6" fill="${C.top}" opacity=".92"/>${wrapIcon(0, 0, 0.92)}</g>` +
    `<rect x="162" y="${CT - 2.5}" width="98" height="8.5" rx="3" fill="${C.top}"/><rect x="162" y="${CT + 3}" width="98" height="3" rx="1.4" fill="${C.topS}"/><path d="M164 ${CT - 1.6}h94" stroke="#fff" stroke-width="1" opacity=".8"/>` +
    `<path d="M190 ${CT - 2.6}h40l1.6 .9h-43.2Z" fill="#F1E6CC"/>` +
    `<g class="rp-salad"><rect x="232" y="${CT - 12}" width="25" height="10" rx="2" fill="#F6F1E6"/><rect x="232" y="${CT - 12}" width="25" height="2.6" rx="1.2" fill="${TEAL}"/>` +
    `<path d="M233.6 ${CT - 12.4}q1.4-3 2.8 0t2.8 0" stroke="${C.cabbageS}" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M234.2 ${CT - 14}q1.4-2 2.8 0" stroke="${C.cabbage}" stroke-width="2" fill="none" stroke-linecap="round"/>` +
    `<g fill="${C.tomato}"><path d="M240.6 ${CT - 12.2}a2.6 2.6 0 0 1 5.2 0Z"/><path d="M243 ${CT - 13.6}a2.4 2.4 0 0 1 4.8 0Z" opacity=".9"/></g>` +
    `<g fill="${C.cuc}"><ellipse cx="250.6" cy="${CT - 13.4}" rx="2.6" ry="1.9"/><ellipse cx="254.4" cy="${CT - 13}" rx="2.4" ry="1.8"/></g><g fill="${C.cucL}"><ellipse cx="250.6" cy="${CT - 13.6}" rx="1.6" ry="1.1"/><ellipse cx="254.4" cy="${CT - 13.2}" rx="1.5" ry="1"/></g>` +
    `<path d="M230 ${CT - 3}L234 ${CT - 30}H240L236 ${CT - 3}Z" fill="${C.glass}" opacity=".55"/><path d="M233.6 ${CT - 28}L231 ${CT - 6}" stroke="#fff" stroke-width="1.2" opacity=".8"/>` +
    // the guard's top shelf runs a little further toward the customer: the two sauce bottles stand there, clear of Podi's snout
    `<rect x="222" y="${CT - 31.6}" width="37" height="2.4" rx="1.2" fill="${C.glass}"/><path d="M224 ${CT - 29.4}v2.6" stroke="${C.glass}" stroke-width="1.4"/><path d="M257 ${CT - 30}V${CT - 12}" stroke="${C.beigeS}" stroke-width="1.6"/></g></g>`;
  // ---- props: grip point at 0,0, homes in world coordinates (the engine places them)
  const props = {
    register: { x: 320, y: PT - 1 },
    wrap: { x: 210, y: CT - 3.6, hidden: true },
    tray: { x: 399, y: PT - 10, hidden: true },
    terminal: { x: 342, y: PT - 19 },
    sauceR: { x: 228.6, y: CT - 43.6 },
    sauceC: { x: 238.4, y: CT - 43.6 },
    appleA: { x: 354, y: SHELF - 7 },
    appleB: { x: 362.4, y: SHELF - 8 },
    garlic: { x: 398, y: SHELF - 8 },
    cutlery: { x: 380.6, y: SHELF - 16, hidden: true },
    bag: { x: 342, y: SHELF - 12, hidden: true },
    plate: { x: 399, y: PT - 12, hidden: true },
    cuke: { x: 254, y: CT - 18, r: -62, hidden: true },
    pinch_meat: { x: 358, y: PT - 12, hidden: true },
    pinch_cabbage: { x: 236, y: CT - 14, hidden: true },
    pinch_tomato: { x: 244, y: CT - 14, hidden: true },
    pinch_cucumber: { x: 252.6, y: CT - 14, hidden: true },
    bread: { x: 378.5, y: PT - 15.4, hidden: true },
    pad: { x: 290, y: 236, hidden: true },
    ticket: { x: 290, y: 236, hidden: true },
    card: { x: 150, y: 214, hidden: true },
    sparkle: { x: 220, y: 120, hidden: true },
    heart: { x: 200, y: 120, hidden: true },
  };
  const P = PROPS;
  const svgProps = {
    back:
      prop('appleA', P.apple(true)) +
      prop('appleB', P.apple(false)) +
      prop('garlic', P.garlic()) +
      prop('cutlery', P.cutlery(), true) +
      prop('bag', P.bag(), true) +
      prop('plate', P.plate(), true) +
      prop('bread', P.flatbread(), true) +
      prop('pinch_meat', P.pinch('meat'), true) +
      prop('terminal', P.terminal()) +
      prop('tray', P.tray(), true),
    counter:
      prop('register', P.register()) +
      prop('wrap', P.flatbread() + P.wrapFill() + P.rolled(), true) +
      prop('sauceR', P.bottle(true)) +
      prop('sauceC', P.bottle(false)) +
      prop('cuke', P.cucumberWhole(), true) +
      prop('pinch_cabbage', P.pinch('cabbage'), true) +
      prop('pinch_tomato', P.pinch('tomato'), true) +
      prop('pinch_cucumber', P.pinch('cucumber'), true),
    hand:
      prop('pad', P.pad(), true) + prop('ticket', P.ticket(), true) + prop('card', P.card(), true),
    fx: prop('sparkle', P.sparkle(), true) + prop('heart', P.heart(), true),
  };
  const svg =
    `<svg class="rp-svg" viewBox="0 0 440 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${defs}<g data-cam>` +
    `<g class="rp-bg">${room}${door}${win}${lights}${menu}</g>${make}${grill}<g data-layer="back">${svgProps.back}</g>${counter}<g data-layer="counter">${svgProps.counter}</g>` +
    `<g data-rig="learner" class="rp-rig rp-learner">${L.svg}</g><g data-rig="podi" class="rp-rig rp-podi">${Pd.svg}</g>` +
    `<g data-layer="hand">${svgProps.hand}</g><g data-layer="fx"><path class="rp-stream" d="M0 0" fill="none" stroke-linecap="round" style="display:none"/>${svgProps.fx}</g>` +
    `<rect class="rp-vig" x="0" y="0" width="440" height="300" fill="url(#rpVig)" pointer-events="none"/></g></svg>`;
  return {
    svg,
    props,
    rigs: {
      learner: { def: L.def, at: { x: 150, y: FLOOR, s: 1, face: 1 } },
      podi: { def: Pd.def, at: { x: 288, y: FLOOR, s: 1.04, face: -1 } },
    },
    anchors: {
      sheet: [210, CT - 3],
      wrapTop: [210, CT - 12],
      meatPan: [358, PT - 12],
      breadBox: [378.5, PT - 15],
      cabbageBin: [236, CT - 14],
      tomatoBin: [244, CT - 14],
      cucBin: [252.6, CT - 14],
      sauces: [233.5, CT - 46],
      saucePour: [228, CT - 46],
      grill: [418, 130],
      menu: [219, 66],
      door: [39, 150],
      dining: [104, 170],
      bags: [342, SHELF - 12],
      shelf: [370, SHELF - 10],
      apples: [358, SHELF - 8],
      garlic: [398, SHELF - 8],
      cup: [380.6, SHELF - 16],
      plates: [399, PT - 12],
      trayStack: [399, PT - 10],
      termDock: [342, PT - 19],
      termHold: [208, CT - 34],
      termRest: [222, CT - 17],
      payTap: [201, CT - 52],
      registerKeys: [326, PT - 12],
      registerScreen: [312, PT - 58],
      trayBoard: [208, CT - 4],
      service: [196, CT - 4],
      handover: [186, CT - 4],
      pocket: [147, 213],
      window: [107, 96],
      learnerHome: [150, FLOOR],
      podiHome: [288, FLOOR],
    },
    cams: {
      wide: { x: 220, y: 150, z: 1 },
      counter: { x: 214, y: 160, z: 1.14 },
      prep: { x: 300, y: 160, z: 1.1 },
      door: { x: 110, y: 162, z: 1.12 },
      pay: { x: 206, y: 162, z: 1.14 },
    },
  };
}

/* ================================================================== hub card illustration + progress icons */
export const card = (brand: string): string => {
  const name = brand === 'neutral' ? 'Shaormerie' : 'Mama Manu',
    Pd = podi();
  const podiStatic = Pd.svg
    .replace(/<g data-layer="[^"]*"><\/g>/g, '')
    .replace(/<ellipse class="rp-shadow"[^>]*\/>/, '');
  return (
    `<svg viewBox="0 0 132 112" aria-hidden="true" focusable="false"><rect x="4" y="30" width="124" height="80" rx="8" fill="#F7E8D2"/>` +
    `<rect x="10" y="50" width="112" height="56" rx="5" fill="#CFEEF0"/><path d="M10 92Q40 82 70 88T122 84V106H10Z" fill="#E9F6F0"/>` +
    `<g transform="translate(78 132) scale(.56)" class="rp-card-podi">${podiStatic}</g>` +
    `<rect x="8" y="88" width="116" height="20" rx="3" fill="${C.wood}"/><rect x="6" y="85" width="120" height="5" rx="2" fill="${C.top}"/><rect x="8" y="102" width="116" height="6" fill="${TEAL}"/>` +
    `<g transform="translate(34 79) rotate(-10)"><path d="M-13 -5Q-14 -5 -14 -3V2Q-14 4 -12 4H11Q14 4 14 1.6V-3Q14 -5 11 -5Z" fill="${C.bread}"/><path d="M-3 -6.4H12Q15 -6.4 15 -3.6V1.6Q15 4.4 12 4.4H-3Z" fill="${C.top}"/><path d="M-3 -2.6H15" stroke="${TEAL}" stroke-width="1.4"/><path d="M-3 -.4H15" stroke="${YEL}" stroke-width="1"/><circle cx="-14" cy="-2.4" r="1.8" fill="${C.lettuce}"/><circle cx="-14.6" cy=".6" r="1.6" fill="${C.tomato}"/><circle cx="-13" cy="-4.6" r="1.3" fill="${C.meat}"/></g>` +
    `<path d="M2 30h128l-4 14q-6 5-12 0q-6 5-12 0q-6 5-12 0q-6 5-12 0q-6 5-12 0q-6 5-12 0q-6 5-12 0q-6 5-12 0q-6 5-12 0q-6 5-12 0Z" fill="${C.coral}"/>` +
    [1, 3, 5, 7, 9]
      .map((i) => `<path d="M${6 + i * 12} 30h12l-1 14q-5 4-10 0Z" fill="#FFF7E6"/>`)
      .join('') +
    `<rect x="16" y="5" width="100" height="22" rx="8" fill="${TEAL}"/><rect x="18.5" y="7.5" width="95" height="17" rx="6.4" fill="#FFF7E6"/><text x="66" y="20.4" text-anchor="middle" class="rp-t" font-size="11" font-weight="800" fill="${TEAL}">${name}</text></svg>`
  );
};
export const stepIcon = (k: string): string => {
  const I: Readonly<Record<string, string>> = {
    order: `<path d="M5 4.6h11.4q1.6 0 1.6 1.6v12.4l-2.4-1.6-2.2 1.6-2.2-1.6-2.2 1.6-2.2-1.6-1.8 1.6V6.2Q5 4.6 5 4.6Z" fill="#fff" stroke="#0F5853" stroke-width="1.6" stroke-linejoin="round"/><path d="M8 9h7M8 12h5" stroke="#E8806A" stroke-width="1.6" stroke-linecap="round"/>`,
    veg: `<path d="M12 20c-5-1-7.6-5-6.4-9.6C7 6.6 11 5.4 12 5.4s5 1.2 6.4 5c1.2 4.6-1.4 8.6-6.4 9.6Z" fill="#E5533D" stroke="#9E2E20" stroke-width="1.5"/><path d="M12 5.6c-1-2 .4-3.4 2.4-3.4M9 6.4c1.4 1 4.6 1 6 0" stroke="#4E8C3A" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
    sauce: `<path d="M8.6 8.4h6.8q1 0 1 1v9.8q0 1.8-1.8 1.8H9.4q-1.8 0-1.8-1.8V9.4q0-1 1-1Z" fill="#D94430" stroke="#9E2E20" stroke-width="1.5"/><path d="M10 8.4V6h4v2.4M11.4 6l.6-3 .6 3" fill="#FBF3E2" stroke="#9E2E20" stroke-width="1.3" stroke-linejoin="round"/><path d="M9.6 12.6h4.8" stroke="#FBF3E2" stroke-width="1.5" stroke-linecap="round"/>`,
    dine: `<ellipse cx="12" cy="15.6" rx="8.6" ry="3.6" fill="#FBF8F3" stroke="#0F5853" stroke-width="1.5"/><path d="M6.8 4.6v6M5.4 4.6v3.6q0 2 1.4 2.4q1.4-.4 1.4-2.4V4.6M17.4 4.6q-2.4 1.4-2.4 4.6v1.6h2.4V4.6Z" fill="none" stroke="#0F5853" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>`,
    pay: `<rect x="3.6" y="6.4" width="16.8" height="11.2" rx="2.4" fill="#127370" stroke="#0B4F4A" stroke-width="1.4"/><rect x="6" y="10.4" width="4" height="3.2" rx=".8" fill="#FFC83D"/><path d="M13.6 10q1.2 1.6 0 3.2M15.6 9q2 2.6 0 5.2" stroke="#FBF8F3" stroke-width="1.1" fill="none" stroke-linecap="round"/>`,
    bye: `<path d="M8.4 12.6V6.8q0-1.4 1.3-1.4t1.3 1.4v4.4V4.6q0-1.4 1.3-1.4t1.3 1.4v6.6V5.6q0-1.4 1.3-1.4t1.3 1.4v7.6l1.2-2q.8-1.2 2-.6t.6 2l-2.6 5q-2 3.6-6 3.6h-.8q-4 0-4.8-4.4Z" fill="#FFC83D" stroke="#9A6210" stroke-width="1.4" stroke-linejoin="round"/>`,
  };
  return `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${I[k] || ''}</svg>`;
};
