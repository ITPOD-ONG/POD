/**
 * Progress cards (ui/progress-cards.js): the bridge card and the journey card with its region medals.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadModules, plain, ALL_MODULES } from './load.mjs';

const NS = loadModules(ALL_MODULES);
const { REGIONS, PLANKS } = NS.require('config/world-map');
const { regionMedal, create } = NS.require('ui/progress-cards');
const core = { S: { streak: 3 }, t: (k, ...a) => (a.length ? `${k}(${a.join(',')})` : k), esc: s => String(s) };
const icon = k => `<svg data-icon="${k}"></svg>`;
const cards = W => create({ core: () => core, W, icon });

test('region medals: rosette with ribbon tails (explored), honey star (here), stone disc with a lock (not yet)', () => {
  const done = regionMedal('done'), now = regionMedal('now'), locked = regionMedal('locked'), future = regionMedal('future');
  for (const svg of [done, now, locked, future]) assert.match(svg, /^<svg class="w-medal" viewBox="-20 -18 40 42" aria-hidden="true" focusable="false">/);
  assert.match(done, /fill="#0F6B63"\/><path d="M8\.6 6\.4/, 'done: ribbon tails');
  assert.match(done, /stroke="#FFFBEA" stroke-width="3\.4"/, 'done: check mark');
  assert.match(now, /fill="#FFC83D" stroke="#FFC83D"/, 'now: honey star body');
  assert.match(locked, /<rect x="-5\.4" y="-1\.8" width="10\.8" height="8\.4" rx="2\.4" fill="#8D8577"\/>/, 'locked: padlock');
  assert.equal(future, locked, 'a future region looks locked');
});

test('the bridge card lays the built planks, leaves recessed slots, and animates planks laid this visit', () => {
  const html = cards({ bridge: { built: 5, daily: 1, lessons: 2 }, fresh: { planks: [4] } }).bridgeCard();
  assert.equal((html.match(/<g class="w-bplank/g) || []).length, 5);
  assert.equal((html.match(/fill="#EADFC8"/g) || []).length, PLANKS - 5, 'empty slots');
  assert.match(html, /<g class="w-bplank is-new" style="--d:0s">/);
  assert.match(html, /<h2 class="w-h2">planks\(5,12\)<\/h2>/);
  assert.match(html, /streakDays\(3\)/);
  assert.match(html, /bridgeHow\(1,2\)/);
  assert.doesNotMatch(html, /w-pennant/, 'pennants fly only on the finished bridge');
});

test('a finished bridge has the star plank, the arched rope and the pennants', () => {
  const html = cards({ bridge: { built: PLANKS, daily: 1, lessons: 2 }, fresh: { planks: [] } }).bridgeCard();
  assert.equal((html.match(/<g class="w-bplank/g) || []).length, PLANKS);
  assert.match(html, /transform="translate\(\d+(\.\d)? 52\.4\) scale\(\.26\)" fill="#FFFBEA"/, 'the last plank carries a star');
  assert.match(html, /M27 24Q160 -2 293 24/, 'the rope arches up');
  assert.equal((html.match(/class="w-pennant"/g) || []).length, 2);
  assert.match(html, /bridgeDone/);
});

test('the journey card has one row per region in map order, with its state, medal and stage bar', () => {
  const st = { village: 'done', fields: 'now', river: 'locked', town: 'locked', camp: 'future' };
  const R = Object.fromEntries(REGIONS.map(r => [r.id, { st: st[r.id], done: 1, total: 3, stage: 2 }]));
  const html = cards({ R }).journeyCard('x');
  assert.match(html, /^<section class="a-card w-journey x">/);
  assert.deepEqual([...html.matchAll(/<li class="w-region is-(\w+)">/g)].map(m => m[1]), plain(REGIONS.map(r => st[r.id])));
  assert.match(html, /rs_now\(1,3\)/);
  assert.match(html, /<b>r_camp<\/b><small class="w-region-state">rs_future<\/small><small>ru_camp<\/small>/);
  assert.equal((html.match(/<i class="on"><\/i>/g) || []).length, 2 * REGIONS.length, 'stage bars');
});
