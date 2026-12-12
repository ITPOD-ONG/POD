/**
 * The type contracts in contracts/*.d.ts describe real objects; these tests keep them honest. For each interface they
 * compare the declared members with the members the code actually creates, in both directions: a member added to the
 * code without a type, or a type for a member that no longer exists, fails here. (The types themselves are checked with
 * the TypeScript compiler; see docs/prototype/TESTING.md.)
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { loadModules, source, ALL_MODULES, RP_ALL, RP_GLOBALS } from './load.mjs';

/** The members of `export interface <name> { … }` (two-space indented lines), with whether each is optional. */
function members(file, name) {
  const lines = source('contracts/' + file).split(/\r?\n/);   // CRLF too: Git for Windows may check files out that way
  const start = lines.indexOf(`export interface ${name} {`);
  assert.ok(start >= 0, `contracts/${file} declares ${name}`);
  const out = new Map();
  for (let i = start + 1; lines[i] !== '}'; i++) {
    assert.ok(i < lines.length, `${name} is closed`);
    const m = lines[i].match(/^ {2}(?:readonly )?([A-Za-z_$][\w$]*)(\?)?(?=[(:<])/);
    if (m) out.set(m[1], { optional: !!m[2] });
  }
  return out;
}
/** Declared members and real keys agree: every real key is declared, every required member exists. */
function agrees(label, declared, keys) {
  const real = new Set(keys);
  assert.deepEqual([...real].filter(k => !declared.has(k)), [], `${label}: members without a type`);
  assert.deepEqual([...declared].filter(([k, d]) => !d.optional && !real.has(k)).map(([k]) => k), [], `${label}: typed members that do not exist`);
}

const RP = (() => {
  const ctx = { console, ...RP_GLOBALS() };
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const f of RP_ALL) vm.runInContext(source(f), ctx, { filename: f });
  return ctx.PODRP;
})();

test('storage.d.ts: the five keys are the ones config/storage.js registers', () => {
  const STORE = loadModules(ALL_MODULES).require('config/storage');
  const text = source('contracts/storage.d.ts');
  const keys = Object.fromEntries([...text.slice(text.indexOf('export interface StorageKeys {')).split('\n}')[0]
    .matchAll(/^ {2}(\w+): '([^']+)';$/gm)].map(m => [m[1], m[2]]));
  assert.deepEqual(keys, { ...STORE });
  const valueKeys = [...text.slice(text.indexOf('export interface StoredValues {')).split('\n}')[0].matchAll(/^ {2}'([^']+)':/gm)].map(m => m[1]);
  assert.deepEqual(valueKeys.sort(), Object.values(STORE).sort());
});

test('podbook.d.ts describes window.PODBOOK', () => {
  agrees('PodBook', members('podbook.d.ts', 'PodBook'), Object.keys(loadModules(['app/namespace.js'])));
});

test('audio.d.ts describes window.PODAUDIO', () => {
  const ctx = { console, localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, document: { hidden: false, addEventListener() {} }, addEventListener() {} };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(source('engines/audio.js'), ctx, { filename: 'engines/audio.js' });
  agrees('PodAudio', members('audio.d.ts', 'PodAudio'), Object.getOwnPropertyNames(ctx.PODAUDIO));
  agrees('Soundscape', members('audio.d.ts', 'Soundscape'), Object.keys(ctx.PODAUDIO.soundscape({})));
  agrees('AudioStats', members('audio.d.ts', 'AudioStats'), Object.keys(ctx.PODAUDIO.stats()));
});

test('roleplay.d.ts describes window.PODRP, its store and its debug hooks', () => {
  agrees('PodRoleplay', members('roleplay.d.ts', 'PodRoleplay'), Object.keys(RP));
  agrees('RoleplayStore', members('roleplay.d.ts', 'RoleplayStore'), Object.keys(RP.store));
  agrees('RoleplayDebug', members('roleplay.d.ts', 'RoleplayDebug'), Object.keys(RP.debug));
});

test('roleplay.d.ts describes the director every choreography receives', () => {
  agrees('Director', members('roleplay.d.ts', 'Director'), Object.keys(RP.director()));
});

test('roleplay.d.ts describes every registered scenario, its steps and its answers', () => {
  const scenarios = RP.scenarios();
  assert.ok(scenarios.length >= 1);
  for (const def of scenarios) {
    agrees(def.id, members('roleplay.d.ts', 'ScenarioDefinition'), Object.keys(def));
    for (const step of def.steps) {
      agrees(`${def.id}/${step.id}`, members('roleplay.d.ts', 'ScenarioStep'), Object.keys(step));
      for (const option of step.options) agrees(`${def.id}/${step.id}/${option.id}`, members('roleplay.d.ts', 'ScenarioOption'), Object.keys(option));
    }
    for (const brand of ['concept', 'neutral']) agrees(`${def.id} branding.${brand}`, members('roleplay.d.ts', 'ScenarioBrand'), Object.keys(def.branding[brand]));
  }
});
