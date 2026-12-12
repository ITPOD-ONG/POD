/**
 * The named landmarks and the top-down bridge (art/landmarks.js). The full map drawing is compared pixel by pixel by
 * the equivalence suite; these tests pin the states a content editor can break: open and closed landmarks, the stork
 * on its nest, and the bridge planks.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadModules, ALL_MODULES } from './load.mjs';

const NS = loadModules(ALL_MODULES);
const { PLANKS } = NS.require('config/world-map');
function landmarks(over = {}) {
  const W = { wx: { condition: 'sunny', season: 'summer', tempC: 18 }, life: { amb: { storkNest: false } }, fresh: { planks: [] }, ...over };
  const kit = NS.require('art/scene-kit').create({ W });
  return NS.require('art/landmarks').create({ W, kit });
}

test('every landmark draws SVG markup', () => {
  const land = landmarks();
  const calls = { bakery: [true], well: [], mill: [true], hives: [true], crow: [], boat: [true], sign: [], tower: [true], fountain: [true],
    stalls: [true, true, false, 'summer'], gate: [], haystack: [[30, 742]], nest: [0], poplar: [[22, 470], 0], lamp: [[224, 424]], bridgeMap: [{ built: 3 }] };
  for (const [name, args] of Object.entries(calls)) assert.match(land[name](...args), /^\s*</, name);
  assert.deepEqual(Object.keys(calls).sort(), Object.keys(land).sort(), 'the test covers every landmark');
});

test('open and closed landmarks look different (bakery, mill, tower, fountain)', () => {
  const land = landmarks();
  for (const name of ['bakery', 'mill', 'tower', 'fountain']) assert.notEqual(land[name](true), land[name](false), name);
});

test('the stork appears on its nest (as a tappable reaction) only once it has returned', () => {
  assert.doesNotMatch(landmarks().nest(1), /id="r-stork"/);
  assert.match(landmarks({ life: { amb: { storkNest: true } } }).nest(1), /<g class="w-react-t" id="r-stork">/);
  assert.doesNotMatch(landmarks({ life: { amb: { storkNest: true } } }).nest(0), /id="r-stork"/, 'not before the village opens');
});

test('the map bridge lays the built planks, marks new ones, and keeps the crane until it is finished', () => {
  const land = landmarks({ fresh: { planks: [3] } });
  const four = land.bridgeMap({ built: 4 });
  assert.equal((four.match(/class="w-plank/g) || []).length, 4);
  assert.equal((four.match(/class="w-plank is-new"/g) || []).length, 1);
  assert.match(four, /class="w-jib"/);
  assert.doesNotMatch(land.bridgeMap({ built: PLANKS }), /class="w-jib"/);
});
