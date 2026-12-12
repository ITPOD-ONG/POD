/*
 * POD Design Lab · Opus prototype · roleplay engine (Phase 5 "Beszélgetés Podival" / "Conversații cu Podi") · kernel: helpers, 2D matrices, the scene clock, tweens and easing.
 * One requestAnimationFrame loop drives every tween, timer and per-frame ticker of a scene. The scene clock can run
 * faster (tap to hurry), be paused (speed 0 while the exit question is open) or run instantly (calm / reduced motion:
 * every tween and sleep resolves at once, so a scene jumps to its end state).
 *
 *   RP                     the roleplay object every layer adds to; rp-engine.js publishes it as window.PODRP
 *                          once the whole engine has loaded (book.js and the dock check for it)
 *   esc, clamp, rd         HTML escaping, clamping, rounding (rd(n, k): to 1/k)
 *   CANCEL                 the value a cancelled choreography throws
 *   M                      2D affine matrices [a b c d e f] (also RP.M)
 *   EASE                   easing curves by name (also RP.EASE)
 *   clock                  { now, speed, test, instant, running, tickers, … }; tweens, timers: what the loop runs
 *   startClock, stopClock, killAll   start / stop the loop; resolve and drop every pending tween and timer
 *   tw(obj, to, d, ease)   tween numeric properties (last writer wins per object + property)
 *   sleep(ms)              a promise resolved by the scene clock
 * Moved verbatim from roleplay/rp-engine.js in Phase 7 (Batch E). New are only this wrapper and its comments.
 *
 * Module: PODBOOK.define('roleplay/kernel', { RP, esc, clamp, rd, CANCEL, M, EASE, clock, tweens, timers, startClock, stopClock, killAll, tw, sleep })
 */
(function () {
  'use strict';

  const RP = window.PODRP || {};   // published as window.PODRP by rp-engine.js
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rd = (n, k = 100) => Math.round(n * k) / k;
  const CANCEL = { cancelled: true };

  /* ================================================================== 2D affine matrices [a b c d e f] */
  const M = {
    I: () => [1, 0, 0, 1, 0, 0],
    mul: (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]],
    t: (x, y) => [1, 0, 0, 1, x, y],
    r: deg => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [c, s, -s, c, 0, 0]; },
    s: (x, y = x) => [x, 0, 0, y, 0, 0],
    inv: m => { const det = m[0] * m[3] - m[1] * m[2] || 1e-9; return [m[3] / det, -m[1] / det, -m[2] / det, m[0] / det, (m[2] * m[5] - m[3] * m[4]) / det, (m[1] * m[4] - m[0] * m[5]) / det]; },
    ap: (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]],
    str: m => `matrix(${m.map(v => Math.round(v * 1000) / 1000).join(' ')})`,
    /** x, y, rotation (deg) and uniform-ish scale of a matrix (enough for props). */
    dec: m => ({ x: m[4], y: m[5], r: Math.atan2(m[1], m[0]) * 180 / Math.PI, s: Math.hypot(m[0], m[1]), fx: Math.sign(m[0] * m[3] - m[1] * m[2]) || 1 })
  };
  RP.M = M;

  /* ================================================================== clock, tweens, easing */
  const EASE = {
    linear: k => k,
    io: k => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
    out: k => 1 - Math.pow(1 - k, 3),
    in: k => k * k * k,
    back: k => { const c = 1.6; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); },
    soft: k => 1 - Math.pow(1 - k, 2),
    spring: k => 1 - Math.exp(-6.5 * k) * Math.cos(11 * k)
  };
  RP.EASE = EASE;
  const clock = { now: 0, speed: 1, test: 1, instant: false, last: 0, raf: 0, running: false, tickers: new Set() };   // test: review-only time multiplier (debug.speed)
  const tweens = new Map();   // key: obj + prop -> tween
  const timers = new Set();
  let objId = 0;
  const oid = o => o.__rpid || (Object.defineProperty(o, '__rpid', { value: ++objId }), o.__rpid);
  function loop(ts) {
    clock.raf = 0;
    if (!clock.running) return;
    const dt = Math.min(64, clock.last ? ts - clock.last : 16);
    clock.last = ts; clock.now += dt * clock.speed * clock.test;
    tweens.forEach((tw, k) => {
      const kk = clamp((clock.now - tw.t0) / tw.d, 0, 1), e = tw.ease(kk);
      tw.obj[tw.p] = tw.from + (tw.to - tw.from) * e;
      if (kk >= 1) { tweens.delete(k); tw.res(); }
    });
    timers.forEach(tm => { if (clock.now >= tm.at) { timers.delete(tm); tm.res(); } });
    clock.tickers.forEach(fn => { try { fn(clock.now, dt * clock.speed); } catch (e) { /* a decorative ticker must never stop the scene */ } });
    clock.raf = requestAnimationFrame(loop);
  }
  function startClock() { if (clock.running) return; clock.running = true; clock.last = 0; clock.raf = requestAnimationFrame(loop); }
  function stopClock() { clock.running = false; if (clock.raf) cancelAnimationFrame(clock.raf); clock.raf = 0; clock.last = 0; }
  function killAll() { tweens.forEach(tw => tw.res()); tweens.clear(); timers.forEach(tm => tm.res()); timers.clear(); }
  /** Tween numeric props of obj. Last writer wins per (obj, prop). Instant mode applies the end values at once. */
  function tw(obj, to, d = 300, ease = 'io') {
    const fn = typeof ease === 'function' ? ease : EASE[ease] || EASE.io;
    const ps = Object.keys(to).map(p => {
      const key = oid(obj) + ':' + p, old = tweens.get(key);
      if (old) { tweens.delete(key); old.res(); }
      if (clock.instant || d <= 0 || !clock.running) { obj[p] = to[p]; return Promise.resolve(); }
      return new Promise(res => tweens.set(key, { obj, p, from: obj[p], to: to[p], t0: clock.now, d, ease: fn, res }));
    });
    return Promise.all(ps);
  }
  function sleep(ms) { if (clock.instant || ms <= 0 || !clock.running) return Promise.resolve(); return new Promise(res => timers.add({ at: clock.now + ms, res })); }

  PODBOOK.define('roleplay/kernel', { RP, esc, clamp, rd, CANCEL, M, EASE, clock, tweens, timers, startClock, stopClock, killAll, tw, sleep });
})();
