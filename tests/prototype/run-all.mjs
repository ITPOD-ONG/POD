#!/usr/bin/env node
/**
 * Runs every check of the Opus prototype in sequence and prints one summary table.
 *
 *   node tests/prototype/run-all.mjs                      all checks (or: pnpm.cmd run test:prototype)
 *   node tests/prototype/run-all.mjs --only unit,map-flow only the named checks
 *   node tests/prototype/run-all.mjs --out <dir>          where screenshots and diffs go
 *                                                         (default tests/prototype/output/run-all)
 * It can run from any folder: every path is worked out from this file's location.
 *
 * Checks: unit (node --test, no browser) · equivalence (A/B against a reference copy) · map-flow · motion ·
 * roleplay · roleplay-audio (Playwright browser suites).
 *
 * Environment:
 *   POD_APP           URL of the app under test (default: this checkout's prototype/index.html as a file:// URL)
 *   POD_REF_APP       URL of the reference copy for the equivalence check; without it that check is SKIPPED
 *   POD_NODE_MODULES  a node_modules folder that contains @playwright/test, when this folder cannot resolve it
 *
 * Exit code 0 only when every check that ran passed. A SKIPPED check is reported, never counted as passed.
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TESTS = path.dirname(fileURLToPath(import.meta.url));
const APP = path.resolve(TESTS, '..', '..', 'prototype');
const arg = name => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };
const only = (arg('--only') || '').split(',').filter(Boolean);
const out = path.resolve(arg('--out') || path.join(TESTS, 'output', 'run-all'));

const CHECKS = [
  { id: 'unit', cmd: [process.execPath, '--test', 'unit/*.unit.mjs'], cwd: TESTS, summary: /^ℹ (pass|fail) \d+/gm },
  { id: 'equivalence', cmd: [process.execPath, path.join(TESTS, 'equivalence', 'compare.cjs'), '--out', path.join(out, 'equivalence')],
    skip: () => (process.env.POD_REF_APP ? null : 'POD_REF_APP is not set (no reference copy to compare with)'), summary: /^SUMMARY .*$/gm },
  ...['map-flow', 'motion', 'roleplay', 'roleplay-audio'].map(id => ({
    id, cmd: [process.execPath, path.join(TESTS, 'harness', 'drive.cjs'), path.join(TESTS, 'regression', `${id}.plan.cjs`), path.join(out, id)],
    summary: /^SUMMARY .*$/gm
  }))
].filter(c => !only.length || only.includes(c.id));

const results = [];
for (const c of CHECKS) {
  const why = c.skip && c.skip();
  if (why) { results.push({ id: c.id, status: 'SKIPPED', note: why }); continue; }
  const t0 = Date.now();
  process.stdout.write(`\n=== ${c.id} ===\n`);
  const r = spawnSync(c.cmd[0], c.cmd.slice(1), { cwd: c.cwd || APP, encoding: 'utf8', env: process.env, maxBuffer: 64 * 1024 * 1024 });
  const text = (r.stdout || '') + (r.stderr || '');
  process.stdout.write(text);
  const lines = (text.match(c.summary) || []).join(' · ');
  results.push({ id: c.id, status: r.status === 0 ? 'PASS' : 'FAIL', note: lines || (r.error ? String(r.error) : `exit ${r.status}`), s: ((Date.now() - t0) / 1000).toFixed(0) });
}

console.log('\n| Check | Result | Time | Details |\n|---|---|--:|---|');
for (const r of results) console.log(`| ${r.id} | ${r.status} | ${r.s ? r.s + ' s' : '–'} | ${r.note} |`);
process.exit(results.some(r => r.status === 'FAIL') ? 1 : 0);
