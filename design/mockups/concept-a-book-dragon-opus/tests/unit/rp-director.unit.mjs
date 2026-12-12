/**
 * The director (roleplay/rp-director.js): the action vocabulary scenario choreography is written in. These tests pin
 * the cancellation rule every scenario relies on (an action of a superseded run throws CANCEL and does nothing), that
 * sound cues of an old run stay silent, and that a spoken line shows its bubble before anything else.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadModules, RP_LAYERS } from './load.mjs';

function setup() {
  const NS = loadModules(RP_LAYERS);
  const K = NS.require('roleplay/kernel');
  const bubbles = [], cues = [], voices = [];
  const UI = { bubble: (who, line, o) => bubbles.push([who, line.ro, o]) };
  const { RUN, director } = NS.require('roleplay/director').create({ ui: () => UI, playCue: (id, o) => cues.push([id, o]), playVoice: id => voices.push(id) });
  return { K, RUN, director, bubbles, cues, voices };
}

test('a director belongs to one run: once a new run starts, its actions throw CANCEL', async () => {
  const { K, RUN, director } = setup();
  const D = director();
  assert.doesNotThrow(() => D.live());
  await D.wait(500);   // the scene clock is not running: waits return at once
  RUN.tok++;
  assert.throws(() => D.live(), e => e === K.CANCEL);
  await assert.rejects(D.wait(10), e => e === K.CANCEL);
  const killed = director();
  killed.kill();
  assert.throws(() => killed.live(), e => e === K.CANCEL, 'kill() cancels a director on its own');
});

test('sound cues of a superseded run stay silent', () => {
  const { RUN, director, cues } = setup();
  const D = director();
  D.sfx('pick', { who: 'podi' });
  RUN.tok++;
  D.sfx('place');
  assert.deepEqual(cues.map(c => c[0]), ['pick']);
});

test('a spoken line shows its bubble and plays its recording, if there is one', async () => {
  const { director, bubbles, voices } = setup();
  const D = director();
  await D.say('podi', { ro: 'Bună ziua!', hu: 'Jó napot!', voice: 'mm.s1.q' });
  await D.say('learner', { ro: 'O shaorma, vă rog.' }, { beat: 0 });
  assert.deepEqual(bubbles.map(b => b.slice(0, 2)), [['podi', 'Bună ziua!'], ['learner', 'O shaorma, vă rog.']]);
  assert.deepEqual(voices, ['mm.s1.q']);
});

test('a superseded run never shows its line', async () => {
  const { K, RUN, director, bubbles } = setup();
  const D = director();
  RUN.tok++;
  await assert.rejects(D.say('podi', { ro: 'Prea târziu.' }), e => e === K.CANCEL);
  assert.equal(bubbles.length, 0);
});

test('actions on a character or prop that is not in the scene do nothing', async () => {
  const { director } = setup();
  const D = director();
  await D.pose('nobody', { bones: { head: { r: 10 } } });
  await D.walk('nobody', 100);
  await D.grab('nobody', 'near', 'cup');
  assert.equal(D.rig('nobody'), undefined);
  assert.equal(D.prop('cup'), undefined);
  assert.deepEqual(D.anchor([12, 34]), [12, 34]);
});

test('quick timings apply to the rest of the run only', () => {
  const { RUN, director } = setup();
  const D = director();
  D.fast(true);
  assert.equal(D.isFast(), true);
  RUN.tok++;
  D.fast(false);
  assert.equal(RUN.fast, true, 'a superseded director cannot change the new run');
});
