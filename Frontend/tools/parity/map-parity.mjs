// Usage: node map-parity.mjs [filter] — compares /map (localhost:4300) with the read-only prototype export, scenario
// by scenario: a normalized DOM of each compared region, document side effects, box geometry and viewport pixels.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { OUT, REFERENCE } from './paths.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const REF = REFERENCE;
const NEW = process.env.NEW_URL || 'http://localhost:4300/map';
const OUT_DIR = process.env.OUT_DIR || OUT + '/map-out';
mkdirSync(OUT_DIR, { recursive: true });
const filter = process.argv[2] || '';

const W = 'world=ro0&done=3&time=day&wx=sunny&noscroll';
const WORLD_REGIONS = [
  '.a-top',
  '.a-side',
  '.a-main',
  '.a-rail .a-goal',
  '.a-bottom',
  '#pod-overlay',
  '.pod-toast',
];
const TAB_REGIONS = WORLD_REGIONS;
const tab = (v, desk) => [
  `${desk ? '.a-sidenav' : '.a-bottom'} [data-action="tab"][data-v="${v}"]`,
];
const S = [];
for (const [width, desk] of [
  [390, false],
  [1280, true],
]) {
  S.push({
    name: `worlds-${width}`,
    q: '',
    width,
    regions: ['.w-worlds', '#pod-overlay', '.pod-toast'],
    pixels: true,
  });
  S.push({ name: `worlds-ro-${width}`, q: 'lang=ro', width, regions: ['.w-worlds'], pixels: true });
  S.push({
    name: `learn-${width}`,
    q: W,
    width,
    regions: [
      '.a-top',
      '.a-side',
      '.a-rail .a-goal',
      '.a-bottom',
      '.a-main .w-worldbtn',
      '.a-main .a-level',
      '.a-main .a-today',
      '.a-main .a-note',
    ],
    pixels: false,
  });
  for (const v of ['practice', 'opps', 'profile']) {
    S.push({
      name: `tab-${v}-${width}`,
      q: W,
      width,
      clicks: tab(v, desk),
      regions: TAB_REGIONS,
      pixels: true,
    });
    S.push({
      name: `tab-${v}-ro-${width}`,
      q: W + '&lang=ro',
      width,
      clicks: tab(v, desk),
      regions: TAB_REGIONS,
      pixels: !desk,
    });
  }
  S.push({
    name: `profile-done0-${width}`,
    q: 'world=ro0&done=0&noscroll',
    width,
    clicks: tab('profile', desk),
    regions: TAB_REGIONS,
    pixels: true,
  });
  S.push({
    name: `profile-done9-calm-${width}`,
    q: 'world=ro0&done=9&calm&noscroll',
    width,
    clicks: tab('profile', desk),
    regions: TAB_REGIONS,
    pixels: true,
  });
  S.push({
    name: `profile-stage-town-${width}`,
    q: 'world=ro0&stage=town&noscroll',
    width,
    clicks: tab('profile', desk),
    regions: TAB_REGIONS,
    pixels: false,
  });
  // Actions: language switch from the header, calm switch, an outfit, the concept toast, back to the worlds and in again.
  S.push({
    name: `act-lang-${width}`,
    q: W,
    width,
    clicks: [
      ...tab('practice', desk),
      `${desk ? '.a-side' : '.a-top'} [data-action="lang"][data-v="ro"]`,
    ],
    regions: TAB_REGIONS,
    pixels: false,
  });
  S.push({
    name: `act-calm-${width}`,
    q: W,
    width,
    clicks: [...tab('profile', desk), '[data-action="calm"]'],
    regions: TAB_REGIONS,
    pixels: false,
    toast: true,
  });
  S.push({
    name: `act-outfit-${width}`,
    q: W,
    width,
    clicks: [...tab('profile', desk), '[data-action="outfit"][data-v="doctor"]'],
    regions: TAB_REGIONS,
    pixels: false,
  });
  S.push({
    name: `act-concept-${width}`,
    q: W,
    width,
    clicks: [...tab('practice', desk), '[data-action="concept"]'],
    regions: TAB_REGIONS,
    pixels: false,
    toast: true,
  });
  S.push({
    name: `act-worlds-${width}`,
    q: W,
    width,
    clicks: [...tab('opps', desk), '[data-action="worlds"]'],
    regions: ['.w-worlds'],
    pixels: false,
  });
  S.push({
    name: `act-enter-${width}`,
    q: '',
    width,
    clicks: ['[data-action="enter"]', ...tab('profile', desk)],
    regions: TAB_REGIONS,
    pixels: false,
  });
}

// Runs in the page: the region's markup with Angular's traces removed and generated ids renumbered.
function snapshot(regions) {
  const out = [];
  const ser = (node, depth, lines) => {
    if (node.nodeType === 3) {
      if (!/^\s*$/.test(node.data)) lines.push('  '.repeat(depth) + JSON.stringify(node.data));
      return;
    }
    if (node.nodeType !== 1) return;
    const tag = node.tagName.toLowerCase();
    if (tag.startsWith('pod-')) {
      for (const c of node.childNodes) ser(c, depth, lines);
      return;
    }
    const attrs = [...node.attributes]
      .filter((a) => !/^(_ng|ng-|pod-)/.test(a.name))
      .map((a) => {
        let v = a.value;
        if (a.name === 'class') v = v.split(/\s+/).filter(Boolean).sort().join(' ');
        if (a.name === 'style')
          v = v
            .split(';')
            .map((d) => d.trim())
            .filter(Boolean)
            .map((d) => d.replace(/\s*:\s*/, ':'))
            .sort()
            .join(';');
        if (a.name === 'src' || a.name === 'href') v = v.replace(/^.*?(assets\/)/, '$1');
        return `${a.name}=${JSON.stringify(v)}`;
      })
      .sort();
    lines.push('  '.repeat(depth) + `<${tag}${attrs.length ? ' ' + attrs.join(' ') : ''}>`);
    if (tag === 'svg' || node.namespaceURI === 'http://www.w3.org/2000/svg') {
      lines.push('  '.repeat(depth + 1) + node.innerHTML.replace(/\s+/g, ' '));
      return;
    }
    for (const c of node.childNodes) ser(c, depth + 1, lines);
  };
  for (const sel of regions) {
    const els = [...document.querySelectorAll(sel)];
    out.push(`### ${sel} (${els.length})`);
    for (const el of els) ser(el, 0, out);
  }
  const seen = {};
  const text = out.join('\n').replace(/\b(dg|ab|uid|pg)(\d+)(?!\d)/g, (m, p, n) => {
    seen[p] ??= new Map();
    if (!seen[p].has(n)) seen[p].set(n, seen[p].size + 1);
    return `${p}#${seen[p].get(n)}`;
  });
  const html = document.documentElement,
    body = document.body;
  const docState = [
    `lang=${html.lang}`,
    `html=${[...html.classList]
      .filter((c) => c !== 'pod-map')
      .sort()
      .join(' ')}`,
    `body=${[...body.classList].sort().join(' ')}`,
    `title=${document.title}`,
    `theme=${document.querySelector('meta[name="theme-color"]')?.content}`,
    `focus=${document.activeElement === body ? 'body' : document.activeElement?.tagName + '#' + document.activeElement?.id + '.' + document.activeElement?.className}`,
    `scrollY=${Math.round(scrollY)} docH=${document.documentElement.scrollHeight}`,
  ].join('\n');
  return docState + '\n' + text;
}
function boxes() {
  const sel = [
    '.a-top',
    '.a-side',
    '.a-main',
    '.a-rail',
    '.a-bottom',
    '.a-goal',
    '.w-worldbtn',
    '.panel',
    '.a-card',
    '.nav-item',
    '.g-meter',
    '.w-lang',
    '.w-soundbtn',
    '.w-worlds',
    '.w-wcard',
    'h1',
    '.btn',
  ];
  return sel
    .map(
      (s) =>
        `${s}: ` +
        [...document.querySelectorAll(s)]
          .map((e) => {
            const r = e.getBoundingClientRect();
            return [r.x, r.y, r.width, r.height].map((n) => Math.round(n)).join(',');
          })
          .join(' | '),
    )
    .join('\n');
}

const browser = await chromium.launch();
async function run(url, sc, label) {
  const page = await browser.newPage({
    viewport: { width: sc.width, height: 844 },
    deviceScaleFactor: 1,
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto(url + (sc.q ? `?${sc.q}` : ''));
  await page.waitForSelector('.w-world, .w-worlds');
  for (const c of sc.clicks || []) {
    await page.locator(c).filter({ visible: true }).first().click();
    await page.waitForTimeout(60);
  }
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(
    () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
  );
  await page.waitForTimeout(sc.toast ? 100 : 400);
  await page.mouse.move(0, 0);
  const dom = await page.evaluate(snapshot, sc.regions);
  const geo = await page.evaluate(boxes);
  let png = null;
  if (sc.pixels) png = await page.screenshot({ animations: 'disabled', caret: 'hide' });
  await page.close();
  return { dom: dom + '\n--- errors\n' + errors.join('\n'), geo, png };
}

async function pixelDiff(a, b) {
  const page = await browser.newPage();
  const r = await page.evaluate(
    async ([x, y]) => {
      const load = async (b64) => {
        const i = new Image();
        i.src = `data:image/png;base64,${b64}`;
        await i.decode();
        const c = new OffscreenCanvas(i.width, i.height);
        const g = c.getContext('2d');
        g.drawImage(i, 0, 0);
        return { w: i.width, h: i.height, d: g.getImageData(0, 0, i.width, i.height).data };
      };
      const A = await load(x),
        B = await load(y);
      if (A.w !== B.w || A.h !== B.h) return { size: `${A.w}x${A.h} vs ${B.w}x${B.h}` };
      let n = 0;
      let minY = Infinity,
        maxY = -1,
        minX = Infinity,
        maxX = -1;
      for (let i = 0; i < A.d.length; i += 4)
        if (A.d[i] !== B.d[i] || A.d[i + 1] !== B.d[i + 1] || A.d[i + 2] !== B.d[i + 2]) {
          n++;
          const yy = Math.floor(i / 4 / A.w),
            xx = (i / 4) % A.w;
          minY = Math.min(minY, yy);
          maxY = Math.max(maxY, yy);
          minX = Math.min(minX, xx);
          maxX = Math.max(maxX, xx);
        }
      return { n, total: A.w * A.h, rows: n ? `${minY}-${maxY}, cols ${minX}-${maxX}` : '' };
    },
    [a.toString('base64'), b.toString('base64')],
  );
  await page.close();
  return r;
}

const summary = [];
for (const sc of S.filter((s) => s.name.includes(filter))) {
  const ref = await run(REF, sc, 'ref');
  const neu = await run(NEW, sc, 'new');
  writeFileSync(`${OUT_DIR}/${sc.name}.ref.txt`, ref.dom);
  writeFileSync(`${OUT_DIR}/${sc.name}.new.txt`, neu.dom);
  writeFileSync(`${OUT_DIR}/${sc.name}.ref.geo`, ref.geo);
  writeFileSync(`${OUT_DIR}/${sc.name}.new.geo`, neu.geo);
  const same = ref.dom === neu.dom,
    sameGeo = ref.geo === neu.geo;
  let px = '';
  if (ref.png && neu.png) {
    writeFileSync(`${OUT_DIR}/${sc.name}.ref.png`, ref.png);
    writeFileSync(`${OUT_DIR}/${sc.name}.new.png`, neu.png);
    const d = await pixelDiff(ref.png, neu.png);
    px = d.size ? `size ${d.size}` : d.n ? `${d.n} px differ (rows ${d.rows})` : 'pixels identical';
  }
  summary.push(
    `${sc.name}: dom ${same ? 'same' : 'DIFF'} · geometry ${sameGeo ? 'same' : 'DIFF'}${px ? ' · ' + px : ''}`,
  );
  console.log(summary.at(-1));
}
await browser.close();
writeFileSync(`${OUT_DIR}/summary.txt`, summary.join('\n'));
