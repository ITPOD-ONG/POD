/**
 * Roleplay progress in the browser (roleplay/rp-store.js). The key and the value format must stay the same, or a
 * learner's finished conversations disappear. These tests pin the key, the defaults, the round trip, and that
 * anything foreign or broken in storage falls back to safe defaults instead of reaching the interface.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadModules, plain, ALL_MODULES, RP_LAYERS, RP_ALL, RP_GLOBALS } from './load.mjs';

const KEY = 'pod.design-lab.book-dragon.roleplay.v1';
const DEFAULTS = { v: 1, done: {}, brand: null, tr: false };

function store(raw, { failing = false } = {}) {
  const data = new Map(raw === undefined ? [] : [[KEY, raw]]);
  const localStorage = failing
    ? { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); }, removeItem: () => { throw new Error('denied'); } }
    : { getItem: k => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, String(v)), removeItem: k => data.delete(k) };
  const NS = loadModules(RP_ALL, { ...RP_GLOBALS(), localStorage });   // rp-engine.js publishes PODRP.store
  return { ...NS.require('roleplay/store'), RP: NS.require('roleplay/kernel').RP, data };
}

test('the key is the one in the storage registry and has not changed', () => {
  const { STORE_KEY, RP } = store();
  assert.equal(STORE_KEY, KEY);
  assert.equal(loadModules(ALL_MODULES).require('config/storage').ROLEPLAY_KEY, KEY);
  assert.equal(RP.store.key, KEY);
});

test('PODRP.store is published by rp-engine.js, right after PODRP.director, as before the split', () => {
  assert.equal(loadModules(RP_LAYERS).require('roleplay/kernel').RP.store, undefined, 'the layers alone do not publish it');
  const keys = Object.keys(store().RP);
  assert.equal(keys.indexOf('store'), keys.indexOf('director') + 1);
});

test('nothing saved yet: the defaults', () => {
  assert.deepEqual(plain(store().load()), DEFAULTS);
});

test('a saved state comes back as it was', () => {
  const s = store();
  const state = { v: 1, done: { 'mama-manu': { n: 2, at: '2026-12-12' } }, brand: 'neutral', tr: true };
  s.save(state);
  assert.deepEqual(JSON.parse(s.data.get(KEY)), state);
  assert.deepEqual(plain(s.load()), state);
});

test('foreign or broken entries are dropped one by one', () => {
  const raw = JSON.stringify({
    v: 1, brand: 'sponsor', tr: 'yes',
    done: { 'mama-manu': { n: 3, at: '12/12/2026' }, 'Bad Id': { n: 1 }, ['x'.repeat(41)]: { n: 1 }, zero: { n: 0 }, float: { n: 1.5 }, huge: { n: 1e5 }, none: null }
  });
  assert.deepEqual(plain(store(raw).load()), { v: 1, done: { 'mama-manu': { n: 3, at: '' } }, brand: null, tr: false });
});

test('another version, a wrong shape or broken JSON: the defaults', () => {
  for (const raw of [JSON.stringify({ v: 2, done: { a: { n: 1, at: '' } } }), '"text"', '[1,2]', '{broken', 'null']) {
    assert.deepEqual(plain(store(raw).load()), DEFAULTS, raw);
  }
});

test('private mode (no storage): the defaults, and saving or resetting never throws', () => {
  const s = store(undefined, { failing: true });
  assert.deepEqual(plain(s.load()), DEFAULTS);
  assert.doesNotThrow(() => s.save({ v: 1, done: {}, brand: null, tr: true }));
  assert.doesNotThrow(() => s.RP.store.reset());
});

test('the Design Lab reset removes only the roleplay key', () => {
  const s = store(JSON.stringify({ v: 1, done: {}, brand: 'concept', tr: false }));
  s.data.set('pod.design-lab.book-dragon.v1', 'map progress');
  s.RP.store.reset();
  assert.equal(s.data.has(KEY), false);
  assert.equal(s.data.get('pod.design-lab.book-dragon.v1'), 'map progress');
});
