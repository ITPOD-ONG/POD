/**
 * Browser test runner for the Opus prototype (headless Chromium through Playwright).
 *
 *   node tests/prototype/harness/drive.cjs <plan.cjs> [outdir] [only]
 *
 * A plan exports one run or an array of runs:
 *   { name, url, w = 390, h = 844, dpr = 1, reduced, init, prefix, browser = 'chromium' | 'webkit', touch, mobile,
 *     async run(page, h) }
 * `url` may be a function of the app URL (see env.cjs) so the same plan tests any copy of the prototype.
 * Checks are reported by logging lines that start with "PASS " or "FAIL " (helpers: h.ok / h.check).
 * The process exits with code 1 when any check fails, any run throws or any page error is reported.
 *
 * Recovered from the Phase 5 roleplay sessions (2026-12-09); Phase 7 added the app URL parameter, the
 * summary and the exit code. The helpers (waitState, answer, shot) are unchanged.
 */
const fs = require('fs');
const path = require('path');
const { appUrl, playwright } = require('./env.cjs');

(async () => {
  const planPath = path.resolve(process.argv[2] || '');
  if (!process.argv[2] || !fs.existsSync(planPath)) { console.error('usage: node drive.cjs <plan.cjs> [outdir] [only]'); process.exit(2); }
  const plan = require(planPath);
  const out = path.resolve(process.argv[3] || path.join(__dirname, '..', 'output'));
  fs.mkdirSync(out, { recursive: true });
  const only = process.argv[4];
  const pw = playwright();
  const browsers = {};   // one browser per engine, launched on first use (`browser: 'webkit'` in a run)
  const launch = engine => browsers[engine] || (browsers[engine] = pw[engine].launch().catch(e => ({ unavailable: e.message.split('\n')[0] })));
  const runs = (Array.isArray(plan) ? plan : [plan]).filter(r => !only || only.split(',').includes(r.name));
  const totals = { pass: 0, fail: 0, pageErrors: 0, runErrors: 0, skipped: [] };
  const failures = [];
  console.log(`app: ${appUrl()}`);
  for (const pl of runs) {
    const browser = await launch(pl.browser || 'chromium');
    if (browser.unavailable) {   // an engine that cannot start here is reported, never counted as passed
      totals.skipped.push(`${pl.name} (${pl.browser} could not be launched: ${browser.unavailable})`);
      console.log(`[${pl.name}] SKIPPED: ${pl.browser} could not be launched in this environment (${browser.unavailable})`);
      continue;
    }
    const ctx = await browser.newContext({ viewport: { width: pl.w || 390, height: pl.h || 844 }, deviceScaleFactor: pl.dpr || 1,
      reducedMotion: pl.reduced ? 'reduce' : 'no-preference', hasTouch: pl.touch != null ? pl.touch : (pl.w || 390) < 700, isMobile: !!pl.mobile });
    if (pl.init) await ctx.addInitScript(pl.init);
    const page = await ctx.newPage();
    const errs = [], warns = [];
    page.on('pageerror', e => errs.push('pageerror: ' + e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' | ')));
    page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); if (m.type() === 'warning') warns.push(m.text()); });
    const h = {
      page, out,
      wait: ms => page.waitForTimeout(ms),
      ev: (fn, arg) => page.evaluate(fn, arg),
      st: () => page.evaluate(() => window.PODRP && PODRP.debug.state()),
      log: (...a) => {
        const first = String(a[0]);
        if (first.startsWith('PASS ')) totals.pass++;
        if (first.startsWith('FAIL ')) { totals.fail++; failures.push(`[${pl.name}] ${a.join(' ')}`); }
        console.log('[' + pl.name + ']', ...a);
      },
      ok(name, cond, extra) { h.log((cond ? 'PASS ' : 'FAIL ') + name + (extra != null && extra !== '' ? '  [' + extra + ']' : '')); return !!cond; },
      async shot(name, sel, pad = 0) {
        let clip;
        if (sel) { const b = await page.locator(sel).first().boundingBox(); if (b) clip = { x: Math.max(0, b.x - pad), y: Math.max(0, b.y - pad), width: b.width + pad * 2, height: b.height + pad * 2 }; }
        const pre = pl.prefix != null ? pl.prefix : pl.name;
        await page.screenshot({ path: path.join(out, (pre ? pre + '-' : '') + name + '.png'), clip });
      },
      async waitState(states, ms = 30000) {
        const want = [].concat(states), t0 = Date.now();
        while (Date.now() - t0 < ms) {
          const s = await page.evaluate(() => window.PODRP && PODRP.debug.state().state);
          if (want.includes(s)) return s;
          await page.waitForTimeout(40);
        }
        const s = await h.st(); throw new Error('timeout waiting ' + want + ' — now ' + JSON.stringify(s && { state: s.state, step: s.step, log: s.log.slice(-8) }));
      },
      async answer(id, until = ['awaiting', 'retry', 'completed']) {
        await page.evaluate(i => PODRP.debug.choose(i) !== false, id);
        await page.waitForTimeout(60);
        return h.waitState(until);
      }
    };
    const url = typeof pl.url === 'function' ? pl.url(appUrl()) : pl.url;
    await page.goto(url);
    try { await pl.run(page, h); } catch (e) { totals.runErrors++; failures.push(`[${pl.name}] RUN ERROR ${e.message}`); console.log('[' + pl.name + '] RUN ERROR', e.message); }
    totals.pageErrors += errs.length;
    if (errs.length) failures.push(...errs.slice(0, 10).map(e => `[${pl.name}] ${e}`));
    console.log('[' + pl.name + ']', errs.length ? 'ERRORS:\n  ' + errs.slice(0, 10).join('\n  ') : 'no page errors', warns.length ? '\n  WARN: ' + warns.slice(0, 6).join(' | ') : '');
    await ctx.close();
  }
  for (const b of Object.values(browsers)) { const x = await b; if (!x.unavailable) await x.close(); }
  const bad = totals.fail + totals.pageErrors + totals.runErrors;
  console.log(`SUMMARY ${path.basename(planPath)}: ${totals.pass} passed, ${totals.fail} failed, ${totals.pageErrors} page errors, ${totals.runErrors} run errors` +
    (totals.skipped.length ? `, ${totals.skipped.length} run(s) SKIPPED:\n  ${totals.skipped.join('\n  ')}` : ''));
  if (bad) { console.log('FAILURES:\n  ' + failures.join('\n  ')); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
