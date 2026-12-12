#!/usr/bin/env node
/**
 * Load measurement for the Opus prototype: opens a few screens in headless Chromium several times and prints the
 * medians. With POD_REF_APP set, it measures the reference copy too and alternates the two, so both see the same
 * machine load. Headless numbers compare two builds on one machine; they do not predict a real phone.
 *
 * Usage (from the repository root):
 *   node tools/prototype/measure-load.mjs [--runs 7] [--cpu 4] [--settle 3000] [--json <file>]
 *     --runs    loads per screen and copy (default 7)
 *     --cpu     CPU slowdown factor (Chrome DevTools throttling); 1 = none (default)
 *     --settle  milliseconds to wait after the load event before reading the counters (default 3000)
 *     --json    also write every sample to this file
 * Environment: POD_APP, POD_REF_APP, POD_NODE_MODULES (see tests/prototype/harness/env.cjs). Nothing is sent anywhere.
 *
 * Per load it reads: first contentful paint, DOMContentLoaded and load (ms from navigation start); main-thread time
 * in long tasks (over 50 ms) until the settle point; script, layout and style time and the JS heap from the DevTools
 * performance counters; the number of DOM nodes, script files and stylesheets, and of HTTP requests (none over file://).
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';

const require = createRequire(import.meta.url);
const { appUrl, refAppUrl, playwright } = require('../../tests/prototype/harness/env.cjs');

const args = process.argv.slice(2);
const arg = (name, fallback) => { const i = args.indexOf(name); return i >= 0 && args[i + 1] ? args[i + 1] : fallback; };
const RUNS = Math.max(1, Number(arg('--runs', 7)));
const CPU = Math.max(1, Number(arg('--cpu', 1)));
const SETTLE = Math.max(0, Number(arg('--settle', 3000)));
const JSON_OUT = arg('--json', null);

const DAY = '&time=day&wx=sunny&season=summer';
const SCREENS = [
  { id: 'world selection, 390 px', query: '', w: 390, h: 844 },
  { id: 'map after 3 lessons, 390 px', query: '?world=ro0&done=3' + DAY, w: 390, h: 844 },
  { id: 'map after 9 lessons, 1440 px', query: '?world=ro0&done=9' + DAY, w: 1440, h: 900 },
  { id: 'roleplay scene, 390 px', query: '?world=ro0&rp=mama-manu&rpquick' + DAY, w: 390, h: 844 }
];

/* Runs in the page before any of its scripts: collects long tasks from the start. */
const LONG_TASKS = () => {
  window.__podLongTasks = [];
  try { new PerformanceObserver(list => { for (const e of list.getEntries()) window.__podLongTasks.push(e.duration); }).observe({ type: 'longtask', buffered: true }); } catch (e) { /* not supported */ }
};

async function measure(browser, base, screen) {
  const context = await browser.newContext({ viewport: { width: screen.w, height: screen.h }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(LONG_TASKS);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Performance.enable');
  if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  await page.goto(base + screen.query, { waitUntil: 'load' });
  await page.waitForTimeout(SETTLE);
  const pageData = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    const fcp = performance.getEntriesByName('first-contentful-paint')[0];
    return {
      fcp: fcp ? fcp.startTime : null, dcl: nav.domContentLoadedEventEnd, load: nav.loadEventEnd,
      longTasks: (window.__podLongTasks || []).reduce((a, b) => a + b, 0),
      nodes: document.getElementsByTagName('*').length,
      scripts: [...document.scripts].filter(s => s.src).length, styles: document.querySelectorAll('link[rel="stylesheet"]').length,
      requests: performance.getEntriesByType('resource').length   // 0 over file:// (Chromium keeps no resource timing there)
    };
  });
  const { metrics } = await cdp.send('Performance.getMetrics');
  const m = Object.fromEntries(metrics.map(x => [x.name, x.value]));
  await context.close();
  return {
    ...pageData, script: m.ScriptDuration * 1000, layout: m.LayoutDuration * 1000, style: m.RecalcStyleDuration * 1000,
    heapMB: m.JSHeapUsedSize / 1048576, errors: errors.length
  };
}

const median = xs => { const s = xs.filter(x => x != null).sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null; };
const FIELDS = [['fcp', 'first paint', 'ms'], ['dcl', 'DOMContentLoaded', 'ms'], ['load', 'load event', 'ms'],
  ['longTasks', 'long tasks', 'ms'], ['script', 'script time', 'ms'], ['layout', 'layout time', 'ms'], ['style', 'style time', 'ms'],
  ['heapMB', 'JS heap', 'MB'], ['nodes', 'DOM nodes', ''], ['scripts', 'script files', ''], ['styles', 'stylesheets', ''],
  ['requests', 'HTTP requests', ''], ['errors', 'page errors', '']];
const fmt = (v, unit) => (v == null ? 'n/a' : unit === 'MB' ? v.toFixed(1) : String(Math.round(v)));

async function main() {
  const copies = [['candidate', appUrl()]];
  if (refAppUrl()) copies.push(['reference', refAppUrl()]);
  const { chromium } = playwright();
  const browser = await chromium.launch();
  const samples = {};
  try {
    for (const screen of SCREENS) {
      samples[screen.id] = Object.fromEntries(copies.map(([name]) => [name, []]));
      for (let run = 0; run < RUNS; run++) {
        const order = run % 2 ? [...copies].reverse() : copies;
        for (const [name, url] of order) samples[screen.id][name].push(await measure(browser, url, screen));
      }
    }
  } finally { await browser.close(); }

  console.log(`Load measurement: ${RUNS} runs per screen and copy, CPU slowdown ${CPU}×, settle ${SETTLE} ms, headless Chromium.`);
  for (const screen of SCREENS) {
    const cols = copies.map(([name]) => name);
    console.log(`\n### ${screen.id}\n\n| Median | ${cols.join(' | ')}${cols.length > 1 ? ' | change' : ''} |\n|---|${cols.map(() => '--:').join('|')}${cols.length > 1 ? '|--:' : ''}|`);
    for (const [key, label, unit] of FIELDS) {
      const vals = cols.map(c => median(samples[screen.id][c].map(s => s[key])));
      const delta = vals.length > 1 && vals[0] != null && vals[1] ? `${vals[0] >= vals[1] ? '+' : ''}${((vals[0] / vals[1] - 1) * 100).toFixed(0)} %` : '';
      console.log(`| ${label}${unit ? ` (${unit})` : ''} | ${vals.map(v => fmt(v, unit)).join(' | ')}${cols.length > 1 ? ` | ${delta}` : ''} |`);
    }
  }
  if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify({ runs: RUNS, cpu: CPU, settle: SETTLE, copies, samples }, null, 2));
}

main().catch(e => { console.error(e); process.exit(1); });
