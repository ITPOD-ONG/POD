import { createRequire } from 'node:module';
import { REFERENCE } from './paths.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const browser = await chromium.launch();
for (const base of [REFERENCE, 'http://localhost:4301/map']) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(base + '?world=ro0&done=3&time=day&wx=sunny&noscroll');
  await page.waitForSelector('.w-mapcard');
  await page.waitForTimeout(500);
  const a = await page.evaluate(() => ({
    top: Math.round(document.querySelector('.w-mapcard').getBoundingClientRect().top),
    idle: document.querySelectorAll('.w-vig.is-idle').length,
    vig: document.querySelectorAll('.w-vig').length,
  }));
  await page.evaluate(() => window.scrollTo(0, 3000));
  await page.waitForTimeout(400);
  const b = await page.evaluate(() => ({
    idle: document.querySelectorAll('.w-vig.is-idle').length,
    off: document.querySelector('.w-mapcard').classList.contains('is-offscreen'),
  }));
  console.log(base.slice(0, 30), JSON.stringify(a), JSON.stringify(b));
  await page.close();
}
await browser.close();
