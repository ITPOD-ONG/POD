/**
 * Checkpoint art (features/checkpoints.js): every state draws, ids are unique per lesson and state, and the level-test
 * cairn shows the earned medal.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadModules, ALL_MODULES } from './load.mjs';

const NS = loadModules(ALL_MODULES);
const core = { S: { tier: null } };
const CP = NS.require('features/checkpoints').create({ core: () => core });
const lesson = { id: 'l4', n: 4 }, test1 = { id: 'p1', n: 7, kind: 'podium' };

test('lesson checkpoints draw in all three states on the 72 × 80 platform', () => {
  for (const st of ['done', 'current', 'locked']) assert.match(CP.checkpoint(lesson, st), /^<svg viewBox="0 0 72 80">/, st);
});

test('only the current checkpoint carries the honey glow and the motes', () => {
  const cur = CP.checkpoint(lesson, 'current');
  assert.match(cur, /class="cp-glow"/);
  assert.match(cur, /class="cp-motes"/);
  for (const st of ['done', 'locked']) assert.doesNotMatch(CP.checkpoint(lesson, st), /cp-glow|cp-motes/, st);
});

test('the current checkpoint shows the lesson number; gradient ids are unique per lesson and state', () => {
  const cur = CP.checkpoint(lesson, 'current');
  assert.match(cur, />4<\/text>/);
  assert.match(cur, /id="cpl4cg"/);
  assert.match(CP.checkpoint({ id: 'l5', n: 5 }, 'current'), /id="cpl5cg"/);
});

test('the level test draws the three-platform cairn, with the medal colour once passed', () => {
  assert.match(CP.checkpoint(test1, 'locked'), /^<svg viewBox="0 0 100 100">/);
  core.S.tier = 'silver';
  const silver = CP.checkpoint(test1, 'done');
  core.S.tier = 'bronze';
  const bronze = CP.checkpoint(test1, 'done');
  core.S.tier = null;
  assert.match(silver, /fill="#DCE3EC"/, 'silver top face');
  assert.match(bronze, /fill="#E9A878"/, 'bronze top face');
  assert.notEqual(silver, bronze);
});

test('checkpoint art is deterministic', () => {
  assert.equal(CP.checkpoint(lesson, 'done'), CP.checkpoint(lesson, 'done'));
  assert.equal(CP.checkpointBase(lesson, 'locked'), CP.checkpointBase(lesson, 'locked'));
});
