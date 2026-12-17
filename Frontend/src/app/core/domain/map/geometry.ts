/*
 * Seeded drawing geometry of the prototype's shared core (shared/core.js): a small deterministic random generator, a
 * smoothed road path, the distance to a polyline and the seeded scatter of decoration points. Same seed, same output.
 */
export type Point = readonly [number, number];
export type ScatterPoint = Readonly<{ x: number; y: number; s: number }>;

const rd = (n: number): number => Math.round(n * 10) / 10;

/** The item at an index the drawing code knows is in range (fixed tables, modulo indexes). Throws if it is not. */
export function nth<T>(list: readonly T[], i: number): T {
  const item = list[i];
  if (item === undefined)
    throw new RangeError(`No item ${String(i)} in a list of ${String(list.length)}`);
  return item;
}

/** Linear congruential generator in [0, 1). */
export function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}

/** Catmull-Rom spline through the points, as a cubic Bézier SVG path. */
export function smooth(p: readonly Point[]): string {
  const first = p[0];
  if (p.length < 2 || !first) return '';
  let d = `M${String(first[0])} ${String(first[1])}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p1 = nth(p, i),
      p0 = p[i - 1] ?? p1,
      p2 = nth(p, i + 1),
      p3 = p[i + 2] ?? p2;
    d += ` C${String(rd(p1[0] + (p2[0] - p0[0]) / 6))} ${String(rd(p1[1] + (p2[1] - p0[1]) / 6))} ${String(rd(p2[0] - (p3[0] - p1[0]) / 6))} ${String(rd(p2[1] - (p3[1] - p1[1]) / 6))} ${String(p2[0])} ${String(p2[1])}`;
  }
  return d;
}

function distSeg(px: number, py: number, a: Point, b: Point): number {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    l2 = dx * dx + dy * dy || 1;
  const k = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / l2));
  return Math.hypot(px - (a[0] + k * dx), py - (a[1] + k * dy));
}

/** The shortest distance from a point to a polyline. */
export function distPoly(px: number, py: number, pts: readonly Point[]): number {
  let m = Infinity;
  for (let i = 0; i < pts.length - 1; i++)
    m = Math.min(m, distSeg(px, py, nth(pts, i), nth(pts, i + 1)));
  return m;
}

/** Deterministic scatter of decoration points with an acceptance test. */
export function scatter(
  seed: number,
  n: number,
  w: number,
  h: number,
  ok: (x: number, y: number, s: number) => boolean,
  minGap = 18,
): ScatterPoint[] {
  const r = rng(seed),
    out: ScatterPoint[] = [];
  for (let k = 0; k < n * 40 && out.length < n; k++) {
    const x = r() * w,
      y = r() * h,
      s = r();
    if (!ok(x, y, s)) continue;
    if (out.some((o) => Math.hypot(o.x - x, o.y - y) < minGap)) continue;
    out.push({ x: rd(x), y: rd(y), s });
  }
  return out;
}
