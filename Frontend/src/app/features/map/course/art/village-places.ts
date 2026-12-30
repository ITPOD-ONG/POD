/*
 * The places of the lesson's village (Phase 10.1): the street, the bakery, the gateway, the path over the hill, the
 * friend's house and garden, Podi's meadow, the park, the market and a child's room. Each is drawn in whatever light a
 * scene asks for, so the same place can be shown by day, in the late afternoon, early in the morning and at night,
 * and no place belongs to one word. The scenes themselves are in village-scenes*.ts.
 *
 * Also here: what every scene shares (Podi, the trail of someone's steps, the size of the people who meet or part).
 */
import { render as renderDragon } from '../../art/dragon';
import { rd } from '../../art/draw-kit';
import { K } from '../../scene/palette';
import {
  backdrop,
  bench,
  birds,
  bush,
  cottage,
  dust,
  farVillage,
  fence,
  flower,
  ground,
  lamp,
  lane,
  lightOf,
  sunflower,
  tree,
  tuft,
  type Daylight,
  type Person,
} from './village-kit';

export const n = (v: number): string => String(rd(v));
export const PACK = K.ochre;

export const PODI_SIZE = [64, 66, 70, 78, 92, 104];
export const podiStage = (stage: number): number => Math.max(0, Math.min(5, Math.round(stage)));
/** How far a child stands back from Podi's place: a grown dragon is wider than the egg. */
export const podiRoom = (stage: number): number => ((PODI_SIZE[podiStage(stage)] ?? 78) - 64) * 0.5;

/** Podi with its feet at (x, y), looking left or right. An egg lies in a nest of straw. */
export function podi(
  x: number,
  y: number,
  stage: number,
  o: Readonly<{ left?: boolean }> = {},
): string {
  const st = podiStage(stage),
    size = PODI_SIZE[st] ?? 78,
    egg = st <= 2,
    art = renderDragon({ stage: st, size, anim: egg ? 'idle' : 'wave', mood: 'happy' }),
    nest = egg
      ? `<ellipse cx="0" cy="-3" rx="26" ry="8.500" fill="${K.ochreS}"/><ellipse cx="0" cy="-5.400" rx="24" ry="6.600" fill="${K.ochre}"/>` +
        `<path d="M-22 -6q5-5 9 0 4-5.400 9-.400 5-5 9 .400 5-4.600 9 0" fill="none" stroke="#F7E2AC" stroke-width="1.700" stroke-linecap="round"/>`
      : '';
  return (
    `<g transform="translate(${n(x)} ${n(y)})">` +
    (egg
      ? ''
      : `<ellipse cx="0" cy="0" rx="${n(size * 0.3)}" ry="3.400" fill="${K.ink}" opacity=".14"/>`) +
    nest +
    `<g transform="translate(${n(o.left ? size / 2 : -size / 2)} ${n(-size * (egg ? 0.94 : 0.915))}) scale(${n(o.left ? -1 : 1)} 1)">${art}</g>` +
    `</g>`
  );
}

export const butterfly = (x: number, y: number, c: string): string =>
  `<g class="cs-flit" style="transform-origin:${n(x)}px ${n(y)}px"><path d="M${n(x)} ${n(y)}q-5-6.400-6.400-.800 1 4 6.400.800Zm0 0q5-6.400 6.400-.800-1 4-6.400.800Z" fill="${c}"/><path d="M${n(x)} ${n(y - 2)}v4" stroke="${K.ink}" stroke-width=".900"/></g>`;

export const cobbles = (points: readonly (readonly [number, number])[], time: Daylight): string =>
  points
    .map(
      ([x, y], i) =>
        `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(5 + (i % 3))}" ry="2" fill="${lightOf(time).cobble}"/>`,
    )
    .join('');

/** The friend's house, the same in both scenes that show it. */
export const house = (time: Daylight, open: boolean): string =>
  cottage(140, 180, time, {
    w: 172,
    h: 80,
    rise: 46,
    door: 0.24,
    doorW: 30,
    open,
    doorC: [K.teal, K.tealS],
    windows: [0.7],
    winW: 30,
    winH: 30,
    shutters: K.teal,
    boxes: true,
    chimney: 0.82,
    smoke: true,
  }) +
  // a mat before the door, and a lantern at the far end of the wall, clear of a hand raised in the door
  `<rect x="164" y="182.500" width="34" height="5" rx="2" fill="${K.terraS}"/><rect x="166.500" y="183.500" width="29" height="1.400" fill="${K.ochre}"/>` +
  `<path d="M292 128h7l-1.400 9h-4.200Z" fill="${lightOf(time).glass}"/><path d="M291 128h9l-1.800-3h-5.400Z" fill="${K.ink}" opacity=".75"/>`;

/** The garden before the house: its fence with the open gate, a path to the door, flowers under the window. */
export const garden = (time: Daylight): string =>
  ground(
    time,
    [
      [250, 214, 44],
      [60, 190, 30],
    ],
    'r',
  ) +
  lane('M22 240Q40 212 58 200h34q26-8 60-10h50Q150 214 112 240Z', time) +
  fence(0, 44, 200, { h: 24, gap: 11 }) +
  fence(110, 132, 197, { h: 22, gap: 11 }) +
  // the gate, swung open towards us
  `<path d="M48 200V178l-20 9v22Z" fill="${K.wood}"/><path d="M48 200V178l-4 1.800v22Z" fill="${K.woodS}"/><path d="M46 192l-16 7M46 184l-16 7" stroke="${K.woodS}" stroke-width="1.600"/>` +
  [228, 240, 252, 268, 282, 296]
    .map((x, i) => flower(x, 184, [K.coral, K.yel, '#F4A7B0'][i % 3] ?? K.coral))
    .join('') +
  bush(306, 184, 0.9, time) +
  tuft(150, 232, time) +
  tuft(216, 226, time) +
  tuft(292, 214, time) +
  flower(186, 230, K.yel) +
  flower(268, 232, K.coral);

/** The meadow by the wooden fence where Podi lives, the same in both scenes that show it. */
export const meadow = (time: Daylight): string =>
  backdrop(time, { horizon: 150 }) +
  farVillage(26, 134, time) +
  tree(292, 176, 0.92, time) +
  sunflower(158, 188, 34) +
  sunflower(140, 191, 26) +
  sunflower(262, 190, 30) +
  fence(150, 320, 192, { h: 26 }) +
  ground(
    time,
    [
      [60, 190, 36],
      [250, 232, 40],
    ],
    'r',
  ) +
  lane('M0 204Q120 192 262 206Q279 217 262 228Q120 216 0 238Z', time) +
  tuft(30, 196, time) +
  tuft(130, 232, time) +
  tuft(296, 230, time) +
  flower(58, 198, K.coral) +
  flower(70, 200, K.yel) +
  flower(206, 234, '#F4A7B0') +
  butterfly(222, 150, K.coral) +
  butterfly(146, 166, K.lilac);

/** The park with its old tree, bench and pond, the same in both scenes that show it. */
export const park = (time: Daylight): string => {
  const L = lightOf(time);
  return (
    backdrop(time, { horizon: 146, clouds: [[224, 34, 0.9]] }) +
    farVillage(250, 130, time) +
    `<ellipse cx="238" cy="172" rx="62" ry="13" fill="${K.waterS}"/><ellipse cx="238" cy="170" rx="60" ry="11.500" fill="${lightOf(time).water}"/>` +
    `<path d="M206 168q10-3.600 20 0M244 173q10-3.600 20 0" fill="none" stroke="#fff" stroke-width="1.300" opacity=".6" stroke-linecap="round"/>` +
    `<g class="cs-bob"><path d="M262 166q0-4 5-4h2q1.200-4 4-3 2 .800 1.200 3.200l2.200-.200-2.200 1.600q.400 2.400-3.800 2.400Z" fill="#fff"/><circle cx="272.500" cy="160" r="2.100" fill="${K.teal}"/><path d="M274 160.400l2.400.400-2.400.800Z" fill="${K.yel}"/></g>` +
    `<path d="M184 172q3-9 5-15M190 174q4-9 8-13" stroke="${K.leafS}" stroke-width="1.700" stroke-linecap="round" fill="none"/>` +
    tree(44, 182, 1.3, time) +
    bench(96, 194) +
    ground(
      time,
      [
        [160, 190, 40],
        [282, 196, 26],
      ],
      'none',
    ) +
    lane('M0 206H320V228H0Z', time) +
    `<rect y="228" width="320" height="12" fill="${L.land[1]}" opacity=".45"/>` +
    tuft(150, 202, time) +
    tuft(26, 234, time) +
    tuft(300, 202, time) +
    flower(170, 200, K.yel) +
    flower(22, 200, K.coral) +
    flower(288, 236, '#F4A7B0')
  );
};

export type Draw = (podiStage: number) => string;
export type Scene = Readonly<{ draw: Draw; says: readonly [number, number] }>;
export const above = (x: number, feet: number, s = 1): readonly [number, number] => [
  x / 320,
  (feet - 78 * s) / 240,
];

/** The size of the two who meet, and of the one who leaves: large enough to read their faces and their arms. */
export const MEET = 1.22,
  PART = 1.15;

/** Three short rays over two hands that meet. */
export const spark = (x: number, y: number): string =>
  `<path d="M${n(x)} ${n(y)}v-6.500M${n(x - 6.5)} ${n(y + 2)}l-4.600-4.600M${n(x + 6.5)} ${n(y + 2)}l4.600-4.600" fill="none" stroke="${K.coral}" stroke-width="2.200" stroke-linecap="round"/>`;

/** The steps someone has taken, as puffs of dust from where they came (`from`) to where they are now. */
export const trail = (from: number, to: number, y: number): string => {
  const dir = to > from ? 1 : -1,
    puffs: string[] = [];
  for (let x = to; (x - from) * dir > 0; x -= dir * 34) puffs.push(dust(x, y, dir));
  return puffs.join('');
};

/** A few flowers for the hand, drawn around the hand at (0, 0). */
export const bouquet = (): string =>
  `<path d="M0 2L-5.400-8M0 2V-10.500M0 2L5.400-8" fill="none" stroke="${K.leafS}" stroke-width="1.500" stroke-linecap="round"/>` +
  `<circle cx="-5.800" cy="-9.600" r="3.500" fill="${K.coral}"/><circle cx="5.800" cy="-9.600" r="3.500" fill="#F4A7B0"/><circle cx="0" cy="-12.600" r="3.800" fill="${K.yel}"/>` +
  `<circle cx="-5.800" cy="-9.600" r="1.200" fill="${K.yel}"/><circle cx="5.800" cy="-9.600" r="1.200" fill="${K.yel}"/><circle cx="0" cy="-12.600" r="1.300" fill="${K.ochreS}"/>` +
  `<path d="M-3 4.400L0-1.600l3 6Z" fill="#fff"/>`;

/** The edge of a street of beaten earth, where it meets the grass. */
const kerb = (time: Daylight): string =>
  time === 'day'
    ? '#DCC694'
    : time === 'gold'
      ? '#D3BA84'
      : time === 'dawn'
        ? '#DFCDA2'
        : '#C2B692';

type Sun = readonly [number, number];

/** The village street: three cottages in a row, a lamp, and the street before them. */
export const street = (time: Daylight, sun?: Sun): string =>
  backdrop(time, {
    horizon: 152,
    sun: sun ?? [278, 34],
    clouds: [
      [60, 30, 1],
      [180, 22, 0.7],
    ],
  }) +
  cottage(-6, 170, time, {
    w: 94,
    h: 46,
    door: 0.3,
    windows: [0.74],
    shutters: K.teal,
    boxes: true,
    chimney: 0.78,
    smoke: true,
  }) +
  cottage(108, 166, time, {
    w: 86,
    h: 40,
    roof: [K.ochre, K.ochreS],
    door: 0.68,
    doorC: [K.coral, K.terraS],
    windows: [0.26],
    shutters: K.terraS,
  }) +
  cottage(214, 170, time, {
    w: 112,
    h: 48,
    roof: [K.tealL, K.tealS],
    door: 0.26,
    doorC: [K.wood, K.woodS],
    windows: [0.66],
    shutters: K.ochreS,
    boxes: true,
    chimney: 0.2,
  }) +
  lamp(304, 182, time) +
  bush(100, 174, 0.8, time) +
  `<rect y="184" width="320" height="56" fill="${lightOf(time).lane}"/><rect y="184" width="320" height="3" fill="${kerb(time)}"/>` +
  cobbles(
    [
      [30, 200],
      [74, 228],
      [146, 196],
      [168, 226],
      [250, 232],
      [288, 202],
      [226, 196],
    ],
    time,
  ) +
  tuft(12, 184, time) +
  tuft(196, 184, time) +
  tuft(306, 184, time);

/** The bakery: its door (open or shut), the shop window with its bread under a striped awning, the sign. */
export function bakery(time: Daylight, open = true, sun?: Sun): string {
  const stripes = [0, 1, 2, 3, 4, 5, 6]
    .map(
      (i) =>
        `<path d="M${n(200 + i * 16)} 118h16l3 16h-16Z" fill="${i % 2 ? '#FBF3E2' : K.coral}"/>`,
    )
    .join('');
  const loaves = [212, 236, 262, 288]
    .map(
      (x, i) =>
        `<ellipse cx="${n(x)}" cy="${n(i % 2 ? 151 : 166)}" rx="9" ry="4.600" fill="${K.ochre}"/><path d="M${n(x - 5)} ${n(i % 2 ? 149.6 : 164.6)}l2 2.400M${n(x - 1)} ${n(i % 2 ? 149 : 164)}l2 2.400M${n(x + 3)} ${n(i % 2 ? 149.6 : 164.6)}l2 2.400" stroke="${K.ochreS}" stroke-width="1.200" stroke-linecap="round"/>`,
    )
    .join('');
  return (
    backdrop(time, { horizon: 150, sun: sun ?? [40, 36], clouds: [[112, 26, 0.8]] }) +
    tree(20, 178, 0.78, time) +
    cottage(138, 184, time, {
      w: 190,
      h: 86,
      rise: 40,
      roof: [K.ochre, K.ochreS],
      wall: ['#FCF2DE', '#E6CCA2'],
      door: 0.17,
      doorW: 30,
      open,
      doorC: [K.terra, K.terraS],
      chimney: 0.84,
      smoke: true,
    }) +
    // the shop window with its shelves of bread, under a striped awning
    `<rect x="198" y="134" width="112" height="42" rx="2" fill="#fff"/><rect x="201" y="137" width="106" height="36" fill="#BFE3E6"/><path d="M201 137h106v12Z" fill="#fff" opacity=".35"/>` +
    `<rect x="201" y="155" width="106" height="2.400" fill="${K.wood}"/><rect x="201" y="170.600" width="106" height="2.400" fill="${K.wood}"/>` +
    loaves +
    stripes +
    `<path d="M200 134h115v3.600q-8 4-16 0-8 4-16.400 0-8 4-16.400 0-8 4-16.400 0-8 4-16.400 0-8 4-16.400 0-8.500 4-17 0Z" fill="${K.terraS}" opacity=".9"/>` +
    // the baker's sign: a pretzel on a board
    `<path d="M140 96h-26" stroke="${K.ink}" stroke-width="2.200" opacity=".75"/><path d="M118 96v5" stroke="${K.ink}" stroke-width="1.600" opacity=".75"/><circle cx="118" cy="113" r="12" fill="${K.wall}"/><circle cx="118" cy="113" r="12" fill="none" stroke="${K.woodS}" stroke-width="2.400"/>` +
    `<path d="M111.500 117.500q-3.500-9 6.500-9t6.500 9q-2.200 3.200-6.500-2.200-4.300 5.400-6.500 2.200Z" fill="none" stroke="${K.ochreS}" stroke-width="2.400" stroke-linejoin="round"/>` +
    // a crate of bread and a pot beside the door
    `<rect x="206" y="178" width="26" height="12" rx="1.500" fill="${K.wood}"/><rect x="206" y="184" width="26" height="1.600" fill="${K.woodS}"/><ellipse cx="213" cy="178" rx="6" ry="3.400" fill="${K.ochre}"/><ellipse cx="225" cy="178" rx="6" ry="3.400" fill="${K.ochreS}"/>` +
    `<rect y="190" width="320" height="50" fill="${lightOf(time).lane}"/><rect y="190" width="320" height="3" fill="${kerb(time)}"/>` +
    cobbles(
      [
        [24, 206],
        [88, 232],
        [150, 202],
        [214, 230],
        [270, 208],
        [300, 232],
      ],
      time,
    ) +
    bush(292, 192, 0.8, time)
  );
}

/** The village gate: two carved posts under a small roof, the fence on both sides, and the way out. */
export const gateway = (time: Daylight, sun?: Sun): string =>
  backdrop(time, {
    horizon: 150,
    sun: sun ?? [284, 36],
    clouds: [
      [40, 34, 0.9],
      [206, 50, 0.6],
    ],
  }) +
  cottage(-10, 174, time, {
    w: 78,
    h: 36,
    windows: [0.5],
    shutters: K.teal,
    door: null,
    chimney: 0.7,
    smoke: true,
  }) +
  cottage(190, 174, time, {
    w: 104,
    h: 38,
    roof: [K.tealL, K.tealS],
    windows: [0.3, 0.72],
    shutters: K.ochreS,
    door: null,
  }) +
  tree(306, 178, 0.74, time) +
  ground(
    time,
    [
      [60, 218, 40],
      [250, 200, 30],
    ],
    'l',
  ) +
  lane('M98 194h46q4 14 30 16H320v26H150q-50-6-52-42Z', time) +
  lane('M108 176h26l10 18H98Z', time) +
  fence(0, 76, 194, { h: 28 }) +
  fence(166, 320, 194, { h: 28 }) +
  // the gate: two carved posts under a small shingled roof, its two leaves swung open
  `<path d="M84 196V172l-20 8v22Z" fill="${K.wood}"/><path d="M84 196V172l-4 1.600v24Z" fill="${K.woodS}"/><path d="M158 196V172l20 8v22Z" fill="${K.wood}"/><path d="M174 178.400l4 1.600v22l-4-1.600Z" fill="${K.woodS}"/><path d="M82 188l-16 7M82 180l-16 7M160 180l16 7M160 188l16 7" stroke="${K.woodS}" stroke-width="1.600" opacity=".7"/>` +
  `<rect x="84" y="96" width="10" height="100" fill="${K.wood}"/><rect x="90" y="96" width="4" height="100" fill="${K.woodS}"/><rect x="148" y="96" width="10" height="100" fill="${K.wood}"/><rect x="154" y="96" width="4" height="100" fill="${K.woodS}"/>` +
  `<path d="M94 122q27-20 54 0v-9q-27-20-54 0Z" fill="${K.wood}"/><path d="M121 107q15 0 27 6v9q-12-6-27-6Z" fill="${K.woodS}"/>` +
  `<circle cx="121" cy="111.500" r="3.400" fill="${K.yel}"/><path d="M89 108v80M153 108v80" stroke="${K.yel}" stroke-width="1.300" stroke-dasharray="2 6" opacity=".85"/>` +
  `<path d="M70 98l14-16h74l14 16Z" fill="${K.terra}"/><path d="M142 82h16l14 16h-20Z" fill="${K.terraS}"/><path d="M82 90h78" stroke="${K.terraS}" stroke-width="1.400" opacity=".8"/><rect x="70" y="97" width="102" height="3.600" rx="1" fill="${K.terraS}"/>` +
  tuft(40, 222, time) +
  tuft(300, 232, time) +
  flower(180, 198, K.coral) +
  flower(300, 198, K.yel);

/** The path that leaves the village over the hill, with the signpost where it begins. */
export const hillPath = (time: Daylight, sun?: Sun): string =>
  backdrop(time, {
    horizon: 142,
    sun: sun ?? [60, 40],
    clouds: [
      [150, 30, 0.9],
      [262, 52, 0.6],
    ],
  }) +
  birds(204, 78) +
  farVillage(18, 126, time) +
  `<path d="M150 240Q214 190 196 170T268 136l6 2q-58 14-40 36T228 240Z" fill="${lightOf(time).lane}"/>` +
  `<path d="M268 136q16-6 22-14l3 1q-7 10-19 15Z" fill="${lightOf(time).lane}" opacity=".8"/>` +
  tree(292, 158, 0.6, time) +
  tree(134, 164, 0.74, time) +
  bush(256, 190, 0.8, time) +
  // a signpost where the path leaves the village
  `<rect x="36" y="150" width="4.600" height="50" fill="${K.wood}"/><rect x="38.800" y="150" width="1.800" height="50" fill="${K.woodS}"/><path d="M24 156h30l7 5.500-7 5.500H24Z" fill="${K.wall}"/><path d="M52 172H22l-7 5.500 7 5.500h30Z" fill="${K.wallS}"/>` +
  tuft(64, 200, time) +
  ground(
    time,
    [
      [70, 206, 44],
      [280, 220, 34],
      [150, 180, 30],
    ],
    'r',
  ) +
  tuft(292, 226, time) +
  tuft(180, 232, time) +
  flower(118, 214, K.coral) +
  flower(280, 208, K.yel) +
  flower(22, 228, '#F4A7B0');

/**
 * The market stall on the village square, in two parts: what stands behind whoever sells there (the square, the
 * posts, the striped roof), and the counter with its crates of fruit, which is drawn in front of them.
 */
export function marketBack(time: Daylight, sun?: Sun): string {
  const roof = [0, 1, 2, 3, 4, 5, 6, 7]
      .map(
        (i) =>
          `<path d="M${n(164 + i * 18.5)} 62h18.500v20h-18.500Z" fill="${i % 2 ? '#FBF3E2' : '#5FA36B'}"/>`,
      )
      .join(''),
    edge = `M164 82h148v3${'q-9.250 5-18.500 0'.repeat(8)}Z`;
  return (
    backdrop(time, { horizon: 150, sun: sun ?? [58, 36], clouds: [[136, 30, 0.8]] }) +
    cottage(-14, 176, time, {
      w: 100,
      h: 46,
      windows: [0.32, 0.72],
      shutters: K.teal,
      boxes: true,
      door: null,
      chimney: 0.72,
      smoke: true,
    }) +
    tree(128, 180, 0.86, time) +
    `<rect y="186" width="320" height="54" fill="${lightOf(time).lane}"/><rect y="186" width="320" height="3" fill="${kerb(time)}"/>` +
    cobbles(
      [
        [24, 204],
        [96, 232],
        [150, 200],
        [62, 222],
        [128, 216],
      ],
      time,
    ) +
    tuft(8, 186, time) +
    tuft(150, 186, time) +
    `<rect x="170" y="88" width="136" height="70" fill="#EADBB9"/><rect x="170" y="88" width="136" height="6" fill="${K.ink}" opacity=".1"/>` +
    `<rect x="168" y="62" width="5.400" height="126" fill="${K.wood}"/><rect x="171" y="62" width="2.400" height="126" fill="${K.woodS}"/><rect x="303" y="62" width="5.400" height="126" fill="${K.wood}"/><rect x="306" y="62" width="2.400" height="126" fill="${K.woodS}"/>` +
    roof +
    `<path d="${edge}" fill="#3F8A56"/>`
  );
}
export function marketCounter(): string {
  const crate = (x: number, fruit: string): string =>
    `<rect x="${n(x)}" y="138" width="36" height="17" rx="1.500" fill="${K.woodS}"/>` +
    [5, 14, 23, 31]
      .map(
        (dx, i) =>
          `<circle cx="${n(x + dx)}" cy="${n(i % 2 ? 139 : 137.4)}" r="5.200" fill="${fruit}"/>`,
      )
      .join('') +
    `<rect x="${n(x)}" y="145" width="36" height="10" rx="1.500" fill="${K.wood}"/><path d="M${n(x + 12)} 145v10M${n(x + 24)} 145v10" stroke="${K.woodS}" stroke-width="1.200"/>`;
  return (
    crate(198, K.coral) +
    crate(236, K.yel) +
    crate(274, K.lilac) +
    `<rect x="166" y="154" width="146" height="36" fill="${K.wood}"/><rect x="166" y="154" width="146" height="5.400" fill="#D7AC76"/><rect x="166" y="186" width="146" height="4" fill="${K.woodS}"/>` +
    `<path d="M202 159.400v27M239 159.400v27M276 159.400v27" stroke="${K.woodS}" stroke-width="1.500"/>` +
    `<path d="M166 190h152l5 4.500H171Z" fill="${K.ink}" opacity=".1"/>`
  );
}

/** The middle of the bedroom's window and of its doorway: where a night scene puts the moon and the light of the hall. */
export const ROOM_WINDOW: readonly [number, number] = [138, 74];

/** Someone's head on the pillow, the eyes shut. */
const asleep = (p: Person): string =>
  `<circle cx="262" cy="143" r="12.400" fill="${p.skin}"/><path d="M249.600 143a12.400 12.400 0 0 1 24.800 0q-3.400-7.400-12.400-7.400t-12.400 7.400Z" fill="${p.hair}"/>` +
  `<path d="M254.800 145.400q2.200 2 4.400 0M264.800 145.400q2.200 2 4.400 0" fill="none" stroke="${K.ink}" stroke-width="1.300" stroke-linecap="round"/>` +
  `<path d="M259.400 150.400q2.600 2 5.200 0" fill="none" stroke="${K.ink}" stroke-width="1.200" stroke-linecap="round"/><circle cx="254" cy="149" r="2.200" fill="${K.coral}" opacity=".28"/><circle cx="270" cy="149" r="2.200" fill="${K.coral}" opacity=".28"/>`;

/**
 * A child's room: the door on the left, the window with the sky of this hour, the bed on the right. `inBed`: who
 * lies in it, tucked in; left out, the blanket is thrown back and the bed is empty.
 */
export function bedroom(time: Daylight, inBed?: Person): string {
  const L = lightOf(time),
    sunUp =
      time === 'dawn'
        ? `<circle cx="138" cy="104" r="15" fill="${L.halo}" opacity=".8"/><circle cx="138" cy="104" r="9.500" fill="${L.sun}"/>`
        : time === 'night'
          ? ''
          : `<circle cx="156" cy="58" r="9" fill="${L.sun}"/>`;
  return (
    `<rect width="320" height="190" fill="#F5E6CC"/><rect y="186" width="320" height="54" fill="#D4A76F"/><path d="M0 204h320M0 222h320" stroke="#BE8F58" stroke-width="1.400"/><rect y="182" width="320" height="6" fill="#E6D2AF"/>` +
    // the door, open to the hall
    `<rect x="12" y="84" width="60" height="104" rx="2" fill="${K.woodS}"/><rect x="17" y="89" width="50" height="97" fill="${time === 'night' ? '#D9B36C' : '#EAD8B4'}"/><path d="M67 89l11 5v97l-11-5Z" fill="${K.teal}"/><path d="M74 92.200l4 1.800v97l-4-1.800Z" fill="${K.tealS}"/><circle cx="71" cy="142" r="1.600" fill="${K.yel}"/>` +
    // the window: the sky of this hour over the hills, between two curtains
    `<rect x="92" y="30" width="92" height="94" rx="3" fill="#fff"/><rect x="97" y="35" width="82" height="84" fill="${L.sky}"/><rect x="97" y="80" width="82" height="39" fill="${L.glow}"/>` +
    sunUp +
    `<path d="M97 108q22-12 42-4t40-6v21H97Z" fill="${L.far[0]}"/><path d="M97 114q30-8 82-2v7H97Z" fill="${L.far[1]}"/>` +
    `<path d="M138 35v84M97 77h82" stroke="#fff" stroke-width="3"/>` +
    `<rect x="84" y="24" width="108" height="5" rx="2" fill="${K.woodS}"/><path d="M88 29h20q3 48-8 98h-12Z" fill="${K.coral}"/><path d="M100 29h8q3 48-8 98h-4q8-50 4-98Z" fill="${K.terraS}"/><path d="M188 29h-20q-3 48 8 98h12Z" fill="${K.coral}"/><path d="M188 29h-6v98h6Z" fill="${K.terraS}"/>` +
    // a picture on the wall, and a rug
    `<rect x="222" y="52" width="46" height="34" rx="2" fill="${K.wood}"/><rect x="226" y="56" width="38" height="26" fill="#DCEFF0"/><path d="M226 76q10-10 19-4t19-4v14h-38Z" fill="#A9C86F"/><circle cx="254" cy="64" r="4" fill="${K.yel}"/>` +
    `<ellipse cx="112" cy="216" rx="62" ry="13" fill="#E7B49E"/><ellipse cx="112" cy="216" rx="50" ry="9.500" fill="#F2CBB8"/>` +
    // the bedside table with its lamp
    `<rect x="150" y="160" width="26" height="30" rx="2" fill="${K.wood}"/><rect x="150" y="160" width="26" height="4" fill="#D7AC76"/><circle cx="163" cy="176" r="1.600" fill="${K.woodS}"/>` +
    `<rect x="161.400" y="146" width="3.200" height="14" fill="${K.woodS}"/><path d="M154 146h18l-4-14h-10Z" fill="${time === 'night' ? '#FFE08A' : '#F7F1DE'}"/>` +
    // the bed: headboard, mattress, pillow, whoever sleeps, blanket
    `<rect x="294" y="108" width="11" height="86" rx="3.500" fill="${K.wood}"/><rect x="300" y="108" width="5" height="86" rx="2.500" fill="${K.woodS}"/><rect x="180" y="142" width="9" height="52" rx="3" fill="${K.wood}"/>` +
    `<rect x="186" y="152" width="110" height="18" rx="3" fill="#FBF3E2"/><rect x="184" y="168" width="114" height="11" rx="2" fill="${K.woodS}"/><rect x="188" y="179" width="5" height="13" fill="${K.woodS}"/><rect x="288" y="179" width="5" height="13" fill="${K.woodS}"/>` +
    bedding(inBed)
  );
}

/** The bed's pillow and blanket, with whoever lies there. A night scene draws them once more in the lamp's light. */
export function bedding(inBed?: Person): string {
  return (
    `<ellipse cx="266" cy="150" rx="24" ry="9" fill="#fff"/><path d="M243 152a24 9 0 0 0 46 0a30 12 0 0 1-46 0Z" fill="#E6DFD0"/>` +
    (inBed
      ? asleep(inBed) +
        `<path d="M186 172v-14q0-8 10-9l40-3q10-1 16 5l6 5h-8q4 6 0 16Z" fill="${K.teal}"/><path d="M240 156h18l-8-6q-6-5-14-4Z" fill="${K.tealL}"/><path d="M186 172v-8h64q3 4 0 8Z" fill="${K.tealS}"/>`
      : `<path d="M186 172v-12q0-6 8-6h30q8 0 8 6v12Z" fill="${K.teal}"/><path d="M232 160q10-14 24-6l-14 18h-10Z" fill="${K.tealL}"/><path d="M186 172v-7h46v7Z" fill="${K.tealS}"/>`)
  );
}
