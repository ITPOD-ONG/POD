/**
 * The scenario contract (roleplay/scenario-*.js, registered with PODRP.define). Every registered scenario is checked
 * here, so a new conversation is held to the same rules as the reference one (Mama Manu): stable ids the progress
 * store accepts, both interface languages, an explanation for every wrong answer, a reaction for every answer, a
 * recording id for every Romanian line, the answer-feedback sounds, and correct Romanian and Hungarian letters.
 * See docs/prototype/ROLEPLAY_ENGINE.md for the contract and the step-by-step guide.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadModules, plain, RP_ALL, RP_GLOBALS } from './load.mjs';

const NS = loadModules(RP_ALL, RP_GLOBALS());
const RP = NS.require('roleplay/kernel').RP;
const { TXT } = NS.require('roleplay/ui-text');
const SCENARIOS = RP.scenarios();
const both = (o, what) => {
  assert.ok(o && typeof o.hu === 'string' && o.hu.trim(), `${what}: Hungarian text`);
  assert.ok(typeof o.ro === 'string' && o.ro.trim(), `${what}: Romanian text`);
};
/** Every string in a scenario's data (functions skipped), with its path. */
function strings(value, at = '', out = []) {
  if (typeof value === 'string') out.push([at, value]);
  else if (Array.isArray(value)) value.forEach((v, i) => strings(v, `${at}[${i}]`, out));
  else if (value && typeof value === 'object') Object.entries(value).forEach(([k, v]) => strings(v, at ? `${at}.${k}` : k, out));
  return out;
}

test('the reference scenario is registered, once; every roleplay script in index.html is loaded here', () => {
  assert.ok(RP_ALL.includes('roleplay/rp-engine.js') && RP_ALL.includes('roleplay/scenario-mama-manu.js'));
  assert.equal(plain(SCENARIOS.map(s => s.id)).filter(id => id === 'mama-manu').length, 1);
  const n = RP.scenarios().length;
  RP.define({ id: 'mama-manu' });
  assert.equal(RP.scenarios().length, n, 'defining the same id again is ignored');
});

for (const def of SCENARIOS) {
  test(`${def.id}: ids, versions and the parts the engine calls`, () => {
    assert.match(def.id, /^[a-z0-9-]{1,40}$/, 'the progress store only keeps ids of this form');
    assert.ok(Number.isInteger(def.version) && def.version >= 1);
    assert.ok(def.minutes > 0);
    for (const fn of ['cardArt', 'stepIcon', 'env', 'order', 'sync', 'intro', 'finale', 'learnerSays']) assert.equal(typeof def[fn], 'function', fn);
    assert.ok(def.branding && def.branding.neutral, 'a neutral branding is the fallback');
    for (const [k, b] of Object.entries(def.branding)) both(def.desc(b), `desc(${k})`);
    both(def.kicker, 'kicker'); both(def.title, 'title'); both(def.completion.title, 'completion title');
    def.completion.phrases.forEach((p, i) => both(p, `phrase ${i}`));
    assert.equal(typeof def.order(), 'object');
    assert.notEqual(def.order(), def.order(), 'order() returns a fresh state for every run');
  });

  test(`${def.id}: every step asks, offers answers with reactions, explains wrong answers and commits the right one`, () => {
    const ids = new Set();
    for (const s of def.steps) {
      assert.ok(!ids.has(s.id), 'unique step id ' + s.id); ids.add(s.id);
      both(s.label, s.id + ' label'); both(s.hint, s.id + ' hint');
      assert.equal(typeof s.ask, 'function', s.id + ' ask');
      assert.equal(typeof s.commit, 'function', s.id + ' commit');
      assert.ok(s.options.length >= 2, s.id + ' has a choice');
      assert.equal(new Set(s.options.map(o => o.id)).size, s.options.length, s.id + ' option ids are unique');
      assert.ok(s.accept.length >= 1 && s.accept.every(a => s.options.some(o => o.id === a)), s.id + ' accepts its own options');
      for (const o of s.options) {
        both(o, `${s.id}/${o.id}`);
        assert.equal(typeof o.react, 'function', `${s.id}/${o.id} reaction`);
        assert.match(o.voice, /^[a-z0-9]+(\.[a-z0-9]+)+$/, `${s.id}/${o.id} recording id`);
        if (!s.accept.includes(o.id)) both(o.explain, `${s.id}/${o.id} explanation`);
        assert.deepEqual({ ...RP.evaluate(s, o.id) }, { ok: s.accept.includes(o.id), known: true });
      }
      assert.deepEqual({ ...RP.evaluate(s, 'zz') }, { ok: false, known: false });
      (s.words || []).forEach(w => assert.ok(Array.isArray(w) && w.length === 2 && w[0] && w[1], s.id + ' word pair'));
      const order = def.order();
      s.commit(order, s.accept[0]);
      assert.notDeepEqual(order, def.order(), s.id + ' commit changes the order state');
    }
  });

  test(`${def.id}: every Romanian line has one recording id; the feedback sounds are mapped`, () => {
    const rec = def.recordings();
    assert.equal(new Set(rec.map(r => r.id)).size, rec.length, 'recording ids are unique');
    rec.forEach(r => { assert.ok(['narrator', 'podi', 'learner'].includes(r.speaker), r.id); assert.ok(r.ro && r.ro.trim(), r.id); });
    const ids = new Set(rec.map(r => r.id));
    def.steps.forEach(s => s.options.forEach(o => assert.ok(ids.has(o.voice), `${s.id}/${o.id} is in the recording manifest`)));
    for (const cue of ['correct', 'gentle', 'complete']) assert.equal(typeof def.audio[cue], 'string', cue + ' feedback sound');
    Object.entries(def.audio).forEach(([cue, v]) => assert.match(Array.isArray(v) ? v[0] : v, /^sfx\./, cue));
    Object.values(def.voiceFiles || {}).forEach(f => assert.doesNotMatch(f, /^[a-z]+:/i, 'voice files are same-origin paths'));
  });

  test(`${def.id}: Romanian uses ș ț (comma below), Hungarian uses ő ű (double acute)`, () => {
    const bad = strings(def).filter(([, s]) => /[şţŞŢõûÕÛ]/.test(s));
    assert.deepEqual(bad, []);
  });
}

test('Mama Manu: six steps, three answers each (18 reactions), the answer keys the owner decided', () => {
  const def = SCENARIOS.find(s => s.id === 'mama-manu');
  assert.deepEqual(plain(def.steps.map(s => s.id)), ['s1-order', 's2-veg', 's3-sauce', 's4-dine', 's5-pay', 's6-bye']);
  assert.equal(def.steps.flatMap(s => s.options.filter(o => typeof o.react === 'function')).length, 18);
  assert.deepEqual(plain(def.steps.map(s => s.accept.join('+'))), ['b', 'b', 'a', 'b', 'c', 'a+b'], 's1 B · s2 B · s3 A · s4 B · s5 C · s6 A or B');
  assert.equal(def.ambience, 'restaurant');
});

test('interface text: Hungarian and Romanian have the same keys and the same placeholders', () => {
  assert.deepEqual(Object.keys(TXT.ro).sort(), Object.keys(TXT.hu).sort());
  for (const k of Object.keys(TXT.hu)) {
    const holes = s => (s.match(/\{\d\}/g) || []).sort().join();
    assert.equal(holes(TXT.ro[k]), holes(TXT.hu[k]), k);
  }
  assert.deepEqual(strings(TXT).filter(([, s]) => /[şţŞŢõûÕÛ]/.test(s)), []);
});
