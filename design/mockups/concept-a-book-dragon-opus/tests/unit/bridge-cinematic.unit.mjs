/**
 * The bridge cinematic (features/bridge-cinematic.js). Its pixels and motion are checked by the equivalence and motion
 * suites; these tests pin what a content editor can break: the dialog and its achievements, the bridge drawn with its
 * keystone plank, the weather, season and time layers, the timeline, its sound cues and the way back to the map.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadModules, ALL_MODULES, plain } from './load.mjs';

const timers = [];
const AVATAR = { render: (a, o) => `<i class="av" data-view="${o.view}" data-anim="${o.anim}" data-weather="${o.weather}"></i>` };
let found = null;
const document = { querySelector: () => found };
const NS = loadModules(ALL_MODULES, { AVATAR, document, setTimeout: (fn, ms) => timers.push({ fn, ms }) });
const count = (s, re) => (s.match(re) || []).length;
const FLOWER_C = ['#FFC83D', '#E2725B', '#FBF8F3', '#9C8CC9'];

function cinematic({ condition = 'sunny', season = 'summer', time = 'day', tier = null, reduced = false, aud = null, over = {} } = {}) {
  timers.length = 0; found = null;
  const opened = [], focus = [], scape = [];
  const S = { tier, overlay: null };
  const P = {
    S, t: (k, ...a) => (a.length ? `${k}(${a.join(',')})` : k), esc: s => String(s), icon: k => `<i class="ic-${k}"></i>`,
    podi: o => `<i class="podi" data-view="${o.view}" data-anim="${o.anim}" data-medal="${o.medal}"></i>`,
    openOverlay: o => { opened.push(o); S.overlay = o; }
  };
  const W = { screen: 'world', cine: null, cineTok: 0, wx: { condition, season, tempC: 12 }, life: { amb: { storkNest: false } }, fresh: { planks: [] }, R: {}, avatar: {}, ...over };
  const kit = NS.require('art/scene-kit').create({ W });
  const { poplar, tower } = NS.require('art/landmarks').create({ W, kit });
  const api = NS.require('features/bridge-cinematic').create({
    core: () => P, W, WX: { current: () => W.wx }, AUD: aud, kit, poplar, tower,
    treeArt: (t, i) => `<g class="w-tree w-tree-${i}"><circle r="4"/></g>`, FLOWER_C, timeNow: () => time, gearCond: () => condition,
    reduced: () => reduced, refocus: sel => focus.push(sel), updateScape: () => scape.push(W.cineRegion)
  });
  return { P, S, W, api, opened, focus, scape };
}
function audio() {
  const log = [];
  return { log, active: true, cineStart: () => log.push(['start']), cineStop: why => log.push(['stop', why]), play: (bus, id, o) => log.push([bus, id, plain(o)]) };
}

test('the cinematic is a modal dialog that ends on its achievements and a Continue button', () => {
  const html = cinematic({ tier: 'gold' }).api.cineHTML();
  assert.match(html, /^<section class="w-cine is-book is-end" data-shot="b" data-time="day" data-wx="sunny" data-season="summer" role="dialog" aria-modal="true" aria-labelledby="cine-title" aria-describedby="cine-desc">/);
  assert.match(html, /<h2 id="cine-title" tabindex="-1">r_town<\/h2>/);
  assert.match(html, /<ul class="w-cine-chips"><li><svg[^]*?achBridge<\/li><li><svg[^]*?achTest\(tierGold\)<\/li><li><svg[^]*?achRegion\(r_town\)<\/li><\/ul>/);
  assert.match(html, /<button type="button" class="btn btn-primary w-cine-continue" data-action="close">cineContinue<i class="ic-arrow"><\/i><\/button>/);
  assert.match(html, /<button type="button" class="w-cine-skip" data-action="cineskip">skip<svg/);
  assert.match(html, /<p id="cine-desc" class="sr-only">cineDesc<\/p>/);
  assert.doesNotMatch(cinematic().api.cineHTML(), /achTest/, 'no test chip without a tier');
});

test('the bridge has thirteen planks; the far one is the golden keystone', () => {
  const html = cinematic().api.cineHTML();
  assert.equal(count(html, /<g class="c-plank/g), 13);
  assert.equal(count(html, /<g class="c-plank c-key" style="--i:0">/g), 1);
  assert.equal(count(html, /class="c-key"/g), 0);
});

test('every lit window in the town has its glow, numbered in the order they light up', () => {
  const html = cinematic().api.cineHTML();
  const wins = [...html.matchAll(/<rect class="c-win" style="--i:(\d+)"/g)].map(m => +m[1]);
  const glows = [...html.matchAll(/<circle class="c-glow" style="--i:(\d+)"/g)].map(m => +m[1]);
  assert.ok(wins.length > 10);
  assert.deepEqual(wins, wins.map((_, i) => i));
  assert.deepEqual(glows, wins);
  assert.equal(count(html, /class="w-win"/g), 0);
});

test('the scene uses the map trees, retagged for the film', () => {
  const html = cinematic().api.cineHTML();
  assert.equal(count(html, /<g class="c-tree"><circle r="4"\/><\/g>/g), 4);
  assert.equal(count(html, /class="w-tree/g), 0);
});

test('weather, season and time of day reach the scene', () => {
  const html = o => cinematic(o).api.cineHTML();
  const wx = o => html(o).match(/<div class="c-wx" aria-hidden="true">(.*?)<\/div><div class="c-shade"/)[1];
  assert.equal(wx({ condition: 'sunny' }), '');
  assert.equal(wx({ condition: 'rain' }), '<div class="w-rain"><i></i><i></i></div>');
  assert.equal(wx({ condition: 'storm' }), '<div class="w-rain"><i></i><i></i></div><div class="w-stormglow"></div>');
  assert.equal(wx({ condition: 'snow', season: 'winter' }), '<div class="w-snow"><i></i><i></i></div>');
  assert.equal(wx({ condition: 'fog' }), '<div class="w-fogbands"><i></i><i></i><i></i></div>');
  assert.equal(count(html({ condition: 'sunny' }), /class="w-cloud-track"/g), 1);
  assert.equal(count(html({ condition: 'cloudy' }), /class="w-cloud-track"/g), 3);
  assert.equal(count(html({ time: 'night' }), /<span class="c-stars"><\/span>/g), 1);
  assert.equal(count(html({ time: 'day' }), /c-stars/g), 0);
  assert.equal(count(html({}), /<g class="c-flower"/g), 6);
  assert.equal(count(html({}), /class="c-nest"/g), 1);
  assert.equal(count(html({ season: 'winter' }), /<g class="c-flower"|class="c-nest"/g), 0, 'no flowers or stork nest in winter');
  assert.match(html({ condition: 'rain' }), /<i class="av" data-view="back" data-anim="idle" data-weather="rain">/);
});

test('reduced motion shows the final frame only', () => {
  assert.match(cinematic({ reduced: true }).api.cineHTML(), /^<section class="w-cine is-book is-end is-static"/);
});

test('it never opens before the first render, over another sheet, or away from the map', () => {
  const none = cinematic();
  const api = NS.require('features/bridge-cinematic').create({ core: () => null, W: none.W, WX: {}, AUD: null, kit: NS.require('art/scene-kit').create({ W: none.W }) });
  assert.doesNotThrow(() => api.startCine('bridge'));
  const busy = cinematic();
  busy.S.overlay = { type: 'lesson' };
  busy.api.startCine('bridge');
  assert.equal(busy.opened.length, 0);
  const away = cinematic({ over: { screen: 'worlds' } });
  away.api.startCine('bridge');
  assert.equal(away.opened.length, 0);
});

test('reduced motion: it opens on the final frame with one chord', () => {
  const aud = audio();
  const c = cinematic({ reduced: true, aud });
  c.api.startCine('bridge');
  assert.deepEqual(plain(c.opened), [{ type: 'cine', id: 'bridge' }]);
  assert.deepEqual(plain(c.W.cine), { id: 'bridge', shot: 'b', end: true });
  assert.deepEqual(aud.log, [['start'], ['effects', 'cine.reveal', { cine: true }]]);
  assert.equal(timers.length, 0);
});

test('the timeline: the reveal shot at 8.6 s, the end at 10.4 s, the ambience crosses into the town at 5.4 s', () => {
  const aud = audio();
  const c = cinematic({ aud });
  c.api.startCine('bridge');
  assert.deepEqual(plain(c.W.cine), { id: 'bridge', shot: 'a', end: false });
  assert.deepEqual(timers.map(t => t.ms).sort((a, b) => a - b), [5400, 8600, 10400]);
  const run = ms => timers.find(t => t.ms === ms).fn();
  run(5400);
  assert.equal(c.W.cineRegion, 'town');
  assert.deepEqual(c.scape, ['town']);
  run(8600);
  assert.equal(c.W.cine.shot, 'b');
  run(10400);
  assert.equal(c.W.cine.end, true);
});

test('the cinematic sound plays in its own group: swell, keystone, seven wooden steps, the reveal and the achievement', () => {
  const aud = audio();
  cinematic({ aud }).api.startCine('bridge');
  const ids = aud.log.map(([bus, id]) => (id ? `${bus}:${id}` : bus));
  assert.deepEqual(ids, ['start', 'music:cine.swell', 'effects:sfx.plank', 'effects:sfx.plank', ...Array(7).fill('effects:sfx.step'),
    'effects:cine.air', 'effects:cine.reveal', 'effects:sfx.achievement']);
  assert.ok(aud.log.slice(1).every(([, , o]) => o.cine === true));
  assert.ok(aud.log.filter(([, id]) => id === 'sfx.step').every(([, , o]) => o.wood === true));
  assert.deepEqual(aud.log.filter(([, id]) => id === 'sfx.plank').map(([, , o]) => o.at), [0.35, 0.62]);
});

test('a skipped or finished cinematic stops its sound, resets the ambience and returns focus to the map', () => {
  const aud = audio();
  const c = cinematic({ aud });
  c.api.startCine('bridge');
  const tok = c.W.cineTok;
  timers.length = 0;
  c.api.endCine();
  assert.deepEqual(aud.log.at(-1), ['stop', 'skipped']);
  assert.equal(c.W.cine, null);
  assert.equal(c.W.cineRegion, null);
  assert.equal(c.W.cineTok, tok + 1, 'pending timeline steps are cancelled');
  assert.deepEqual(c.scape, [null]);
  timers.find(t => t.ms === 60).fn();
  assert.deepEqual(c.focus, ['.cp-current']);

  const daud = audio();
  const done = cinematic({ reduced: true, aud: daud });
  done.api.startCine('bridge');
  done.api.endCine();
  assert.deepEqual(daud.log.at(-1), ['stop', 'finished']);
});
