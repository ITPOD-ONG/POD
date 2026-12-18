import type { LessonStatus, MapLesson, MedalTier } from '../../../core/domain/map/map-progress';
import { gStops, rd, STAR_D } from './draw-kit';

/*
 * The lesson checkpoints on the world map (the prototype's features/checkpoints.js), verbatim: soft illustrated
 * platforms. Done is a round leaf-green platform with grass tufts and a cream check; current is a scalloped honey
 * "cookie" with the lesson number, a breathing pool of honey light and rising motes; locked is an irregular stone with
 * a crack and a lock. The level test stacks three platforms (teal base) with a star on top, or its medal once passed.
 * Shape and label text carry the state, never colour alone. Gradient ids are unique per node.
 *
 * The prototype's lesson id, number and kind are the port's key, number and kind === 'podium'.
 */

type Material = Readonly<{
  top: string;
  inner: string;
  rim: string;
  side: string;
  low: string;
  ink: string;
  inkLo: string;
  glow: string;
}>;
type MaterialKey = LessonStatus | 'teal' | MedalTier;
type Shape = 'round' | 'scallop' | 'rock';
type ShapePoint = readonly [number, number, number];
type Extras = Readonly<{ defs?: string; back?: string; mid?: string; front?: string }>;

const COZY = "'POD Baloo','Baloo 2',ui-rounded,'Segoe UI',system-ui,sans-serif";

const CURRENT: Material = {
  top: '#FFC83D',
  inner: '#FFD45F',
  rim: '#FFEBA8',
  side: '#E8992A',
  low: '#C77A16',
  ink: '#8A4C06',
  inkLo: '#FFE7A2',
  glow: '#FFEAAA',
};
const CPM: Readonly<Record<MaterialKey, Material>> = {
  done: {
    top: '#86D365',
    inner: '#97DB78',
    rim: '#C2F0A2',
    side: '#4FA23B',
    low: '#3B852E',
    ink: '#FFFBEA',
    inkLo: '#3B852E',
    glow: '#C2F29C',
  },
  current: CURRENT,
  locked: {
    top: '#D4CEC1',
    inner: '#DED9CE',
    rim: '#EFEBE3',
    side: '#A79F90',
    low: '#8E8779',
    ink: '#7E776A',
    inkLo: '#EFEBE3',
    glow: '#E4DFD4',
  },
  teal: {
    top: '#3FB4A5',
    inner: '#4FC0B1',
    rim: '#9BE3D4',
    side: '#1D8D82',
    low: '#13716A',
    ink: '#FFFBEA',
    inkLo: '#13716A',
    glow: '#9BE3D4',
  },
  silver: {
    top: '#DCE3EC',
    inner: '#E7ECF2',
    rim: '#FFFFFF',
    side: '#A8B3C2',
    low: '#8C97A7',
    ink: '#4E5A6C',
    inkLo: '#FFFFFF',
    glow: '#F0F5FA',
  },
  bronze: {
    top: '#E9A878',
    inner: '#F0B88D',
    rim: '#FFD9BC',
    side: '#B8703F',
    low: '#97582E',
    ink: '#6A3412',
    inkLo: '#FFD9BC',
    glow: '#FFDCC2',
  },
  gold: CURRENT,
};

/** Outline points of a platform top: round, scalloped (cookie) or rock (irregular, deterministic per seed). */
function cpShape(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  shape: Shape,
  seed = 1,
  n = 72,
): ShapePoint[] {
  const pts: ShapePoint[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const k =
      shape === 'scallop'
        ? 1 + 0.045 * Math.cos(12 * t)
        : shape === 'rock'
          ? 1 +
            0.055 * Math.sin(3 * t + seed) +
            0.035 * Math.sin(5 * t + seed * 2.1) +
            0.018 * Math.sin(9 * t + seed)
          : 1;
    pts.push([cx + rx * k * Math.cos(t), cy + ry * k * Math.sin(t), t]);
  }
  return pts;
}
const ptsD = (pts: readonly ShapePoint[]): string =>
  'M' + pts.map((p) => `${String(rd(p[0]))} ${String(rd(p[1]))}`).join('L') + 'Z';
/** The lower half of a top outline swept down by h: the visible side band of the extruded platform. */
function cpBand(pts: readonly ShapePoint[], y0: number, y1: number): string {
  const a = pts.filter((p) => p[2] <= Math.PI + 0.05).sort((p, q) => p[2] - q[2]);
  return (
    'M' +
    a.map((p) => `${String(rd(p[0]))} ${String(rd(p[1] + y0))}`).join('L') +
    'L' +
    a
      .slice()
      .reverse()
      .map((p) => `${String(rd(p[0]))} ${String(rd(p[1] + y1))}`)
      .join('L') +
    'Z'
  );
}
function platform(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  h: number,
  m: Material,
  shape: Shape,
  seed = 1,
  k = 1,
): string {
  const top = cpShape(cx, cy, rx, ry, shape, seed),
    inner = cpShape(cx, cy - 0.4 * k, rx - 4.4 * k, ry - 3.6 * k, shape, seed);
  const rim = top.filter((p) => p[2] > Math.PI * 1.05 && p[2] < Math.PI * 1.62);
  const front = cpShape(cx, cy - 0.4 * k, rx - 4.4 * k, ry - 3.6 * k, shape, seed).filter(
    (p) => p[2] > 0.35 && p[2] < Math.PI - 0.35,
  );
  return (
    `<path d="${cpBand(top, 0, h)}" fill="${m.side}"/><path d="${cpBand(top, h * 0.55, h)}" fill="${m.low}"/>` +
    `<path d="${ptsD(top)}" fill="${m.top}"/><path d="${ptsD(inner)}" fill="${m.inner}"/>` +
    `<path d="M${rim.map((p) => `${String(rd(p[0] + 0.6 * k))} ${String(rd(p[1] + 0.9 * k))}`).join('L')}" fill="none" stroke="${m.rim}" stroke-width="${String(rd(2.4 * k))}" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="M${front.map((p) => `${String(rd(p[0]))} ${String(rd(p[1]))}`).join('L')}" fill="none" stroke="${m.side}" stroke-width="${String(rd(1.3 * k))}" stroke-linecap="round" opacity=".45"/>`
  );
}
const n2 = (n: number): string => String(rd(n));
const tuft = (x: number, y: number, s: number, c: string, c2: string): string =>
  `<path d="M${String(x)} ${String(y)}q${n2(-1.6 * s)} ${n2(-3.2 * s)} ${n2(-3.4 * s)} ${n2(-3.6 * s)}q${n2(2.4 * s)} ${n2(0.6 * s)} ${n2(3 * s)} ${n2(2.2 * s)}q${n2(0.2 * s)} ${n2(-2.6 * s)} ${n2(1.6 * s)} ${n2(-4.4 * s)}q${n2(0.6 * s)} ${n2(2.6 * s)} ${n2(0.4 * s)} ${n2(4.2 * s)}q${n2(1 * s)} ${n2(-1.6 * s)} ${n2(3 * s)} ${n2(-2)}q${n2(-1.4 * s)} ${n2(1.6 * s)} ${n2(-1.8 * s)} ${n2(3.6 * s)}Z" fill="${c}"/>` +
  `<circle cx="${n2(x - 0.4 * s)}" cy="${n2(y - 1.4 * s)}" r="${n2(0.6 * s)}" fill="${c2}"/>`;
const sparkle = (x: number, y: number, s: number, c: string): string =>
  `<path d="M${String(x)} ${n2(y - 3 * s)}q${n2(0.5 * s)} ${n2(2.5 * s)} ${n2(3 * s)} ${n2(3 * s)}q${n2(-2.5 * s)} ${n2(0.5 * s)} ${n2(-3 * s)} ${n2(3 * s)}q${n2(-0.5 * s)} ${n2(-2.5 * s)} ${n2(-3 * s)} ${n2(-3 * s)}q${n2(2.5 * s)} ${n2(-0.5 * s)} ${n2(3 * s)} ${n2(-3 * s)}Z" fill="${c}"/>`;
const CP_GLYPH = {
  done:
    `<path d="M-7.6 .4-2.3 5.6 7.8-4.6" stroke="#3B852E" stroke-width="5.4" fill="none" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 2)"/>` +
    `<path d="M-7.6 .4-2.3 5.6 7.8-4.6" stroke="#FFFBEA" stroke-width="5.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  locked:
    `<g transform="translate(0 1.6)" fill="#8E8779"><rect x="-6.6" y="-1.4" width="13.2" height="10.2" rx="3.4"/></g>` +
    `<path d="M-3.8 -1.6v-2.2a3.8 3.8 0 0 1 7.6 0v2.2" fill="none" stroke="#7E776A" stroke-width="2.8" stroke-linecap="round"/>` +
    `<rect x="-6.6" y="-1.4" width="13.2" height="10.2" rx="3.4" fill="#F4F1EA"/><rect x="-6.6" y="4.6" width="13.2" height="4.2" rx="2" fill="#E2DDD2"/>` +
    `<circle cx="0" cy="2.4" r="1.6" fill="#7E776A"/><path d="M0 2.6v2.8" stroke="#7E776A" stroke-width="1.6" stroke-linecap="round"/>`,
} as const;
/** The lesson number, engraved into the honey face (a light catch below, the warm brown numeral above). */
const cpNumeral = (n: number, m: Material): string =>
  `<text x="0" y="8.6" text-anchor="middle" font-family="${COZY}" font-weight="800" font-size="25" fill="${m.inkLo}" transform="translate(0 1.4)">${String(n)}</text>` +
  `<text x="0" y="8.6" text-anchor="middle" font-family="${COZY}" font-weight="800" font-size="25" fill="${m.ink}">${String(n)}</text>`;
const cpStar = (fill: string, dark: string): string =>
  `<path d="${STAR_D}" fill="${dark}" stroke="${dark}" stroke-width="3.4" stroke-linejoin="round" transform="translate(0 1.8)"/>` +
  `<path d="${STAR_D}" fill="${fill}" stroke="${fill}" stroke-width="3.4" stroke-linejoin="round"/>`;
const CP_SHAPE: Readonly<Record<LessonStatus, Shape>> = {
  done: 'round',
  current: 'scallop',
  locked: 'rock',
};

function discArt(l: MapLesson, st: LessonStatus, x: Extras = {}): string {
  const m = CPM[st],
    glyph = st === 'current' ? cpNumeral(l.number, m) : CP_GLYPH[st];
  // Hand-placed platforms: a slight, steady tilt per lesson (the current one sits level under the learner).
  const tilt = st === 'current' ? 0 : rd((((l.number * 37) % 5) - 2) * 0.9);
  const deco =
    st === 'done'
      ? tuft(11, 58, 1.1, '#5FB548', '#FFFFFF') +
        tuft(63, 56, 0.9, '#5FB548', '#FFD8E4') +
        tuft(57, 60.5, 0.7, '#4FA23B', '#FFF3B0')
      : st === 'locked'
        ? `<ellipse cx="9" cy="58.6" rx="3.6" ry="2.4" fill="#A79F90"/><ellipse cx="8.6" cy="57.9" rx="2.6" ry="1.5" fill="#C9C2B4"/><ellipse cx="63.6" cy="57" rx="2.6" ry="1.8" fill="#A79F90"/><ellipse cx="63.3" cy="56.5" rx="1.8" ry="1.1" fill="#C9C2B4"/>`
        : sparkle(8, 30, 1.1, '#FFE7A0') +
          sparkle(65, 27, 0.9, '#FFF3C4') +
          sparkle(60, 60, 0.7, '#FFE7A0');
  const crack =
    st === 'locked'
      ? '<path d="M50.6 31.4l-3 3.4 1.8 1.6-2.4 3" fill="none" stroke="#A79F90" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>'
      : '';
  return (
    `<svg viewBox="0 0 72 80"><defs>${x.defs ?? ''}</defs>${x.back ?? ''}` +
    `<ellipse cx="37" cy="58.6" rx="30" ry="8.2" fill="#1E2A3B" opacity=".16"/>${deco}<g${tilt ? ` transform="rotate(${String(tilt)} 36 50)"` : ''}>` +
    platform(36, 40, 26, 18, 9, m, CP_SHAPE[st], l.number) +
    crack +
    (x.mid ?? '') +
    `<g transform="translate(36 41.4) scale(1 .8)">${glyph}</g>` +
    (x.front ?? '') +
    `</g></svg>`
  );
}

/**
 * Level-test cairn: three stacked platforms on brand teal; the top one carries the state (gold when it is next, the
 * earned medal once passed, stone while locked) with a star (or the lock).
 */
function podiumArt(st: LessonStatus, tier: MedalTier | null, x: Extras = {}): string {
  const medal = st === 'done' && tier ? tier : null;
  const mb = st === 'locked' ? CPM.locked : CPM.teal,
    mt = medal ? CPM[medal] : CPM[st];
  const glyph =
    st === 'locked'
      ? `<g transform="translate(50 39.6) scale(.74 .5)">${CP_GLYPH.locked}</g>`
      : `<g transform="translate(50 38.6) scale(.9 .5)">${cpStar(st === 'current' ? '#FFFBEA' : medal ? mt.ink : '#FFF3C4', st === 'current' ? '#C77A16' : mt.low)}</g>`;
  return (
    `<svg viewBox="0 0 100 100"><defs>${x.defs ?? ''}</defs>${x.back ?? ''}` +
    `<ellipse cx="52" cy="86" rx="48" ry="10" fill="#1E2A3B" opacity=".16"/>` +
    platform(50, 66, 46, 18, 10, mb, st === 'locked' ? 'rock' : 'round', 3) +
    platform(49.5, 52, 33, 13, 8.5, mb, st === 'locked' ? 'rock' : 'round', 5, 0.9) +
    platform(50, 39, 21, 8.5, 8.5, mt, st === 'locked' ? 'rock' : 'scallop', 7, 0.8) +
    (x.mid ?? '') +
    glyph +
    (x.front ?? '') +
    (st !== 'locked' ? sparkle(14, 46, 1.2, '#FFE7A0') + sparkle(87, 40, 1, '#FFF3C4') : '') +
    `</svg>`
  );
}

const isPodium = (l: MapLesson): boolean => l.kind === 'podium';

/** The platform alone. */
export function checkpointBase(
  l: MapLesson,
  st: LessonStatus,
  tier: MedalTier | null = null,
): string {
  return isPodium(l) ? podiumArt(st, tier) : discArt(l, st);
}

/**
 * Map checkpoint: the base platform plus its state signature. The current lesson gets a breathing pool of honey light
 * under the stone and motes that drift up and fade. The level test's medal is the progress's tier.
 */
export function checkpoint(l: MapLesson, st: LessonStatus, tier: MedalTier | null): string {
  const pod = isPodium(l),
    id = `cp${l.key}${st.charAt(0)}`;
  const [tx, ty, trx, tr] = pod ? [50, 39, 21, 8.5] : [36, 40, 26, 18];
  let x: Extras = {};
  if (st === 'current') {
    const [cx, cy, rx, ry] = pod ? [50, 62, 56, 32] : [36, 47, 40, 28];
    const mote = (mx: number, my: number, r: number, d: number): string =>
      `<circle class="cp-mote" style="--d:${String(d)}s" cx="${n2(mx)}" cy="${n2(my)}" r="${String(r)}" fill="url(#${id}m)"/>`;
    x = {
      defs:
        `<radialGradient id="${id}g">${gStops([
          [0, '#FFF3C4', 0.95],
          [0.5, '#FFD45C', 0.5],
          [1, '#FFC83D', 0],
        ])}</radialGradient>` +
        `<radialGradient id="${id}l" cx=".45" cy=".42" r=".6">${gStops([
          [0, '#FFFDF0', 0.85],
          [1, '#FFF6D0', 0],
        ])}</radialGradient>` +
        `<radialGradient id="${id}m">${gStops([
          [0, '#FFFDF0'],
          [0.45, '#FFE9A0', 0.85],
          [1, '#FFD45C', 0],
        ])}</radialGradient>`,
      back: `<g class="cp-sig" aria-hidden="true"><ellipse class="cp-glow" cx="${String(cx)}" cy="${String(cy)}" rx="${String(rx)}" ry="${String(ry)}" fill="url(#${id}g)"/></g>`,
      front:
        `<g class="cp-motes" aria-hidden="true">${mote(tx - trx * 0.78, ty - 1, 3, 0)}${mote(tx + trx * 0.7, ty - 3, 2.6, -1.5)}` +
        `${mote(tx + trx * 0.18, ty - tr * 0.7, 2.2, -2.9)}${mote(tx - trx * 0.3, ty + tr * 0.35, 2.4, -3.9)}</g>`,
    };
  }
  return pod ? podiumArt(st, tier, x) : discArt(l, st, x);
}
