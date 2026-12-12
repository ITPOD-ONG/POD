/**
 * The village's inhabitants (art/inhabitants.js): the cast that life.js schedules and book.js draws. These tests pin
 * the rules an editor of the cast can break: unique ids, known regions and stages, spots on the map, and held props and
 * poses that exist.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadModules, ALL_MODULES } from './load.mjs';

const NS = loadModules(ALL_MODULES);
const { MW, MH, REGIONS } = NS.require('config/world-map');
const kit = NS.require('art/scene-kit').create({ W: { wx: null } });
const { LIFE, FOLK_AT, HOLD, POSE } = NS.require('art/inhabitants').create({ kit });
const onMap = (p, margin = 0) => Array.isArray(p) && p.length === 2 && p[0] >= -margin && p[0] <= MW + margin && p[1] >= -margin && p[1] <= MH + margin;

// Spots must lie on the map. A door may sit just past the edge (the children's house at the bottom edge has its door
// at y 1406 on a 1400 px map), so doors get a small margin.
test('every inhabitant has a unique id, a known region, a stage from 1 to 3 and a spot on the map', () => {
  const ids = LIFE.map(l => l.id);
  assert.equal(new Set(ids).size, ids.length, 'ids are unique');
  const regions = REGIONS.map(r => r.id);
  for (const l of LIFE) {
    assert.ok(regions.includes(l.region), `${l.id}: region ${l.region}`);
    assert.ok([1, 2, 3].includes(l.min), `${l.id}: stage ${l.min}`);
    assert.ok(onMap(l.at), `${l.id}: spot`);
    if (l.shelter) assert.ok(onMap(l.shelter), `${l.id}: shelter`);
    if (l.door) assert.ok(onMap(l.door, 12), `${l.id}: door`);
    if (l.look) assert.ok(kit.TOPS.includes(l.look.top), `${l.id}: shirt colour from the kit`);
  }
});

test('held props and poses refer to props that exist', () => {
  for (const l of LIFE) for (const v of Object.values(l.holds || {})) assert.ok(HOLD[v], `${l.id} holds ${v}`);
  for (const [k, p] of Object.entries(POSE)) {
    if (p.hold) assert.ok(HOLD[p.hold], `pose ${k} holds ${p.hold}`);
    assert.equal(typeof p.act, 'string', `pose ${k} has an act class`);
  }
  assert.match(POSE.kite.prop, /class="f-kite"/, 'the kite is drawn outside the swinging arm');
});

test('the generic villagers stand on the map', () => {
  assert.ok(FOLK_AT.length > 0);
  for (const p of FOLK_AT) assert.ok(onMap(p), JSON.stringify(p));
});
