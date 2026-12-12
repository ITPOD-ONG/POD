/**
 * Invariants of the prototype's configuration and content modules. They describe rules that content editors must
 * keep when they change coordinates, treasures, growth thresholds, storage keys or copy. A failure here means the
 * edit would break the map, the progression or saved settings, not that a value differs from the baseline.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadModules, source, plain, ALL_MODULES } from './load.mjs';

const NS = loadModules(ALL_MODULES);
const MAP = NS.require('config/world-map');
const { SPOTS } = NS.require('config/treasures');
const { K, RP } = NS.require('config/art-palette');
const EVO = NS.require('config/evolution');
const STORE = NS.require('config/storage');
const STR = NS.require('i18n/strings');

const inMap = ([x, y]) => x >= 0 && x <= MAP.MW && y >= 0 && y <= MAP.MH;
const regionOf = y => MAP.REGIONS.find(r => y >= r.y0 && y < r.y1);

/* ------------------------------------------------------------------ world map */
test('map size is 400 × 1400 map units', () => {
  assert.equal(MAP.MW, 400);
  assert.equal(MAP.MH, 1400);
});

test('there is one checkpoint per shared lesson (9: l1–l6, p1, l7, l8)', () => {
  assert.equal(MAP.N.length, 9);
  MAP.N.forEach((p, i) => assert.ok(inMap(p), `checkpoint ${i} is outside the map`));
});

test('every checkpoint sits on the road at the index RIDX names', () => {
  assert.equal(MAP.RIDX.length, MAP.N.length);
  MAP.N.forEach((p, i) => assert.equal(MAP.ROUTE[MAP.RIDX[i]], p, `ROUTE[RIDX[${i}]] is not N[${i}]`));
  for (let i = 1; i < MAP.RIDX.length; i++) assert.ok(MAP.RIDX[i] > MAP.RIDX[i - 1], 'RIDX must increase along the road');
  MAP.ROUTE.forEach((p, i) => assert.ok(inMap(p), `route point ${i} is outside the map`));
});

test('regions tile the map from top to bottom without gaps or overlaps', () => {
  const bands = [...MAP.REGIONS].sort((a, b) => a.y0 - b.y0);
  assert.equal(bands[0].y0, 0);
  assert.equal(bands[bands.length - 1].y1, MAP.MH);
  for (let i = 1; i < bands.length; i++) assert.equal(bands[i].y0, bands[i - 1].y1, `gap or overlap above ${bands[i].id}`);
  assert.deepEqual(plain(MAP.REGIONS.map(r => r.id)), ['village', 'fields', 'river', 'town', 'camp']);
});

test('each checkpoint belongs to exactly one region, and lies inside that region', () => {
  const owners = MAP.N.map((_, i) => MAP.REGIONS.filter(r => r.nodes.includes(i)));
  owners.forEach((list, i) => assert.equal(list.length, 1, `checkpoint ${i} belongs to ${list.length} regions`));
  owners.forEach(([r], i) => assert.equal(regionOf(MAP.N[i][1]), r, `checkpoint ${i} is drawn outside region ${r.id}`));
  assert.ok(MAP.REGIONS.find(r => r.id === 'camp').future, 'camp is the future region');
  assert.deepEqual(plain(MAP.REGIONS.find(r => r.id === 'river').nodes), [6], 'the level test (p1) is the river checkpoint');
});

test('the bridge has 12 planks (11 earned, the 12th laid by the level test)', () => {
  assert.equal(MAP.PLANKS, 12);
});

test('landmarks are inside the map', () => {
  const singles = ['WELL', 'BAKERY', 'MILL', 'HIVES', 'CROW', 'BOAT', 'SIGN', 'TOWER', 'FOUNTAIN', 'STALLS', 'GATE', 'NEST'];
  singles.forEach(k => assert.ok(inMap(MAP[k]), `${k} is outside the map`));
  [...MAP.V_HOUSES, ...MAP.T_HOUSES, ...MAP.LAMPS, ...MAP.HAY, ...MAP.POPLARS].forEach((p, i) => assert.ok(inMap(p), `landmark ${i} is outside the map`));
  MAP.FIELDS.forEach(f => { assert.equal(f.length, 6); assert.match(f[5], /^#[0-9A-F]{6}$/i); });
});

/* ------------------------------------------------------------------ treasures */
test('treasure ids are unique and use a known kind', () => {
  const ids = SPOTS.map(s => s.id);
  assert.equal(new Set(ids).size, ids.length);
  SPOTS.forEach(s => assert.ok(['words', 'culture', 'dialog', 'cosmetic'].includes(s.kind), `${s.id}: unknown kind ${s.kind}`));
});

test('every treasure belongs to a landmark of the world map (same array object)', () => {
  const landmarks = ['WELL', 'BAKERY', 'MILL', 'HIVES', 'CROW', 'BOAT', 'SIGN', 'TOWER', 'FOUNTAIN', 'STALLS'].map(k => MAP[k]);
  SPOTS.forEach(s => assert.ok(landmarks.includes(s.at), `${s.id}: "at" is not a world-map landmark`));
});

test('every chest is on the map, in an open-able region, and carries its content in both languages', () => {
  SPOTS.forEach(s => {
    assert.ok(inMap(s.btn), `${s.id}: chest outside the map`);
    const r = regionOf(s.btn[1]);
    assert.ok(r && !r.future, `${s.id}: chest is in no playable region`);
    assert.ok(s.title.hu && s.title.ro, `${s.id}: title needs hu and ro`);
    if (s.kind === 'culture' || s.kind === 'cosmetic') assert.ok(s.body.hu && s.body.ro, `${s.id}: body needs hu and ro`);
    if (s.kind === 'words') s.words.forEach(w => assert.equal(w.length, 2, `${s.id}: words are [ro, hu] pairs`));
    if (s.kind === 'dialog') s.lines.forEach(l => assert.equal(l.length, 2, `${s.id}: lines are [ro, hu] pairs`));
    if (s.kind === 'cosmetic') assert.equal(s.item.length, 2, `${s.id}: item is [slot, id]`);
  });
});

test('exactly one chest is submerged, and it is in the river', () => {
  const wet = SPOTS.filter(s => s.wet);
  assert.deepEqual(plain(wet.map(s => s.id)), ['boat']);
  assert.equal(regionOf(wet[0].btn[1]).id, 'river');
});

/* ------------------------------------------------------------------ growth */
test('growth stage table covers 0–9 lessons and never shrinks', () => {
  assert.equal(EVO.DSTAGE_AT.length, 10);
  assert.equal(EVO.DSTAGE_AT[0], 0);
  for (let n = 1; n < EVO.DSTAGE_AT.length; n++) assert.ok(EVO.DSTAGE_AT[n] >= EVO.DSTAGE_AT[n - 1], `stage drops at ${n} lessons`);
});

test('FIRST_AT agrees with DSTAGE_AT, and there is one marker pose per stage', () => {
  const stages = Math.max(...EVO.DSTAGE_AT) + 1;
  assert.equal(EVO.FIRST_AT.length, stages);
  assert.equal(EVO.MOVE.length, stages);
  EVO.FIRST_AT.forEach((n, s) => assert.equal(EVO.DSTAGE_AT.indexOf(s), n, `stage ${s} first appears at ${EVO.DSTAGE_AT.indexOf(s)} lessons, FIRST_AT says ${n}`));
});

/* ------------------------------------------------------------------ storage keys (persistence contract) */
test('storage keys keep their published values (renaming one resets that setting for every learner)', () => {
  assert.deepEqual({ ...STORE }, {
    DETAIL_KEY: 'pod.design-lab.book-dragon.detail',
    MOTION_KEY: 'pod.book-dragon.motion',
    AUDIO_SETTINGS_KEY: 'pod.audio-settings.v1',
    AUDIO_OPTIN_KEY: 'pod.design-lab.audio-optin.v1',
    ROLEPLAY_KEY: 'pod.design-lab.book-dragon.roleplay.v1'
  });
});

test('keys owned by the audio and roleplay engines match the registry', () => {
  const literal = (file, name) => {
    const m = source(file).match(new RegExp(`const ${name} = '([^']+)'`));
    assert.ok(m, `${name} not found in ${file}`);
    return m[1];
  };
  assert.equal(literal('engines/audio.js', 'SETTINGS_KEY'), STORE.AUDIO_SETTINGS_KEY);
  assert.equal(literal('engines/audio.js', 'OPTIN_KEY'), STORE.AUDIO_OPTIN_KEY);
  assert.equal(literal('roleplay/rp-store.js', 'STORE_KEY'), STORE.ROLEPLAY_KEY);
});

/* ------------------------------------------------------------------ palette */
test('the four official POD colours are in the art palette', () => {
  assert.equal(K.teal, '#127370');
  assert.equal(K.yel, '#FFC83D');
  assert.equal(K.ink, '#1E2A3B');
  assert.equal(K.cream, '#FBF8F3');
});

test('every region has a ground palette with at least one roof pair', () => {
  assert.deepEqual(Object.keys(RP), plain(MAP.REGIONS.map(r => r.id)));
  Object.entries(RP).forEach(([id, p]) => {
    assert.match(p.g, /^#[0-9A-F]{6}$/i, `${id}.g`);
    assert.match(p.gs, /^#[0-9A-F]{6}$/i, `${id}.gs`);
    assert.ok(p.roofs.length >= 1 && p.roofs.every(r => r.length === 2), `${id}.roofs`);
  });
});

/* ------------------------------------------------------------------ copy */
test('Hungarian and Romanian copy have the same keys', () => {
  const hu = Object.keys(STR.hu), ro = Object.keys(STR.ro);
  assert.deepEqual(hu.filter(k => !(k in STR.ro)), [], 'keys missing in ro');
  assert.deepEqual(ro.filter(k => !(k in STR.hu)), [], 'keys missing in hu');
});

test('each string uses the same {n} placeholders in both languages', () => {
  const ph = s => (s.match(/\{\d\}/g) || []).sort().join('');
  Object.keys(STR.hu).forEach(k => {
    assert.equal(typeof STR.hu[k], 'string', `hu.${k}`);
    assert.equal(typeof STR.ro[k], 'string', `ro.${k}`);
    assert.equal(ph(STR.hu[k]), ph(STR.ro[k]), `placeholders differ in ${k}`);
  });
});

test('copy uses the correct Romanian comma-below letters, not the cedilla look-alikes', () => {
  const cedilla = /[ŞşŢţ]/;   // Ş ş Ţ ţ
  const bad = Object.entries(STR.ro).filter(([, v]) => cedilla.test(v)).map(([k]) => k);
  assert.deepEqual(bad, [], 'use ș ț (U+0219, U+021B), not ş ţ');
});
