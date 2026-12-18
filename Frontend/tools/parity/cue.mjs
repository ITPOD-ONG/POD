import { createRequire } from 'node:module';
import { REFERENCE } from './paths.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const b = await chromium.launch();
for (const [q, clock] of [
  ['done=3&time=dusk&wx=sunny', '2026-04-15T10:30:00'],
  ['done=3&time=dusk&wx=sunny', '2026-10-15T10:30:00'],
]) {
  const p = await b.newPage({ timezoneId: 'Europe/Bucharest' });
  await p.clock.setFixedTime(clock);
  await p.goto(REFERENCE + '?world=ro0&noscroll&' + q);
  await p.waitForSelector('.w-hello');
  console.log(
    await p.evaluate(() => {
      const i = document.querySelector('.w-pcue');
      return i ? i.outerHTML : 'none';
    }),
  );
}
await b.close();
