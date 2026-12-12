/**
 * The roleplay kernel (roleplay/rp-kernel.js): 2D matrices, easing, and the scene clock that drives every tween and
 * timer. These tests pin the rules choreography relies on: an instant (calm / reduced motion) clock lands every tween
 * at once, the last tween on a property wins, killAll() releases everything that waits, and a paused clock (speed 0)
 * holds time still.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadModules, plain, RP_LAYERS } from './load.mjs';

/** A fresh kernel with a hand-cranked animation frame: frame(ms) advances the page clock and runs the loop once. */
function kernel() {
  let pending = null, now = 0;
  const NS = loadModules(RP_LAYERS, { requestAnimationFrame: fn => { pending = fn; return 1; }, cancelAnimationFrame: () => { pending = null; } });
  const K = NS.require('roleplay/kernel');
  const frame = (ms = 16) => { now += ms; const fn = pending; pending = null; if (fn) fn(now); };
  return { K, frame, running: () => !!pending };
}
const close = (a, b, eps = 1e-6) => Math.abs(a - b) < eps;

test('every easing curve starts at 0 and ends at 1', () => {
  const { K } = kernel();
  for (const [name, fn] of Object.entries(K.EASE)) {
    assert.ok(close(fn(0), 0), name + '(0)');
    assert.ok(close(fn(1), 1, name === 'spring' ? 1e-2 : 1e-9), name + '(1)');
  }
  assert.equal(K.RP.EASE, K.EASE, 'scenarios reach the same table through PODRP.EASE');
});

test('matrices: a transform and its inverse cancel; dec() reads position, angle and scale back', () => {
  const { K } = kernel();
  const { M } = K;
  const m = M.mul(M.mul(M.t(30, -12), M.r(35)), M.s(1.5));
  const back = M.ap(M.inv(m), ...M.ap(m, 7, 9));
  assert.ok(close(back[0], 7) && close(back[1], 9));
  const d = M.dec(m);
  assert.ok(close(d.x, 30) && close(d.y, -12) && close(d.r, 35) && close(d.s, 1.5));
  assert.equal(d.fx, 1);
  assert.equal(M.dec(M.s(-1, 1)).fx, -1, 'a mirrored matrix');
  assert.equal(M.str(M.t(1 / 3, 2)), 'matrix(1 0 0 1 0.333 2)');
  assert.equal(K.RP.M, M);
});

test('the clock runs a tween to its end value and then resolves it', async () => {
  const { K, frame } = kernel();
  const obj = { x: 0 };
  K.startClock();
  let done = false;
  const p = K.tw(obj, { x: 10 }, 100, 'linear').then(() => { done = true; });
  frame(16);   // the first frame only starts the clock
  frame(50);
  assert.ok(obj.x > 0 && obj.x < 10, 'halfway: ' + obj.x);
  assert.equal(done, false);
  frame(60);
  await p;
  assert.equal(obj.x, 10);
  assert.equal(K.tweens.size, 0);
  K.stopClock();
});

test('instant clock (calm, reduced motion) or a stopped clock: tweens land at once and sleeps return at once', async () => {
  const { K } = kernel();
  const obj = { x: 0, y: 5 };
  await K.tw(obj, { x: 4, y: 9 }, 400);
  assert.deepEqual(plain(obj), { x: 4, y: 9 }, 'the clock is not running');
  K.startClock();
  K.clock.instant = true;
  await K.tw(obj, { x: 1 }, 400);
  assert.equal(obj.x, 1);
  await K.sleep(10000);
  assert.equal(K.timers.size, 0);
  K.stopClock();
});

test('the last tween on a property wins; the one it replaces resolves', async () => {
  const { K, frame } = kernel();
  const obj = { x: 0 };
  K.startClock();
  frame(16);
  let first = false;
  K.tw(obj, { x: 100 }, 1000).then(() => { first = true; });
  const second = K.tw(obj, { x: -5 }, 50, 'linear');
  await new Promise(r => setImmediate(r));
  assert.equal(first, true, 'replaced');
  assert.equal(K.tweens.size, 1);
  frame(60);
  await second;
  assert.equal(obj.x, -5);
  K.stopClock();
});

test('killAll() releases every waiting tween and sleep; speed 0 holds time still', async () => {
  const { K, frame } = kernel();
  K.startClock();
  frame(16);
  const obj = { x: 0 };
  const waits = [K.tw(obj, { x: 1 }, 500), K.sleep(500)];
  K.clock.speed = 0;
  frame(1000);
  assert.equal(K.timers.size, 1, 'paused: nothing has elapsed');
  assert.equal(K.clock.now, 16 * 1);
  K.killAll();
  await Promise.all(waits);
  assert.equal(K.tweens.size + K.timers.size, 0);
  K.stopClock();
});

test('a failing ticker never stops the scene clock', () => {
  const { K, frame, running } = kernel();
  let ok = 0;
  K.clock.tickers.add(() => { throw new Error('broken decoration'); });
  K.clock.tickers.add(() => { ok++; });
  K.startClock();
  frame(16); frame(16);
  assert.equal(ok, 2);
  assert.ok(running());
  K.stopClock();
  assert.ok(!running());
});

test('helpers: HTML escaping, clamping, rounding', () => {
  const { K } = kernel();
  assert.equal(K.esc(`<a href="x">Ș & ț's</a>`), '&lt;a href=&quot;x&quot;&gt;Ș &amp; ț&#39;s&lt;/a&gt;');
  assert.equal(K.esc(null), '');
  assert.equal(K.clamp(5, 0, 3), 3);
  assert.equal(K.rd(1.23456), 1.23);
  assert.equal(K.rd(1.25, 10), 1.3);
});
