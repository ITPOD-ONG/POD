// Full-markup diff of the map card (picture + layers) between the reference export and /map, for one scenario.
// Usage: node --experimental-strip-types scene-diff.mjs <scenario-name-regex> [newBase]
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { MAP_SCENARIOS, MAP_TIMEZONE } from '../../e2e/map/scenarios.ts';
import { OUT, REFERENCE } from './paths.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const REF = REFERENCE;
const NEW = process.argv[3] || 'http://localhost:4300/map';
const only = new RegExp(process.argv[2] || '^map-');
const out = OUT + '/scene';
mkdirSync(out, { recursive: true });
const grab = () => {
  const seen = {};
  const ids = (s) =>
    s.replace(/\b(dg|ab|uid|pg)(\d+)(?!\d)/g, (_m, p, n) => {
      const map = (seen[p] ??= new Map());
      if (!map.has(n)) map.set(n, map.size + 1);
      return `${p}#${map.get(n)}`;
    });
  const map = document.querySelector('.w-mapcard > .map');
  if (!map) return { art: 'NO MAP', layers: '' };
  const art = map.querySelector('svg.map-art')?.innerHTML ?? '';
  const layers = [...map.children]
    .filter((e) => !e.matches('svg.map-art, .map-nodes, .pod-marker, .w-spots'))
    .map((e) => e.outerHTML)
    .join('\n');
  return {
    art: ids(art).replace(/ is-idle(?=")/g, ''),
    layers: ids(layers).replace(/<!--[\s\S]*?-->/g, ''),
  };
};
const browser = await chromium.launch();
async function capture(base, sc) {
  const page = await browser.newPage({
    viewport: { width: sc.width ?? 390, height: 844 },
    timezoneId: MAP_TIMEZONE,
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  if (sc.clock) await page.clock.setFixedTime(sc.clock);
  if (sc.storage)
    await page.addInitScript((entries) => {
      for (const [k, v] of Object.entries(entries)) localStorage.setItem(k, v);
    }, sc.storage);
  await page.goto(base + (sc.query ? `?${sc.query}` : ''));
  await page.waitForSelector('.w-world, .w-worlds');
  for (const c of sc.clicks ?? []) await page.locator(c).first().click();
  await page.waitForTimeout(400);
  const r = await page.evaluate(grab);
  await page.close();
  return { ...r, errors };
}
for (const sc of MAP_SCENARIOS.filter((s) => only.test(s.name))) {
  const a = await capture(REF, sc),
    b = await capture(NEW, sc);
  for (const k of ['art', 'layers']) {
    const x = a[k],
      y = b[k];
    if (x === y) {
      console.log(sc.name, k, 'same', x.length);
      continue;
    }
    let i = 0;
    while (i < x.length && x[i] === y[i]) i++;
    console.log(sc.name, k, 'DIFF at', i, 'of', x.length, '/', y.length);
    console.log('  ref:', JSON.stringify(x.slice(Math.max(0, i - 120), i + 200)));
    console.log('  new:', JSON.stringify(y.slice(Math.max(0, i - 120), i + 200)));
    writeFileSync(`${out}/${sc.name}.${k}.ref.txt`, x.replace(/></g, '>\n<'));
    writeFileSync(`${out}/${sc.name}.${k}.new.txt`, y.replace(/></g, '>\n<'));
  }
  if (a.errors.length || b.errors.length) console.log('  errors', a.errors, b.errors);
}
await browser.close();
