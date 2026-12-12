/**
 * A/B equivalence check: drives the reference copy and the candidate copy of the prototype through the same
 * scenarios and compares what they render.
 *
 *   POD_REF_APP=<reference index.html URL> POD_APP=<candidate index.html URL> node tests/prototype/equivalence/compare.cjs [options]
 *
 * Options:
 *   --only a,b      run only these scenarios
 *   --no-pixels     skip the screenshot comparison
 *   --out <dir>     where differing screenshots are written (default tests/prototype/output/equivalence)
 *   --self          compare the reference with itself (measures how deterministic a scenario is)
 *
 * For every scenario it compares, in this order:
 *   1. markup    #app and #pod-overlay innerHTML, html/body classes, document language, scroll position
 *   2. geometry  rounded bounding boxes of checkpoints, plaques, number badges, chests, reactions, HUD, dock, marker
 *   3. pixels    a viewport screenshot with CSS animations frozen (Playwright `animations: 'disabled'`)
 * A scenario passes only if all three match exactly. The only normalizations are VOLATILE (time-driven roleplay
 * attributes, each entry says why) and RELOCATION (the folder of the logo, when the two copies use different folder
 * layouts), both below. Every logo must also have loaded on both sides. When markup and geometry match but pixels do not, both sides
 * are captured again (PIXEL_RETRIES): a pass on a later attempt is printed with the first attempt's numbers. In a
 * roleplay scene, a capture that caught a rig mid-blink is taken again the same way (BLINK_RETRIES).
 * Exit code 1 on any difference.
 */
const fs = require('fs');
const path = require('path');
const { appUrl, refAppUrl, playwright } = require('../harness/env.cjs');
const SCENARIOS = require('./scenarios.cjs');

const args = process.argv.slice(2);
const opt = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const only = opt('--only'), pixels = !args.includes('--no-pixels'), self = args.includes('--self');
const out = path.resolve(opt('--out') || path.join(__dirname, '..', 'output', 'equivalence'));

const GEOMETRY = ['.w-world .cp', '.w-world .cp-label', '.w-world .cp-num', '.w-world .w-spot', '.w-world .w-react', '.w-world .a-top button',
  '.w-world .a-top .chip', '.w-world .a-bottom .nav-item', '.w-world .pod-marker', '.w-world .w-mapcard', '.w-world .a-side', '.w-world .a-rail',
  '#pod-overlay .pod-sheet', '#pod-overlay .pod-lesson', '#pod-overlay button', '.rp-root button', '.w-worlds button'];

/**
 * Time-driven markup that legitimately differs between two loads of the *same* build; removed before comparing.
 * Only roleplay scenes (`volatile: true`) need this: the scene clock rewrites rig bones, props and plants every frame
 * (breathing, sway, leaves) and blinks/mouth shapes use random timing, so these attribute values depend on the exact
 * frame captured. Element structure, order, classes, ids, text and all other attributes are still compared exactly.
 * Blinks are not normalized here (that would hide a real eye-state difference): see BLINK_RETRIES.
 * TODO (Phase 7 Batch E): replace this with a frozen, seeded clock so roleplay frames compare exactly.
 */
const VOLATILE = [
  { re: /\stransform="[^"]*"/g, to: '', why: 'per-frame rig, prop and plant transforms' },
  { re: /\sstyle="[^"]*"/g, to: '', why: 'inline styles written by the scene clock' },
  { re: /\sdata-mouth="[^"]*"/g, to: '', why: 'mouth shape (random timing while talking)' }
];
/** Extra captures allowed when only pixels differ (markup and geometry identical). See the comment in the main loop.
 *  POD_EQ_PIXEL_RETRIES=0 turns retries off, to measure how noisy a scenario really is. */
const PIXEL_RETRIES = process.env.POD_EQ_PIXEL_RETRIES != null ? +process.env.POD_EQ_PIXEL_RETRIES : 2;
/**
 * RELOCATION (Phase 7.1). The logo is the one relative URL the page writes into its markup: the shared core builds it
 * from <html data-brand>, or without that attribute from its default "../../assets/brand/" (the Design Lab layout).
 * The consolidated prototype (prototype/index.html) sets data-brand="assets/brand/", so a reference copy in the Design
 * Lab layout names the same files through another folder. When the two copies' logos come from different folders, the
 * candidate's folder is written as the reference's before the markup is compared, and the result line says so. Nothing
 * else is rewritten. Each logo must have loaded on its side, and the pixels are still compared.
 */
const brandFolder = snap => { const b = (snap.brand || [])[0]; return b ? b.src.replace(/[^/]*$/, '') : null; };
const relocation = (A, B) => { const from = brandFolder(B.snap), to = brandFolder(A.snap); return from && to && from !== to ? { from, to } : null; };
const relocate = (html, r) => (html == null || !r ? html : html.split(`src="${r.from}`).join(`src="${r.to}`));
const normalize = (html, scenario) => (html == null ? null : scenario.volatile ? VOLATILE.reduce((s, v) => s.replace(v.re, v.to), html) : html);
/**
 * Blinks: every roleplay rig closes its eyes for 120 ms at random moments (roleplay/rp-rig.js, `blinkAt`), so a
 * capture can catch one rig mid-blink (data-eyes="closed" on one side only). When that is the only markup difference,
 * both sides are captured again on fresh pages, at most BLINK_RETRIES times. A real eye-state difference persists
 * through every attempt and still fails; a recovered attempt is reported, not hidden.
 * POD_EQ_BLINK_RETRIES=0 turns retries off, to measure how often a capture catches a blink.
 */
const BLINK_RETRIES = process.env.POD_EQ_BLINK_RETRIES != null ? +process.env.POD_EQ_BLINK_RETRIES : 3;
function blinkOnly(a, b) {
  if (a == null || b == null || a === b) return false;
  const strip = s => s.replace(/\sdata-eyes="[^"]*"/g, '');
  if (strip(a) !== strip(b)) return false;
  const eyes = s => [...s.matchAll(/\sdata-eyes="([^"]*)"/g)].map(m => m[1]);
  const ea = eyes(a), eb = eyes(b);
  return ea.length === eb.length && ea.every((v, i) => v === eb[i] || v === 'closed' || eb[i] === 'closed');
}

async function capture(browser, base, sc) {
  const ctx = await browser.newContext({ viewport: { width: sc.w || 390, height: sc.h || 844 }, deviceScaleFactor: 1,
    reducedMotion: sc.reduced ? 'reduce' : 'no-preference', hasTouch: (sc.w || 390) < 700 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  // Scenario option `still`: selectors whose infinite CSS animations are switched off before the page loads (both
  // sides alike). The screenshot freeze would cancel them anyway; doing it up front removes a paint race (see scenarios.cjs).
  if (sc.still) await page.addInitScript(css => document.addEventListener('DOMContentLoaded', () => {
    const s = document.createElement('style'); s.dataset.equivalence = 'still'; s.textContent = css; document.head.appendChild(s);
  }), sc.still.map(sel => `${sel} { animation: none !important; }`).join('\n'));
  await page.goto(base + (sc.query || ''));
  await page.waitForTimeout(sc.settle || 2600);
  if (sc.steps) { try { await sc.steps(page); } catch (e) { errors.push('scenario step failed: ' + e.message.split('\n')[0]); } }
  const snap = await page.evaluate(sels => {
    const ov = document.getElementById('pod-overlay');
    const boxes = {};
    for (const s of sels) boxes[s] = [...document.querySelectorAll(s)].filter(e => e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(v => Math.round(v * 2) / 2).join(','); });
    return { app: (document.getElementById('app') || {}).innerHTML || null, overlay: ov && !ov.hidden ? ov.innerHTML : null, boxes,
      htmlClass: document.documentElement.className, bodyClass: document.body.className, lang: document.documentElement.lang,
      scroll: [Math.round(scrollX), Math.round(scrollY)], docH: document.documentElement.scrollHeight,
      brand: [...document.querySelectorAll('img.brand-icon, img.brand-logo')].map(i => ({ src: i.getAttribute('src'), loaded: i.complete && i.naturalWidth > 0 })) };
  }, GEOMETRY);
  const png = pixels && !sc.noPixels ? await page.screenshot({ animations: 'disabled', caret: 'hide' }) : null;
  await ctx.close();
  return { snap, png, errors };
}

function firstDiff(a, b) {
  let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const from = Math.max(0, i - 160);
  return { at: i, ref: a.slice(from, i + 200), cand: b.slice(from, i + 200) };
}

async function pixelDiff(browser, a, b) {
  if (a.equals(b)) return { equal: true, pixels: 0 };
  const page = await browser.newPage();
  const r = await page.evaluate(async ([x, y]) => {
    const load = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
    const [ia, ib] = await Promise.all([load(x), load(y)]);
    if (ia.width !== ib.width || ia.height !== ib.height) return { size: [ia.width, ia.height, ib.width, ib.height] };
    const c = n => { const cv = document.createElement('canvas'); cv.width = ia.width; cv.height = ia.height; const g = cv.getContext('2d'); g.drawImage(n, 0, 0); return g.getImageData(0, 0, ia.width, ia.height).data; };
    const da = c(ia), db = c(ib); let n = 0, max = 0;
    for (let k = 0; k < da.length; k += 4) { const d = Math.max(Math.abs(da[k] - db[k]), Math.abs(da[k + 1] - db[k + 1]), Math.abs(da[k + 2] - db[k + 2]), Math.abs(da[k + 3] - db[k + 3])); if (d) { n++; if (d > max) max = d; } }
    return { pixels: n, max, total: da.length / 4 };
  }, ['data:image/png;base64,' + a.toString('base64'), 'data:image/png;base64,' + b.toString('base64')]);
  await page.close();
  return { equal: r.pixels === 0 && !r.size, ...r };
}

(async () => {
  const ref = refAppUrl(), cand = self ? ref : appUrl();
  if (!ref) { console.error('Set POD_REF_APP to the reference index.html URL (and POD_APP to the candidate).'); process.exit(2); }
  console.log(`reference: ${ref}\ncandidate: ${cand}${self ? ' (self-comparison)' : ''}`);
  fs.mkdirSync(out, { recursive: true });
  const { chromium } = playwright();
  const browser = await chromium.launch();
  const list = SCENARIOS.filter(s => !only || only.split(',').includes(s.name));
  let failed = 0;
  for (const sc of list) {
    let A = await capture(browser, ref, sc), B = await capture(browser, cand, sc), blinkNote = '';
    const blinked = () => sc.volatile && ['app', 'overlay'].some(k => blinkOnly(normalize(A.snap[k], sc), normalize(relocate(B.snap[k], relocation(A, B)), sc)));
    for (let attempt = 1; attempt <= BLINK_RETRIES && blinked(); attempt++) {
      A = await capture(browser, ref, sc); B = await capture(browser, cand, sc);
      blinkNote = `, eyes matched on attempt ${attempt + 1} (an earlier capture caught a blink)`;
    }
    const problems = [];
    if (A.errors.length) problems.push('reference page errors: ' + A.errors.join(' | '));
    if (B.errors.length) problems.push('candidate page errors: ' + B.errors.join(' | '));
    const moved = relocation(A, B);
    for (const [side, S] of [['reference', A], ['candidate', B]]) {
      const missing = (S.snap.brand || []).filter(b => !b.loaded).map(b => b.src);
      if (missing.length) problems.push(`${side} logo did not load: ${missing.join(', ')}`);
    }
    const logoNames = S => JSON.stringify((S.snap.brand || []).map(b => b.src.replace(/^.*\//, '')));
    if (logoNames(A) !== logoNames(B)) problems.push(`logos: ${logoNames(A)} vs ${logoNames(B)}`);
    for (const k of ['app', 'overlay']) {
      const a = normalize(A.snap[k], sc), b = normalize(relocate(B.snap[k], moved), sc);
      if (a !== b) { const d = firstDiff(a || '', b || ''); problems.push(`${k} markup differs at char ${d.at}\n      ref : …${d.ref}…\n      cand: …${d.cand}…`); }
    }
    for (const k of ['htmlClass', 'bodyClass', 'lang', 'scroll', 'docH']) if (JSON.stringify(A.snap[k]) !== JSON.stringify(B.snap[k])) problems.push(`${k}: ${JSON.stringify(A.snap[k])} vs ${JSON.stringify(B.snap[k])}`);
    for (const s of GEOMETRY) if (JSON.stringify(A.snap.boxes[s]) !== JSON.stringify(B.snap.boxes[s])) problems.push(`geometry ${s}: ${(A.snap.boxes[s] || []).length} vs ${(B.snap.boxes[s] || []).length} boxes, first difference ${JSON.stringify((A.snap.boxes[s] || []).find((x, i) => x !== (B.snap.boxes[s] || [])[i]))} → ${JSON.stringify((B.snap.boxes[s] || []).find((x, i) => x !== (A.snap.boxes[s] || [])[i]))}`);
    let px = null, note = '';
    if (A.png && B.png) {
      let pa = A.png, pb = B.png;
      px = await pixelDiff(browser, pa, pb);
      // Pixel-only noise: when markup and geometry already match, both sides are captured again on fresh pages (at most
      // PIXEL_RETRIES times). Some scenes have rasterization noise in infinite CSS animations (for example the water
      // dashes and pennants of the finished bridge card): the reference compared with itself shows the same few pixels.
      // A real difference persists through every attempt and still fails; a recovered attempt is reported, not hidden.
      const first = px;
      for (let attempt = 1; !px.equal && !problems.length && attempt <= PIXEL_RETRIES; attempt++) {
        const A2 = await capture(browser, ref, sc), B2 = await capture(browser, cand, sc);
        if (!A2.png || !B2.png) break;
        pa = A2.png; pb = B2.png;
        px = await pixelDiff(browser, pa, pb);
        if (px.equal) note = `, pixels identical on attempt ${attempt + 1} (attempt 1: ${first.pixels} px differed, max delta ${first.max}: rendering noise)`;
      }
      if (!px.equal) {
        problems.push(`pixels: ${px.size ? 'size ' + px.size : `${px.pixels} of ${px.total} pixels differ (max channel delta ${px.max})`}`);
        fs.writeFileSync(path.join(out, `${sc.name}-ref.png`), pa); fs.writeFileSync(path.join(out, `${sc.name}-cand.png`), pb);
      }
    }
    const markupLen = (A.snap.app || '').length + (A.snap.overlay || '').length;
    if (problems.length) { failed++; console.log(`DIFF ${sc.name}\n  - ${problems.join('\n  - ')}`); }
    else console.log(`SAME ${sc.name}  (markup ${markupLen} chars${sc.volatile ? ', roleplay rig motion normalized' : ''}${moved ? `, logo folder ${moved.from} read as ${moved.to}` : ''}${blinkNote}, ${Object.values(A.snap.boxes).reduce((n, b) => n + b.length, 0)} boxes${px ? (note || ', pixels identical') : ''})`);
  }
  await browser.close();
  console.log(`SUMMARY equivalence: ${list.length - failed} same, ${failed} different (of ${list.length} scenarios)`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
