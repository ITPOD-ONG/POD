/*
 * The roleplay engine's kernel (the prototype's roleplay/rp-kernel.js, ported as it was): helpers, 2D matrices, the
 * scene clock, tweens and easing. One requestAnimationFrame loop drives every tween, timer and per-frame ticker of a
 * scene. The scene clock can run faster (tap to hurry), be paused (speed 0 while the exit question is open) or run
 * instantly (calm / reduced motion: every tween and sleep resolves at once, so a scene jumps to its end state).
 */

export const esc = (s: string | number | null | undefined): string =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c,
  );
export const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
/** Rounded to 1/k. */
export const rd = (n: number, k = 100): number => Math.round(n * k) / k;
/** The value a cancelled choreography throws (compared by identity). */
export const CANCEL = new Error('roleplay: cancelled');

/* ================================================================== 2D affine matrices [a b c d e f] */
export type Mat = readonly [number, number, number, number, number, number];
export type Pt = readonly [number, number];
export const M = {
  I: (): Mat => [1, 0, 0, 1, 0, 0],
  mul: (m: Mat, n: Mat): Mat => [
    m[0] * n[0] + m[2] * n[1],
    m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3],
    m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4],
    m[1] * n[4] + m[3] * n[5] + m[5],
  ],
  t: (x: number, y: number): Mat => [1, 0, 0, 1, x, y],
  r: (deg: number): Mat => {
    const a = (deg * Math.PI) / 180,
      c = Math.cos(a),
      s = Math.sin(a);
    return [c, s, -s, c, 0, 0];
  },
  s: (x: number, y = x): Mat => [x, 0, 0, y, 0, 0],
  inv: (m: Mat): Mat => {
    const det = m[0] * m[3] - m[1] * m[2] || 1e-9;
    return [
      m[3] / det,
      -m[1] / det,
      -m[2] / det,
      m[0] / det,
      (m[2] * m[5] - m[3] * m[4]) / det,
      (m[1] * m[4] - m[0] * m[5]) / det,
    ];
  },
  ap: (m: Mat, x: number, y: number): [number, number] => [
    m[0] * x + m[2] * y + m[4],
    m[1] * x + m[3] * y + m[5],
  ],
  str: (m: Mat): string => `matrix(${m.map((v) => Math.round(v * 1000) / 1000).join(' ')})`,
  /** x, y, rotation (deg) and uniform-ish scale of a matrix (enough for props). */
  dec: (m: Mat) => ({
    x: m[4],
    y: m[5],
    r: (Math.atan2(m[1], m[0]) * 180) / Math.PI,
    s: Math.hypot(m[0], m[1]),
    fx: Math.sign(m[0] * m[3] - m[1] * m[2]) || 1,
  }),
};

/* ================================================================== clock, tweens, easing */
export const EASE = {
  linear: (k: number) => k,
  io: (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
  out: (k: number) => 1 - Math.pow(1 - k, 3),
  in: (k: number) => k * k * k,
  back: (k: number) => {
    const c = 1.6;
    return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2);
  },
  soft: (k: number) => 1 - Math.pow(1 - k, 2),
  spring: (k: number) => 1 - Math.exp(-6.5 * k) * Math.cos(11 * k),
} as const;
export type EaseName = keyof typeof EASE;

type Ticker = (now: number, dt: number) => void;
/** The scene clock. test: a review-only time multiplier. */
export const clock = {
  now: 0,
  speed: 1,
  test: 1,
  instant: false,
  last: 0,
  raf: 0,
  running: false,
  tickers: new Set<Ticker>(),
};
/** An object whose numeric properties can be tweened. */
export type Tweenable = Record<string, number>;
type Tween = {
  obj: Tweenable;
  p: string;
  from: number;
  to: number;
  t0: number;
  d: number;
  ease: (k: number) => number;
  res: () => void;
};
export const tweens = new Map<string, Tween>(); // key: obj + prop -> tween
export const timers = new Set<{ at: number; res: () => void }>();
let objId = 0;
const ids = new WeakMap<object, number>();
const oid = (o: object): number => {
  let id = ids.get(o);
  if (id === undefined) {
    id = ++objId;
    ids.set(o, id);
  }
  return id;
};
function loop(ts: number): void {
  clock.raf = 0;
  if (!clock.running) return;
  const dt = Math.min(64, clock.last ? ts - clock.last : 16);
  clock.last = ts;
  clock.now += dt * clock.speed * clock.test;
  tweens.forEach((tw, k) => {
    const kk = clamp((clock.now - tw.t0) / tw.d, 0, 1),
      e = tw.ease(kk);
    tw.obj[tw.p] = tw.from + (tw.to - tw.from) * e;
    if (kk >= 1) {
      tweens.delete(k);
      tw.res();
    }
  });
  timers.forEach((tm) => {
    if (clock.now >= tm.at) {
      timers.delete(tm);
      tm.res();
    }
  });
  clock.tickers.forEach((fn) => {
    try {
      fn(clock.now, dt * clock.speed);
    } catch {
      /* a decorative ticker must never stop the scene */
    }
  });
  clock.raf = requestAnimationFrame(loop);
}
export function startClock(): void {
  if (clock.running) return;
  clock.running = true;
  clock.last = 0;
  clock.raf = requestAnimationFrame(loop);
}
export function stopClock(): void {
  clock.running = false;
  if (clock.raf) cancelAnimationFrame(clock.raf);
  clock.raf = 0;
  clock.last = 0;
}
/** Resolves and drops every pending tween and timer. */
export function killAll(): void {
  tweens.forEach((tw) => {
    tw.res();
  });
  tweens.clear();
  timers.forEach((tm) => {
    tm.res();
  });
  timers.clear();
}
/** Tween numeric props of obj. Last writer wins per (obj, prop). Instant mode applies the end values at once. */
export function tw(
  obj: Tweenable,
  to: Readonly<Record<string, number>>,
  d = 300,
  ease: EaseName | ((k: number) => number) = 'io',
): Promise<unknown> {
  const fn = typeof ease === 'function' ? ease : EASE[ease];
  const ps = Object.keys(to).map((p) => {
    const key = `${String(oid(obj))}:${p}`,
      old = tweens.get(key);
    if (old) {
      tweens.delete(key);
      old.res();
    }
    const target = to[p] ?? 0;
    if (clock.instant || d <= 0 || !clock.running) {
      obj[p] = target;
      return Promise.resolve();
    }
    return new Promise<void>((res) =>
      tweens.set(key, { obj, p, from: obj[p] ?? 0, to: target, t0: clock.now, d, ease: fn, res }),
    );
  });
  return Promise.all(ps);
}
/** A promise resolved by the scene clock. */
export function sleep(ms: number): Promise<void> {
  if (clock.instant || ms <= 0 || !clock.running) return Promise.resolve();
  return new Promise((res) => timers.add({ at: clock.now + ms, res }));
}
