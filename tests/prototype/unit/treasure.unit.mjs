/**
 * The treasure feature (features/treasure.js): the discovery rule and the chest art contract.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadModules, plain, ALL_MODULES } from './load.mjs';

const NS = loadModules(ALL_MODULES);
const T = NS.require('features/treasure');
const { SPOTS } = NS.require('config/treasures');
const { REGIONS } = NS.require('config/world-map');

/** Region states keyed by id, all set to `st` unless overridden. */
const regions = (st, over = {}) => Object.fromEntries(REGIONS.map(r => [r.id, { st: over[r.id] || (r.future ? 'future' : st) }]));
const ids = list => plain(list.map(s => s.id));

/* ------------------------------------------------------------------ discovery rule */
test('with every region open and nothing found, each region offers only its first chest', () => {
  assert.deepEqual(ids(T.visibleSpots(regions('now'), new Set())), ['bakery', 'hives', 'boat', 'fountain']);
});

test('a found chest stays as a keepsake and the next one in that region appears', () => {
  assert.deepEqual(ids(T.visibleSpots(regions('now'), new Set(['bakery']))), ['bakery', 'well', 'hives', 'boat', 'fountain']);
});

test('locked regions show no chests, found or not', () => {
  const r = regions('locked', { village: 'now' });
  assert.deepEqual(ids(T.visibleSpots(r, new Set())), ['bakery']);
  assert.deepEqual(ids(T.visibleSpots(r, new Set(['hives']))), ['bakery']);
});

test('done regions behave like open ones; with everything found all eight chests are keepsakes', () => {
  const all = new Set(SPOTS.map(s => s.id));
  assert.deepEqual(ids(T.visibleSpots(regions('done'), all)), plain(SPOTS.map(s => s.id)));
});

test('the rule is pure: same inputs, same answer, inputs untouched', () => {
  const found = new Set(['boat']);
  const a = ids(T.visibleSpots(regions('now'), found)), b = ids(T.visibleSpots(regions('now'), found));
  assert.deepEqual(a, b);
  assert.deepEqual([...found], ['boat']);
});

/* ------------------------------------------------------------------ chest art contract */
test('every treasure kind has an interface icon', () => {
  SPOTS.forEach(s => assert.ok(T.IC_KIND[s.kind], `no icon for kind ${s.kind}`));
});

test('closed, opening and keepsake chests are distinct drawings with their own ids', () => {
  const closed = T.chestArt(null, false, false), opening = T.chestArt('words', true, false), token = T.chestArt('words', false, false);
  assert.match(closed, /^<svg class="w-chest" viewBox="0 0 48 44"/);
  assert.match(opening, /^<svg class="w-chest is-open" viewBox="0 0 48 44"/);
  assert.match(token, /^<svg class="w-chest is-token" viewBox="-11 -11 22 22"/);
  assert.match(closed, /id="chdcgl"/);
  assert.match(opening, /id="chdogl"/);
  assert.match(token, /id="chdtgl"/);
});

test('the river chest is drawn half-submerged with its own ids', () => {
  const wet = T.chestArt(null, false, true);
  assert.match(wet, /^<svg class="w-chest is-wet" viewBox="0 0 48 44"/);
  assert.match(wet, /id="chwcdry"/);
  assert.match(wet, /id="chwcwet"/);
  assert.match(wet, /class="w-chest-under"/);
  assert.doesNotMatch(T.chestArt(null, false, false), /w-chest-under/);
});

test('chest art is deterministic and touches no global state', () => {
  assert.equal(T.chestArt('culture', true, true), T.chestArt('culture', true, true));
});
