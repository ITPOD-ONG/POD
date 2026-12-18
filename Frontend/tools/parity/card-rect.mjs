import { createRequire } from 'node:module';
import { REFERENCE } from './paths.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const b = await chromium.launch();
for (const base of [REFERENCE, 'http://localhost:4301/map']) {
  const p = await b.newPage({ viewport: { width: 390, height: 900 }, reducedMotion: 'reduce' });
  await p.goto(`${base}?world=ro0&done=3&noscroll&time=day&wx=sunny&season=spring`);
  await p.locator('.a-main .w-mapcard').waitFor();
  console.log(
    JSON.stringify(
      await p.evaluate(() => {
        const r = (s) => {
          const x = document.querySelector(s).getBoundingClientRect();
          return [x.left, x.top, x.width, x.height];
        };
        return {
          card: r('.a-main .w-mapcard'),
          map: r('.a-main .w-mapcard .map'),
          svg: r('.a-main .w-mapcard svg.map-art'),
        };
      }),
    ),
  );
}
await b.close();
