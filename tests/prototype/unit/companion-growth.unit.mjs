/**
 * Podi's growth arc and travel (features/companion-growth.js). Podi grows with the checkpoints the learner clears; the
 * form the learner has seen lags behind until its evolution moment has played. These tests pin the thresholds, that
 * lag, the evolution sheet, the Design Lab rows and the choice between walking and flying.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadModules, ALL_MODULES, plain } from './load.mjs';

const timers = [], frames = [];
const DRAGON = {
  render: o => `<i class="dragon" data-stage="${o.stage}" data-size="${o.size}" data-anim="${o.anim}"></i>`,
  halves: size => `<i class="halves" data-size="${size}"></i>`
};
const NS = loadModules(ALL_MODULES, {
  DRAGON, setTimeout: (fn, ms) => timers.push({ fn, ms }), requestAnimationFrame: fn => frames.push(fn), performance: { now: () => 0 }
});
const G = NS.require('features/companion-growth');
const { DSTAGE_AT, FIRST_AT, MOVE } = NS.require('config/evolution');
const count = (s, re) => (s.match(re) || []).length;

/** Nine checkpoints as in the shared core (the seventh, index 6, is the level test); the first `done` are cleared. */
function growth({ done = 0, reduced = false, ...over } = {}) {
  timers.length = 0; frames.length = 0;
  const LESSONS = Array.from({ length: 9 }, (_, i) => ({ id: 'l' + i, kind: i === 6 ? 'test' : undefined }));
  const S = { status: {}, overlay: null, tier: null };
  const P = {
    LESSONS, S, t: (k, ...a) => (a.length ? `${k}(${a.join(',')})` : k), esc: s => String(s),
    openOverlay: o => { opened.push(o); S.overlay = o; }, rerender: () => {}, currentIdx: () => Math.min(done, 8)
  };
  const setDone = n => LESSONS.forEach((l, i) => { S.status[l.id] = i < n ? 'done' : i === n ? 'current' : 'locked'; });
  setDone(done);
  const opened = [], sounds = [], walks = [], stages = [], arrivals = [];
  const W = { announce: {}, walkTok: 0, ...over };
  const actions = {};
  const api = G.create({
    core: () => P, W, actions, applyStage: k => stages.push(k), arrive: () => arrivals.push(1), walk: (...a) => walks.push(a),
    refocus: () => {}, sfx: (id, o) => sounds.push(o === undefined ? [id] : [id, plain(o)]), reduced: () => reduced
  });
  return { P, W, S, actions, api, opened, sounds, walks, stages, arrivals, setDone };
}

/** A stand-in for the marker element: inline style and a class list. */
function markerEl() {
  const cls = new Set(), props = {};
  return {
    cls, props, isConnected: true,
    style: { left: '', top: '', setProperty: (k, v) => { props[k] = v; } },
    classList: { add: (...c) => c.forEach(x => cls.add(x)), remove: (...c) => c.forEach(x => cls.delete(x)), toggle: (c, on) => (on ? cls.add(c) : cls.delete(c)), contains: c => cls.has(c) }
  };
}

test('growth stage per cleared checkpoint, and checkpoints left until the next stage', () => {
  assert.deepEqual(Array.from({ length: 10 }, (_, n) => G.stageOf(n)), [0, 1, 2, 3, 3, 4, 4, 5, 5, 5]);
  assert.equal(G.stageOf(-1), 0);
  assert.equal(G.stageOf(12), 5);
  assert.equal(G.nextIn(0, 0), 1);
  assert.equal(G.nextIn(3, 3), 2);
  assert.equal(G.nextIn(3, 4), 1);
  assert.equal(G.nextIn(4, 5), 2);
  assert.equal(G.nextIn(3, 9), 1, 'a stage the learner has not seen yet is always one more checkpoint away');
  assert.equal(G.nextIn(5, 9), 0, 'the winged form is the last stage');
});

test('the two growth tables agree: each stage first appears at its FIRST_AT count', () => {
  assert.equal(FIRST_AT.length, MOVE.length);
  FIRST_AT.forEach((n, s) => {
    assert.equal(DSTAGE_AT[n], s, `stage ${s} at ${n} checkpoints`);
    if (s) assert.equal(DSTAGE_AT[n - 1], s - 1, `stage ${s} not before ${n} checkpoints`);
  });
});

test('the form the learner has seen waits for its evolution moment', () => {
  const g = growth({ done: 3 });
  assert.equal(DRAGON.current(), 0, 'nothing seen before the first sync');
  g.api.syncDragon();
  assert.equal(g.W.dstage, 3);
  assert.equal(g.W.evo, null);
  assert.equal(DRAGON.current(), 3, 'DRAGON.current() reports the stage the learner has seen');
  g.setDone(5);
  g.api.syncDragon();
  assert.equal(g.W.dstage, 3, 'still the hatchling');
  assert.deepEqual(plain(g.W.evo), { from: 3, to: 4 });
  g.api.syncDragon();
  assert.deepEqual(plain(g.W.evo), { from: 3, to: 4 }, 'a second sync keeps the pending moment');
  g.api.finishEvo();
  assert.equal(g.W.dstage, 4);
  assert.equal(g.W.evo, null);
  assert.equal(g.W.justEvolved, true);
  assert.equal(g.W.dirty, true);
});

test('fewer cleared checkpoints, or a Design Lab jump, show the new stage at once', () => {
  const g = growth({ done: 5 });
  g.api.syncDragon();
  g.setDone(1);
  g.api.syncDragon();
  assert.equal(g.W.dstage, 1);
  assert.equal(g.W.evo, null);
  g.setDone(7);
  g.W.stageJump = true;
  g.api.syncDragon();
  assert.equal(g.W.dstage, 5);
  assert.equal(g.W.evo, null);
  assert.equal(g.W.stageJump, false);
});

test('the evolution sheet opens once, with its two sounds; a preview never marks the world as changed', () => {
  const g = growth({ done: 5 });
  g.W.evo = { from: 3, to: 4 };
  g.api.openEvo();
  assert.deepEqual(plain(g.opened), [{ type: 'evo' }]);
  assert.deepEqual(g.sounds, [['sfx.discovery'], ['sfx.achievement', { at: 1.15 }]]);
  assert.equal(g.W.dirty, true);
  g.api.openEvo();
  assert.equal(g.opened.length, 1, 'not while it is open');

  const still = growth({ done: 5, reduced: true });
  still.W.evo = { from: 3, to: 4, preview: true };
  still.api.openEvo();
  assert.deepEqual(still.sounds[1], ['sfx.achievement', { at: 0 }], 'reduced motion: no delay');
  assert.equal(still.W.dirty, undefined);
  still.api.finishEvo();
  assert.equal(still.W.dstage, null, 'a preview leaves the seen stage alone');
});

test('a walk that waited for the evolution starts from where it was', () => {
  const g = growth({ done: 5 });
  g.api.syncDragon();
  g.W.evo = { from: 3, to: 4 };
  g.W.pendingWalk = [3, 4];
  g.api.finishEvo();
  assert.equal(g.S.markerFrom, 3);
  assert.equal(g.W.pendingWalk, null);
});

test('Design Lab: jumping to a lesson count applies the matching preset and statuses', () => {
  const preset = n => { const g = growth(); g.api.applyDone(n); return g; };
  assert.deepEqual([0, 1, 3, 4, 6, 7, 8, 9].map(n => preset(n).stages[0]), ['start', 'today', 'today', 'bridge', 'bridge', 'town', 'end', 'end']);
  const g = preset(4);
  assert.deepEqual(plain(g.S.status), { l0: 'done', l1: 'done', l2: 'done', l3: 'done', l4: 'current', l5: 'locked', l6: 'locked', l7: 'locked', l8: 'locked' });
  assert.equal(g.S.tier, null);
  assert.equal(g.W.stageJump, true);
  assert.equal(preset(7).S.tier, 'gold', 'past the level test the tier defaults to gold');
});

test('the growth line counts down to the next stage', () => {
  const line = (done, stage) => { const g = growth({ done }); g.W.dstage = stage; return g.api.growLine(); };
  const html = line(3, 3);
  assert.equal(count(html, /<i class="is-past"><\/i>/g), 3);
  assert.equal(count(html, /<i class="is-now"><\/i>/g), 1);
  assert.equal(count(html, /<i class=""><\/i>/g), 2);
  assert.match(html, /growLine\(ds_3\) · growNext\(2\)/);
  assert.match(line(4, 3), /growNext1\(1\)/);
  assert.match(line(9, 5), /growLine\(ds_5\) · growFinal/);
});

test('Design Lab rows: six stages (the seen one pressed), five evolution replays and the move replay', () => {
  const g = growth({ done: 3 });
  g.api.syncDragon();
  const html = g.api.dragonLab('-x');
  assert.equal(count(html, /data-action="dstage"/g), 6);
  assert.match(html, /data-action="dstage" data-v="3" aria-pressed="true"/);
  assert.equal(count(html, /aria-pressed="true"/g), 1);
  assert.deepEqual([...html.matchAll(/id="(evo-play-\d-x)"/g)].map(m => m[1]), ['evo-play-1-x', 'evo-play-2-x', 'evo-play-3-x', 'evo-play-4-x', 'evo-play-5-x']);
  assert.match(html, /data-action="dmove" id="dmove-x"/);
  assert.deepEqual(Object.keys(g.actions).sort(), ['dmove', 'dstage', 'evoplay']);
});

test('the evolution sheet: a modal dialog with the growth track; the shell splits only when Podi hatches', () => {
  const sheet = (evo, done = 5, reduced = false) => { const g = growth({ done, reduced }); g.W.evo = evo; return g.api.evoHTML(); };
  const html = sheet({ from: 3, to: 4 });
  assert.match(html, /<section class="pod-sheet w-evo evo-k4" role="dialog" aria-modal="true" aria-labelledby="evo-title" aria-describedby="evo-line">/);
  assert.equal(count(html, /<li class=/g), 6);
  assert.equal(count(html, /aria-current="step"/g), 1);
  assert.match(html, /<li class="is-now" aria-current="step"><span aria-hidden="true"><i class="dragon" data-stage="4" data-size="34"/);
  assert.match(html, /<span class="evo-to"><i class="dragon" data-stage="4" data-size="150" data-anim="evo">/);
  assert.match(html, /<h2 id="evo-title" tabindex="-1">evoT4<\/h2>/);
  assert.match(html, /evoNext\(2\)/);
  assert.doesNotMatch(html, /evo-halves/);
  assert.match(sheet({ from: 2, to: 3 }, 3), /<span class="evo-halves"><i class="halves" data-size="150">/);
  assert.match(sheet({ from: 4, to: 5 }, 7), /<p class="evo-next">evoFinal<\/p>/);
  assert.match(sheet({ from: 3, to: 4 }, 5, true), /class="pod-sheet w-evo evo-k4 is-static"/);
  assert.match(sheet({ from: 0, to: 1, preview: true }, 0), /evoNext1\(1\)/, 'a preview counts from the stage it shows');
});

test('feet on the checkpoint: higher on the level test podium than on a lesson disc', () => {
  const g = growth();
  const el = markerEl();
  g.api.anchor(el, 6);
  assert.equal(el.props['--lift'], '14px');
  g.api.anchor(el, 2);
  assert.equal(el.props['--lift'], '5px');
});

test('travel: grow first, then walk; the winged form flies; reduced motion always walks', () => {
  const pending = growth({ done: 5 });
  pending.W.evo = { from: 3, to: 4 };
  pending.api.walkD(markerEl(), 3, 4, false);
  assert.deepEqual(plain(pending.W.pendingWalk), [3, 4]);
  assert.deepEqual(timers.map(t => t.ms), [450], 'the evolution sheet opens after a short pause');
  assert.equal(pending.walks.length, 0);

  const bridge = growth({ done: 5, announce: { bridge: true } });
  bridge.W.evo = { from: 3, to: 4 };
  bridge.api.walkD(markerEl(), 5, 6, false);
  assert.equal(bridge.walks.length, 1, 'the bridge cinematic shows the new form instead');

  const walker = growth({ done: 3 });
  walker.api.syncDragon();
  walker.api.walkD(markerEl(), 2, 3, false);
  assert.deepEqual(plain(walker.walks.map(w => w.slice(1))), [[2, 3, false]]);

  const winged = growth({ done: 8 });
  winged.api.syncDragon();
  const el = markerEl();
  winged.api.walkD(el, 7, 8, false);
  assert.equal(winged.walks.length, 0);
  assert.ok(['is-walking', 'is-moving', 'is-flying', 'is-setting-off'].every(c => el.cls.has(c)));
  assert.deepEqual(winged.sounds, [['cine.air']]);
  assert.equal(frames.length, 1);

  const still = growth({ done: 8, reduced: true });
  still.api.syncDragon();
  still.api.walkD(markerEl(), 7, 8, true);
  assert.deepEqual(plain(still.walks.map(w => w.slice(1))), [[7, 8, true]]);
});

test('the winged form flies a fixed victory lap over the town once every checkpoint is cleared', () => {
  const g = growth({ done: 9 });
  g.api.syncDragon();
  g.api.walkD(markerEl(), 8, 8, false);
  assert.equal(g.W.walkEndsAt, 5200 + 520, 'lap time plus the landing');
  const before = growth({ done: 8 });
  before.api.syncDragon();
  before.api.walkD(markerEl(), 8, 8, false);
  assert.deepEqual(plain(before.walks.map(w => w.slice(1))), [[8, 8, false]], 'no lap before the end');
});

test('a flight lands on the checkpoint and arrives', () => {
  const g = growth({ done: 8 });
  g.api.syncDragon();
  const el = markerEl();
  g.api.walkD(el, 7, 8, false);
  for (let now = 0; frames.length && now < 10000; now += 100) frames.shift()(now);
  assert.ok(el.cls.has('is-landing'));
  assert.equal(el.style.left, '31.5%');
  assert.equal(el.style.top, '18.7%');
  timers.filter(t => t.ms === 520).forEach(t => t.fn());
  assert.equal(g.arrivals.length, 1);
  assert.ok(el.cls.has('is-arrived') && !el.cls.has('is-walking') && !el.cls.has('is-landing'));
});
