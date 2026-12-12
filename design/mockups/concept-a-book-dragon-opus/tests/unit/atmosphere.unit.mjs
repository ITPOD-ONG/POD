/**
 * The animated layers over the map (art/atmosphere.js). Their pixels are compared by the equivalence suite; these
 * tests pin the rules: seeded weather drawings never reshuffle between renders, storms are denser than rain, eaves drip
 * only on houses that are drawn, each weather shows its own effect, and lights switch on with an animation only once.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadModules, ALL_MODULES } from './load.mjs';

const NS = loadModules(ALL_MODULES);
const ATM = NS.require('art/atmosphere');
const { V_HOUSES, T_HOUSES } = NS.require('config/world-map');
const count = (s, re) => (s.match(re) || []).length;

function layers({ condition = 'sunny', season = 'summer', phase = 'day', amb = {}, reduced = false, ...over } = {}) {
  const R = { village: { st: 'now' }, fields: { st: 'done' }, river: { st: 'locked' }, town: { st: 'locked' }, camp: { st: 'locked' } };
  const W = { R, life: { ctx: { phase, condition, wet: false }, amb: { fireflies: false, butterflies: true, migrants: null, ...amb } },
    wx: { condition, season }, fresh: { planks: [] }, lanterns: [], lastPhase: null, ...over };
  const trees = () => Array.from({ length: 30 }, (_, i) => ({ x: 10 + i * 10, y: 700 + i * 20 }));
  const { mapLayers } = ATM.create({ W, reduced: () => reduced, festiveGlow: () => '<g class="festive-test"></g>', trees });
  return { W, mapLayers };
}

test('snowfall and rain are seeded: the same markup on every render', () => {
  assert.equal(ATM.snowFlakes(), ATM.snowFlakes());
  assert.equal(ATM.rainDrops(false), ATM.rainDrops(false));
  assert.equal(count(ATM.snowFlakes(), /<i class="sf-/g), 100 + 64 + 16);
  assert.equal(count(ATM.snowFlakes(), /<b class="sf-x"/g), 10);
});

test('storms are denser than rain', () => {
  const rain = ATM.rainDrops(false), storm = ATM.rainDrops(true);
  assert.equal(count(rain, /<i class="rd-/g), 100 + 56 + 14);
  assert.equal(count(storm, /<i class="rd-/g), 140 + 88 + 26);
  assert.equal(count(rain, /<b class="rs"/g), 32);
  assert.equal(count(storm, /<b class="rs"/g), 48);
  assert.match(storm, /class="w-wxfront is-storm"/);
});

test('eaves drip on the village houses and the bakery, and on the town houses once the town is open', () => {
  assert.equal(count(ATM.roofDrips(false), /class="w-drip"/g), 2 * (V_HOUSES.length + 2));
  assert.equal(count(ATM.roofDrips(true), /class="w-drip"/g), 2 * (V_HOUSES.length + 2 + T_HOUSES.length));
});

test('each weather shows its own effect', () => {
  const html = c => layers({ condition: c }).mapLayers();
  const effects = { snow: ['w-snowfront'], rain: ['w-rainmist', 'w-wxfront'], storm: ['w-rainmist', 'w-wxfront', 'w-stormglow', 'is-storm', 'w-windlines'],
    fog: ['w-fogbands'], wind: ['w-windlines'] };
  const all = ['w-snowfront', 'w-rainmist', 'w-wxfront', 'w-stormglow', 'w-windlines', 'w-fogbands'];
  for (const [c, want] of Object.entries(effects)) {
    const h = html(c);
    for (const cls of all) assert.equal(h.includes(cls), want.includes(cls), `${c}: ${cls}`);
  }
  const sunny = html('sunny');
  for (const cls of all) assert.ok(!sunny.includes(cls), `sunny: no ${cls}`);
  assert.match(sunny, /<svg class="w-lights"[^>]*>.*<g class="festive-test"><\/g>/s, 'the festive glow sits in the lights layer');
});

test('lights switch on with an animation once, when dusk or night begins (not with reduced motion)', () => {
  const { W, mapLayers } = layers({ phase: 'dusk', lastPhase: 'day' });
  assert.match(mapLayers(), /class="w-lights is-switching"/);
  assert.equal(W.lastPhase, 'dusk');
  assert.doesNotMatch(mapLayers(), /is-switching/, 'the next render does not animate again');
  assert.doesNotMatch(layers({ phase: 'dusk', lastPhase: 'day', reduced: true }).mapLayers(), /is-switching/);
});

test('fireflies only when the ambience allows them; new planks bloom', () => {
  assert.doesNotMatch(layers().mapLayers(), /class="l-ff"/);
  assert.match(layers({ amb: { fireflies: true } }).mapLayers(), /class="l-ff"/);
  const bloom = layers({ fresh: { planks: [2, 3] } }).mapLayers();
  assert.match(bloom, /<svg class="l-fx"/);
  assert.equal(count(bloom, /class="l-burst/g), 2);
});
