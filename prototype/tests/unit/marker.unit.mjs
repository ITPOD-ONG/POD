/**
 * The learner's marker on the map (features/marker.js): the avatar with Podi in its current form, Podi's companion
 * cue, and the walk along the road between lessons. These tests pin who carries whom at each growth stage, the cue
 * icons, the route a walk takes (wooden steps on the bridge) and that a newer walk cancels an older one.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadModules, ALL_MODULES, plain } from './load.mjs';

const timers = [], frames = [];
const AVATAR = { render: (a, o) => `<i class="av" data-size="${o.size}" data-anim="${o.anim}" data-weather="${o.weather}"></i>` };
const DRAGON = {
  render: o => `<i class="dragon" data-stage="${o.stage}" data-size="${o.size}" data-anim="${o.anim}"></i>`,
  ride: rider => `<i class="ride">${rider}</i>`
};
const NS = loadModules(ALL_MODULES, {
  AVATAR, DRAGON, setTimeout: (fn, ms) => timers.push({ fn, ms }), requestAnimationFrame: fn => frames.push(fn), performance: { now: () => 0 }
});
const MK = NS.require('features/marker');
const { MOVE } = NS.require('config/evolution');
const { N } = NS.require('config/world-map');
const count = (s, re) => (s.match(re) || []).length;

function setup({ stage = 0, podi = 'idle', tier = null } = {}) {
  timers.length = 0; frames.length = 0;
  const sounds = [], arrivals = [];
  const P = { S: { tier }, podi: o => `<i class="podi" data-size="${o.size}" data-medal="${o.medal}" data-mood="${o.mood}"></i>` };
  const W = { avatar: {}, style: 'book', dstage: stage, life: { podi }, walkTok: 0 };
  const api = MK.create({ core: () => P, W, gearCond: () => 'rain', sfx: (id, o) => sounds.push([id, plain(o)]), arrive: () => arrivals.push(1) });
  return { W, api, sounds, arrivals };
}
function markerEl() {
  const cls = new Set();
  return {
    cls, isConnected: true, style: { left: '', top: '' },
    classList: { add: (...c) => c.forEach(x => cls.add(x)), remove: (...c) => c.forEach(x => cls.delete(x)), toggle: (c, on) => (on ? cls.add(c) : cls.delete(c)) }
  };
}
const at = ([x, y]) => [`${Math.round(x / 400 * 1000) / 10}%`, `${Math.round(y / 1400 * 1000) / 10}%`];

test("Podi's cue: a small icon for the companion states that have one, nothing otherwise", () => {
  for (const k of ['yawn', 'snowplay', 'sunny', 'leaf', 'bloom']) assert.match(MK.podiCue(k), new RegExp(`^<i class="w-pcue is-${k}" aria-hidden="true"><svg`));
  assert.equal(MK.podiCue('idle'), '');
  assert.equal(MK.podiCue(undefined), '');
  assert.equal(MK.podiMood('sunny'), 'happy');
  assert.equal(MK.podiMood('yawn'), undefined);
});

test('egg stages are carried, from the hatchling on Podi walks beside, the winged form is ridden', () => {
  for (let s = 0; s <= 5; s++) {
    const html = setup({ stage: s }).api.marker();
    assert.match(html, new RegExp(`<span class="w-duo ds-${s} mv-${MOVE[s]}">`), 'stage ' + s);
    assert.equal(count(html, /class="w-carry"/g), s <= 2 ? 1 : 0, 'carried at stage ' + s);
    assert.equal(count(html, /class="w-podi /g), s >= 3 ? 1 : 0, 'beside at stage ' + s);
    assert.equal(count(html, /class="ride"/g), s === 5 ? 1 : 0, 'ridden at stage ' + s);
  }
  assert.match(setup({ stage: 0 }).api.marker(), /<span class="w-carry"><i class="dragon" data-stage="0" data-size="13" data-anim="carry">/);
  assert.match(setup({ stage: 2 }).api.marker(), /<span class="w-carry"><i class="dragon" data-stage="2" data-size="21"/);
  assert.deepEqual([3, 4, 5].map(s => setup({ stage: s }).api.marker().match(/<i class="podi" data-size="(\d+)"/)[1]), ['34', '48', '58']);
});

test('the marker dresses the avatar for the weather and shows Podi with its medal, mood and cue', () => {
  const html = setup({ stage: 4, podi: 'sunny', tier: 'gold' }).api.marker();
  assert.match(html, /^<span class="marker-shadow w-mshadow"><\/span>/);
  assert.match(html, /<span class="w-av"><i class="av" data-size="34" data-anim="undefined" data-weather="rain">/);
  assert.match(html, /<span class="w-podi pc-sunny"><i class="podi" data-size="48" data-medal="gold" data-mood="happy"><\/i><i class="w-pcue is-sunny"/);
  assert.match(setup({ stage: 5 }).api.marker(), /<i class="ride"><i class="av" data-size="26" data-anim="still"/);
});

test('reduced motion: the marker is placed on the lesson at once', () => {
  const s = setup();
  const el = markerEl();
  s.W.walkEndsAt = 99;
  s.api.walk(el, 1, 4, true);
  assert.deepEqual([el.style.left, el.style.top], at(N[4]));
  assert.equal(s.W.walkEndsAt, 0);
  assert.equal(frames.length, 0);
  assert.deepEqual(s.sounds, []);
  s.api.walk(el, 4, 1, true);
  assert.deepEqual([el.style.left, el.style.top], at(N[1]), 'backwards along the road as well');
});

test('a walk follows the road across the bridge, with wooden steps on the planks, and arrives once', () => {
  const s = setup({ stage: 3 });
  const el = markerEl();
  s.api.walk(el, 6, 7, false);
  assert.ok(['is-walking', 'is-moving', 'is-setting-off'].every(c => el.cls.has(c)));
  let onBridge = false;
  for (let now = 0; frames.length && now < 10000; now += 50) { frames.shift()(now); onBridge = onBridge || el.cls.has('on-bridge'); }
  assert.ok(onBridge, 'the marker is on the bridge part of the way');
  const steps = s.sounds.filter(([id]) => id === 'sfx.step');
  assert.ok(steps.length >= 4, 'footsteps along the way');
  assert.ok(steps.some(([, o]) => o.wood) && steps.some(([, o]) => !o.wood), 'grass and wood');
  assert.deepEqual([el.style.left, el.style.top], at(N[7]));
  assert.equal(s.arrivals.length, 1);
  assert.ok(el.cls.has('is-arrived') && !el.cls.has('is-walking') && !el.cls.has('on-bridge'));
  assert.ok(s.W.walkEndsAt >= 1000 && s.W.walkEndsAt <= 3400, 'between one and 3.4 seconds');
});

test('a newer walk cancels the one in progress', () => {
  const s = setup();
  const el = markerEl();
  s.api.walk(el, 0, 2, false);
  s.W.walkTok++;
  frames.shift()(5000);
  assert.equal(frames.length, 0);
  assert.equal(s.arrivals.length, 0);
  assert.deepEqual([el.style.left, el.style.top], ['', '']);
});
