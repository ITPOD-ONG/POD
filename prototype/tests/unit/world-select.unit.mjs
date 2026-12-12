/**
 * The world-selection screen (ui/world-select.js): one card per world, only live worlds can be entered, and a
 * returning learner sees their progress and "continue".
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadModules, ALL_MODULES } from './load.mjs';

const AVATAR = { render: (a, o) => `<i class="av" data-size="${o.size}"></i>` };
const NS = loadModules(ALL_MODULES, { AVATAR });
const { worldArt, create } = NS.require('ui/world-select');
const { WORLDS } = NS.require('config/world-map');
const count = (s, re) => (s.match(re) || []).length;
const fakeCore = done => ({
  doneCount: () => done, LESSON_COUNT: 9, t: (k, ...a) => (a.length ? `${k}(${a.join(',')})` : k), icon: k => `<i class="ic-${k}"></i>`,
  podi: o => `<i class="podi" data-acc="${o.acc.join(',')}" data-anim="${o.anim}"></i>`, logo: () => '<i class="logo"></i>', langToggle: () => '<button class="lang"></button>'
});
const screen = done => create({ core: () => fakeCore(done), W: { avatar: {}, style: 'book' } }).worldsScreen();

test('every world has its own card illustration', () => {
  const arts = WORLDS.map(w => worldArt(w.id));
  for (const a of arts) assert.match(a, /^<svg class="w-wart" viewBox="0 0 320 132" aria-hidden="true"/);
  assert.equal(new Set(arts).size, WORLDS.length);
});

test('the live world can be entered; the others are marked "soon" and disabled', () => {
  const html = screen(0);
  assert.equal(count(html, /<li class="w-wcard/g), WORLDS.length);
  for (const w of WORLDS) {
    if (w.live) assert.match(html, new RegExp(`data-action="enter" data-v="${w.id}" id="enter-${w.id}">enter<i class="ic-arrow">`));
    else assert.match(html, new RegExp(`class="w-wcard w-wcard-${w.id} is-soon"`));
  }
  assert.equal(count(html, / disabled>/g), WORLDS.filter(w => !w.live).length);
  assert.match(html, /<h1 class="w-worlds-h" tabindex="-1">worldsTitle<\/h1>/);
});

test('a returning learner sees their progress and "continue"', () => {
  const html = screen(4);
  assert.match(html, /lessonsOf\(4,9\)/);
  assert.match(html, />continueW<i class="ic-arrow"><\/i><\/button>/);
});
