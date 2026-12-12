/**
 * Interface icons (ui/icons.js): the outline set, the POD library override (PODGUI from game-ui.js) and the icon keys
 * the time and weather pills use. The drawn icons themselves are compared pixel by pixel by the equivalence suite.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadModules, ALL_MODULES } from './load.mjs';

const NS = loadModules(ALL_MODULES);

test('the outline set is the fallback; the POD library is used when it is loaded', () => {
  const { icon } = NS.require('ui/icons');
  assert.match(icon('chev', 'w-chev'), /^<svg class="ic w-chev" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor"/);
  const lib = loadModules(ALL_MODULES, { PODGUI: { icon: (k, cls) => `[${k}|${cls}]` } }).require('ui/icons');
  assert.equal(lib.icon('user'), '[profile|ic]');
  assert.equal(lib.icon('lock', 'x'), '[lockMuted|ic x]');
  assert.match(lib.icon('chev'), /^<svg class="ic "/, 'keys the library does not draw stay outline icons');
});

test('every time-of-day and weather icon key can be drawn', () => {
  const { IC, GI, TIME_IC, WX_IC } = NS.require('ui/icons');
  for (const k of [...Object.values(TIME_IC), ...Object.values(WX_IC)]) assert.ok(IC[k] || GI[k], `no icon for "${k}"`);
});

test('outline icons that book.js adds to IC later are drawn by icon() (IC is exported as the same object)', () => {
  const fresh = loadModules(ALL_MODULES).require('ui/icons');
  fresh.IC.testShape = '<path d="M1 1h2"/>';
  assert.match(fresh.icon('testShape'), /<path d="M1 1h2"\/><\/svg>$/);
});
