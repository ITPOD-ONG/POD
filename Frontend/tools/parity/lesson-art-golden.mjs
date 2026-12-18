// Captures Frontend/src/app/features/map/art/testing/lesson-art.golden.json from the read-only prototype export: the
// checkpoint art (features/checkpoints.js), the nameplate plaques (features/nameplates.js plateSVG), the region medals
// and the bridge card's picture (ui/progress-cards.js). Run with node.
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { FRONTEND, REFERENCE } from './paths.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const out = FRONTEND + '/src/app/features/map/art/testing/lesson-art.golden.json';
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(REFERENCE + '?world=ro0&noscroll');
await page.waitForSelector('.w-world');
const golden = await page.evaluate(() => {
  const g = {};
  const LESSONS = [
    ['l1', 1],
    ['l2', 2],
    ['l3', 3],
    ['l4', 4],
    ['l5', 5],
    ['l6', 6],
    ['p1', 7, 'podium'],
    ['l7', 7],
    ['l8', 8],
  ];
  for (const tier of [null, 'bronze', 'silver', 'gold']) {
    const cp = PODBOOK.require('features/checkpoints').create({ core: () => ({ S: { tier } }) });
    for (const [id, n, kind] of LESSONS) {
      if (tier && !kind) continue;
      const l = kind ? { id, n, kind } : { id, n };
      for (const st of ['done', 'current', 'locked']) {
        g[`checkpoint:${id}:${st}:${tier}`] = {
          input: { key: id, number: n, podium: !!kind, st, tier },
          out: cp.checkpoint(l, st),
        };
        g[`base:${id}:${st}:${tier}`] = {
          input: { key: id, number: n, podium: !!kind, st, tier },
          out: cp.checkpointBase(l, st),
        };
      }
    }
  }
  const { plateSVG } = PODBOOK.require('features/nameplates');
  for (const [key, w, h] of [
    ['l1d', 149, 47],
    ['l4c', 171, 50],
    ['p1l', 138, 50],
    ['l6l', 132, 47],
    ['l8c', 157, 53],
  ])
    for (const st of ['done', 'current', 'locked'])
      for (const side of ['r', 'l', 'b', 't'])
        for (const pod of [false, true])
          g[`plate:${key}:${w}x${h}:${st}:${side}:${pod}`] = {
            input: { key, w, h, st, side, pod },
            out: plateSVG(key, w, h, st, side, pod),
          };
  const { regionMedal } = PODBOOK.require('ui/progress-cards');
  for (const st of ['done', 'now', 'locked', 'future'])
    g[`medal:${st}`] = { input: st, out: regionMedal(st) };
  for (const [built, fresh] of [
    [0, []],
    [4, []],
    [7, [4, 5, 6]],
    [11, [10]],
    [12, [9, 10, 11]],
    [12, []],
    [3, [0, 1, 2, 3]],
  ]) {
    const W = { bridge: { built, daily: 0, lessons: 0 }, fresh: { planks: fresh }, R: {} };
    const cards = PODBOOK.require('ui/progress-cards').create({
      core: () => ({ t: (k, ...a) => k + a.join(','), esc: (s) => String(s), S: { streak: 0 } }),
      W,
      icon: () => '',
    });
    const html = cards.bridgeCard(),
      m = html.match(/<svg class="w-bridgesvg"[^>]*>([\s\S]*)<\/svg>/);
    g[`bridge:${built}:${fresh.join(',')}`] = { input: { built, fresh }, out: m[1] };
  }
  const { chestArt } = PODBOOK.require('features/treasure');
  for (const kind of [null, 'words', 'culture', 'dialog', 'cosmetic'])
    for (const opening of [false, true])
      for (const wet of [false, true])
        g[`chest:${kind}:${opening}:${wet}`] = {
          input: { kind, opening, wet },
          out: chestArt(kind, opening, wet),
        };
  return g;
});
writeFileSync(out, JSON.stringify(golden, null, 2) + '\n');
console.log('captured', Object.keys(golden).length);
await browser.close();
