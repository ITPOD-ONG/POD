/**
 * The character rig and props (roleplay/rp-rig.js). Choreography reaches for things with two-bone IK and hands props
 * from one character to another; these tests pin that the solved arm really puts the hand on the target (facing either
 * way), that an unreachable target is reported, that blinking is a full-motion layer only, and that a prop keeps its
 * place in the world when it is picked up or put down.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadModules, RP_LAYERS } from './load.mjs';

const NS = loadModules(RP_LAYERS);
const { Rig, Prop } = NS.require('roleplay/rig');
const { M } = NS.require('roleplay/kernel');

/** A stand-in for an SVG element: attributes, inline style, and child bones found by data-b. */
function svgEl() {
  const attrs = {}, kids = {};
  return {
    attrs, style: { display: '', setProperty: (k, v) => { attrs['style:' + k] = v; } },
    setAttribute: (k, v) => { attrs[k] = String(v); }, getAttribute: k => attrs[k],
    querySelector: sel => { const m = sel.match(/data-b="([^"]+)"/); if (!m) return null; return kids[m[1]] || (kids[m[1]] = svgEl()); },
    appendChild: () => {}, parentNode: null
  };
}
/** A minimal figure: body, head, one arm (upper 20, fore 20 to the grip). Feet at 0,0, facing right. */
const DEF = {
  bones: [{ id: 'body', p: [0, -40] }, { id: 'head', parent: 'body', p: [0, -90] }, { id: 'ua', parent: 'body', p: [0, -80] },
    { id: 'fa', parent: 'ua', p: [20, -80] }, { id: 'hand', parent: 'fa', p: [40, -80] }, { id: 'ua2', parent: 'body', p: [0, -80] },
    { id: 'fa2', parent: 'ua2', p: [20, -80] }, { id: 'hand2', parent: 'fa2', p: [40, -80] }],
  arms: { near: ['ua', 'fa', 'hand'], far: ['ua2', 'fa2', 'hand2'] }, grip: { near: [40, -80], far: [40, -80] },
  head: 'head', body: 'body', eyeAt: [6, -92], lookR: [2, 1]
};
const near = (a, b, eps = 0.05) => Math.hypot(a[0] - b[0], a[1] - b[1]) < eps;

/** Applies an IK solution and returns where the grip lands in the world. */
function reachTo(rig, target) {
  const sol = rig.ik('near', target);
  const W = rig.fk({ bones: { ua: { r: sol.ua }, fa: { r: sol.fa } } });
  return { sol, at: rig.gripW('near', W) };
}

test('IK puts the hand on a reachable target, facing right or left, at any depth scale', () => {
  for (const at of [{ x: 0, face: 1 }, { x: 200, face: -1 }, { x: 120, y: 10, s: 0.8, face: 1 }]) {
    const rig = new Rig(svgEl(), DEF, at);
    const root = rig.rootM();
    for (const local of [[25, -95], [30, -70], [10, -110]]) {
      const target = M.ap(root, ...local);
      const { sol, at: hand } = reachTo(rig, target);
      assert.equal(sol.reach, true, JSON.stringify({ at, local }));
      assert.ok(near(hand, target), `hand ${hand} → target ${target} (${JSON.stringify(at)})`);
    }
  }
});

test('a target out of reach is reported, and the arm stretches toward it', () => {
  const rig = new Rig(svgEl(), DEF, { x: 0 });
  const { sol, at } = reachTo(rig, [100, -80]);
  assert.equal(sol.reach, false);
  assert.ok(at[0] > 35 && Math.abs(at[1] + 80) < 1, 'straight out toward the target: ' + at);
});

test('the elbow bends down by default and up with bend -1', () => {
  const rig = new Rig(svgEl(), DEF, { x: 0 });
  const elbow = bend => { const s = rig.ik('near', [30, -80], null, bend); return M.ap(rig.fk({ bones: { ua: { r: s.ua } } }).ua, 20, -80); };
  assert.ok(elbow(1)[1] > -80, 'down (screen y grows downward)');
  assert.ok(elbow(-1)[1] < -80, 'up');
});

test('blinking and breathing run only in full motion; the gaze still settles in calm mode', () => {
  const full = new Rig(svgEl(), DEF, {});
  full.proc.blinkAt = 0;
  full.tick(10, 16, false);
  assert.equal(full.el.attrs['data-eyes'], 'closed');
  full.tick(140, 16, false);
  assert.equal(full.el.attrs['data-eyes'], 'open', 'a blink lasts 120 ms');
  assert.ok(full.proc.blinkAt >= 140 + 1900 && full.proc.blinkAt <= 140 + 5100, 'the next blink is 1.9 to 5.1 s later');

  const calm = new Rig(svgEl(), DEF, {});
  calm.proc.blinkAt = 0;
  calm.proc.lookTo = [2, -1];
  calm.tick(3000, 16, true);
  assert.equal(calm.el.attrs['data-eyes'], 'open');
  assert.equal(calm.by.body.add.ty, 0, 'no breathing');
  assert.deepEqual([calm.proc.look[0], calm.proc.look[1]], [2, -1], 'the gaze jumps to its target at once');
});

test('the face and hands are attributes the art styles', () => {
  const rig = new Rig(svgEl(), DEF, {});
  rig.setFace({ eyes: 'happy', mouth: 'talkO', blush: 0.8 });
  rig.setHand('far', 'point');
  assert.equal(rig.el.attrs['data-eyes'], 'happy');
  assert.equal(rig.el.attrs['data-mouth'], 'talkO');
  assert.equal(rig.el.attrs['style:--blush'], 0.8);
  assert.equal(rig.el.attrs['data-hand-far'], 'point');
});

test('a prop picked up keeps its place in the world, follows the hand, and stays put when released', () => {
  const layers = [];
  const scene = { layer: (p, name) => layers.push(name) };
  const rig = new Rig(svgEl(), DEF, { x: 50, face: 1 });
  rig.name = 'learner';
  const cup = new Prop(scene, 'cup', svgEl()).at(80, -70);
  const before = M.dec(cup.M());
  cup.attach(rig, 'near');
  const held = M.dec(cup.M());
  assert.ok(near([held.x, held.y], [before.x, before.y], 1e-6), 'no jump when picked up');
  assert.equal(rig.held.near, cup);
  assert.deepEqual(layers, ['learner-near']);

  rig.root.x += 30; rig.apply();
  const moved = M.dec(cup.M());
  assert.ok(near([moved.x, moved.y], [before.x + 30, before.y], 1e-6), 'it travels with the hand');

  cup.detach('counter');
  const after = M.dec(cup.M());
  assert.ok(near([after.x, after.y], [moved.x, moved.y], 1e-6), 'no jump when put down');
  assert.equal(rig.held.near, null);
  assert.equal(layers.at(-1), 'counter');
});
