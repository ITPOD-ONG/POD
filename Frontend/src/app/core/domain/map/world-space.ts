/*
 * World space (Phase 8, proposed; the prototype's art/world-space.js): the design map with the room the lessons' stones
 * need. The whole map is authored in design units (world-map.ts, 400 × 1400) and stays that way.
 *
 * Stops (owner direction, 2026-12-15): a chapter has its stones directly on the road it already has. The curve from its
 * checkpoint to the next road point is split at the stones (de Casteljau), so the road keeps its exact shape; the route
 * only gains the stones as points to walk to.
 *
 * Grow (owner direction, 2026-12-16): where the road between two checkpoints is too short for five stones, a stop asks
 * for `grow` map units. The world is then stretched gently between those two checkpoints: a thing whose ground line
 * lies between them moves down by its share of `grow` (none at the upper checkpoint, all of it at the lower one), and
 * everything below moves down by all of it. Things move whole, so no artwork is stretched; only the spacing between
 * them grows a little. The road between the two checkpoints is stretched with the same map (an affine map of its
 * curve, so it stays one smooth curve).
 *
 * With no stops the world is the design map unit for unit, and every helper returns its input unchanged (same numbers,
 * no extra markup), which keeps the classic map (`?path=classic`) exactly as it was.
 *
 * Not ported: the prototype's band mechanism (an inserted meadow at a cut line). No chapter uses it (its BANDS table
 * is empty) and the owner chose stones on the existing road instead.
 */
import { nth, type Point } from './geometry';
import { ORDER, ROLLOUT, STOPS } from './lesson-path';
import { MH, MW, N, REGIONS, RIDX, ROUTE, type Region } from './world-map';

/** A cubic curve: [start, control 1, control 2, end]. */
export type Segment = readonly [Point, Point, Point, Point];
/** A chapter's stones: `at` as fractions of the road's length from its checkpoint to the next road point. */
export type WorldStop = Readonly<{ cat: string; at: readonly number[]; grow?: number }>;
/** A lesson's stone on the road: `r` is its index in the world's ROUTE. */
export type PathStone = Readonly<{ id: string; cat: string; n: number; at: Point; r: number }>;

export type WorldSpace = Readonly<{
  /** World width and height (map units). */
  MW: number;
  WH: number;
  /** True when the road is the design map's road with no extra points (no stops). */
  plain: boolean;
  /** How far a design y moves down, and where it lands. */
  dy: (y: number) => number;
  wy: (y: number) => number;
  /** A design point in world units (the same array when it does not move). */
  at: (p: Point) => Point;
  /** Markup whose ground line is design y, moved with it (no wrapper when it stays). */
  g: (y: number, svg: string) => string;
  /** 'left:…%;top:…%' for an HTML overlay at a design point / at a world point. */
  pct: (p: Point) => string;
  wpct: (p: Point) => string;
  /** SVG path data with every point moved by its own y (footpaths that span a stretch). */
  path: (d: string) => string;
  /** Checkpoints and road points in world units; after a chapter's checkpoint come its five stones. */
  N: readonly Point[];
  ROUTE: readonly Point[];
  RIDX: readonly number[];
  /** The stones in walking order. */
  STEPS: readonly PathStone[];
  /** world-map.ts REGIONS with world y0 / y1. */
  REGIONS: readonly Region[];
  /** SVG path data of the drawn road from its start to ROUTE index k (default: the whole road). */
  road: (k?: number) => string;
  /** Points along the drawn road from ROUTE index a to b (either direction), for walking. */
  curve: (a: number, b: number, step?: number) => Point[];
}>;

const rd = (n: number): number => Math.round(n * 10) / 10;
const lerp = (a: Point, b: Point, t: number): Point => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
];
/** The shared core's smooth() (geometry.ts): the curve from P[i] to P[i + 1], Catmull-Rom with clamped ends. */
function classicSeg(P: readonly Point[], i: number): Segment {
  const p1 = nth(P, i),
    p0 = P[i - 1] ?? p1,
    p2 = nth(P, i + 1),
    p3 = P[i + 2] ?? p2;
  return [
    p1,
    [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6],
    [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6],
    p2,
  ];
}
function pointAt([a, b, c, d]: Segment, t: number): Point {
  const u = 1 - t,
    A = u * u * u,
    B = 3 * u * u * t,
    C = 3 * u * t * t,
    D = t * t * t;
  return [A * a[0] + B * b[0] + C * c[0] + D * d[0], A * a[1] + B * b[1] + C * c[1] + D * d[1]];
}
/** de Casteljau: the two parts of a segment at t. */
function split([a, b, c, d]: Segment, t: number): [Segment, Segment] {
  const ab = lerp(a, b, t),
    bc = lerp(b, c, t),
    cd = lerp(c, d, t),
    abc = lerp(ab, bc, t),
    bcd = lerp(bc, cd, t),
    m = lerp(abc, bcd, t);
  return [
    [a, ab, abc, m],
    [m, bcd, cd, d],
  ];
}
const mapSeg = (s: Segment, f: (p: Point) => Point): Segment => [
  f(s[0]),
  f(s[1]),
  f(s[2]),
  f(s[3]),
];
/** Points along a segment, about every `step` units (its start excluded). */
function sample(s: Segment, step: number): Point[] {
  const n = Math.max(2, Math.ceil(Math.hypot(s[3][0] - s[0][0], s[3][1] - s[0][1]) / step)),
    out: Point[] = [];
  for (let k = 1; k <= n; k++) out.push(pointAt(s, k / n));
  return out;
}
/** The parameters t at which a segment has covered the given fractions of its length (sampled, 400 steps). */
function tAtLength(s: Segment, fr: readonly number[]): number[] {
  const n = 400,
    acc = [0];
  let prev = pointAt(s, 0);
  for (let k = 1; k <= n; k++) {
    const q = pointAt(s, k / n);
    acc.push(nth(acc, k - 1) + Math.hypot(q[0] - prev[0], q[1] - prev[1]));
    prev = q;
  }
  return fr.map((f) => {
    const L = f * nth(acc, n);
    let k = 1;
    while (k < n && nth(acc, k) < L) k++;
    return (k - 1 + (L - nth(acc, k - 1)) / (nth(acc, k) - nth(acc, k - 1) || 1)) / n;
  });
}

/**
 * @param o.stops  the active stops (lesson-path.ts STOPS, each with its chapter id `cat`)
 * @param o.order  the main checkpoint ids in N order (lesson-path.ts ORDER)
 */
export function createWorldSpace(
  o: Readonly<{ stops?: readonly WorldStop[]; order?: readonly string[] }> = {},
): WorldSpace {
  const stops = o.stops ?? [],
    order = o.order ?? [];
  // Stretches: from the chapter's checkpoint (lower on the map) up to the next road point.
  const G = stops
    .filter((s) => (s.grow ?? 0) > 0 && order.includes(s.cat))
    .map((s) => {
      const r = nth(RIDX, order.indexOf(s.cat)),
        a = nth(ROUTE, r),
        b = nth(ROUTE, r + 1);
      return { y0: Math.min(a[1], b[1]), y1: Math.max(a[1], b[1]), h: s.grow ?? 0 };
    });
  /** How far a design y moves down: its share of every stretch. */
  const dy = (y: number): number => {
    let d = 0;
    for (const s of G) if (y > s.y0) d += y >= s.y1 ? s.h : (s.h * (y - s.y0)) / (s.y1 - s.y0);
    return d;
  };
  const wy = (y: number): number => {
    const d = dy(y);
    return d ? y + d : y;
  };
  const at = (p: Point): Point => {
    const d = dy(p[1]);
    return d ? [p[0], p[1] + d] : p;
  };
  const g = (y: number, svg: string): string => {
    const d = dy(y);
    return d && svg ? `<g transform="translate(0 ${String(d)})">${svg}</g>` : svg;
  };
  const WH = MH + G.reduce((s, x) => s + x.h, 0);
  /** A road curve in world units: moved whole, or, inside a stretch (its ends move by different amounts), stretched. */
  const place = (s: Segment): Segment => {
    const dA = dy(s[0][1]),
      dB = dy(s[3][1]);
    if (dA === dB) return dA ? mapSeg(s, ([x, y]) => [x, y + dA]) : s;
    const k = (dB - dA) / (s[3][1] - s[0][1]);
    return mapSeg(s, ([x, y]) => [x, y + dA + k * (y - s[0][1])]);
  };
  const path = (d: string): string =>
    G.length
      ? d.replace(/(-?[\d.]+)[ ,](-?[\d.]+)/g, (m, x: string, y: string) => {
          const e = dy(Number(y));
          return e ? `${x} ${String(rd(Number(y) + e))}` : m;
        })
      : d;
  const wpct = ([x, y]: Point): string =>
    `left:${String(rd((x / MW) * 100))}%;top:${String(rd((y / WH) * 100))}%`;
  const pct = (p: Point): string => wpct(at(p));

  const stopAt = new Map<number, WorldStop>();
  stops.forEach((s) => {
    const i = order.indexOf(s.cat);
    if (i >= 0) stopAt.set(nth(RIDX, i), s);
  });

  // The road in world units: the points (WROUTE) and one curve per pair of neighbours (SEGS[k]: WROUTE[k] → [k + 1]).
  const WROUTE: Point[] = [],
    idx: number[] = [],
    STEPS: PathStone[] = [],
    SEGS: Segment[] = [];
  ROUTE.forEach((p, i) => {
    idx[i] = WROUTE.length;
    WROUTE.push(at(p));
    if (i === ROUTE.length - 1) return;
    const s = classicSeg(ROUTE, i),
      stop = stopAt.get(i);
    if (!stop) {
      SEGS.push(place(s));
      return;
    }
    // Stones on the road as it is: split the curve at each stone, keep every part (same shape).
    let rest = place(s),
      t0 = 0;
    tAtLength(rest, stop.at).forEach((t, j) => {
      const [a, r] = split(rest, (t - t0) / (1 - t0));
      SEGS.push(a);
      WROUTE.push(a[3]);
      STEPS.push({
        id: `${stop.cat}.${String(j + 1)}`,
        cat: stop.cat,
        n: j + 1,
        at: a[3],
        r: WROUTE.length - 1,
      });
      rest = r;
      t0 = t;
    });
    SEGS.push(rest);
  });
  const WRIDX = RIDX.map((i) => nth(idx, i));
  const WN = N.map(at);
  const WREGIONS = REGIONS.map((r): Region => ({ ...r, y0: wy(r.y0), y1: wy(r.y1) }));

  function road(k = WROUTE.length - 1): string {
    const first = nth(WROUTE, 0);
    let d = `M${String(rd(first[0]))} ${String(rd(first[1]))}`;
    for (let i = 0; i < Math.min(k, SEGS.length); i++) {
      const [, c1, c2, p2] = nth(SEGS, i);
      d += ` C${[c1[0], c1[1], c2[0], c2[1], p2[0], p2[1]].map((v) => String(rd(v))).join(' ')}`;
    }
    return d;
  }
  function curve(a: number, b: number, step = 6): Point[] {
    const lo = Math.max(0, Math.min(a, b)),
      hi = Math.min(WROUTE.length - 1, Math.max(a, b)),
      out = [nth(WROUTE, lo)];
    for (let i = lo; i < hi; i++) out.push(...sample(nth(SEGS, i), step));
    if (hi > lo) out[out.length - 1] = nth(WROUTE, hi);
    return a <= b ? out : out.reverse();
  }

  return {
    MW,
    WH,
    plain: !STEPS.length,
    dy,
    wy,
    at,
    g,
    pct,
    wpct,
    path,
    N: WN,
    ROUTE: WROUTE,
    RIDX: WRIDX,
    STEPS,
    REGIONS: WREGIONS,
    road,
    curve,
  };
}

/** The classic map: the design map as it is, with no stones (`?path=classic`). */
export const CLASSIC_WORLD: WorldSpace = createWorldSpace();
/** The learning path's map: every rolled-out chapter's stones on its own road. */
export const PATH_WORLD: WorldSpace = createWorldSpace({
  stops: ROLLOUT.flatMap((cat) => {
    const stop = STOPS[cat];
    return stop
      ? [{ cat, at: stop.at, ...(stop.grow === undefined ? {} : { grow: stop.grow }) }]
      : [];
  }),
  order: ORDER,
});
