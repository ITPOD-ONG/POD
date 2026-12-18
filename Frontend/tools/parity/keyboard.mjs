// Usage: node keyboard.mjs <baseURL> — where focus goes when the lesson is played with the keyboard.
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const browser = await chromium.launch();
const page = await browser.newPage({
  baseURL: process.argv[2],
  viewport: { width: 390, height: 844 },
});
const state = () =>
  page.evaluate(() => {
    const el = document.activeElement;
    const label = (el?.closest('label')?.textContent ?? el?.textContent ?? '').trim().slice(0, 24);
    const step =
      document.querySelector('[data-testid^="exercise-"]')?.getAttribute('data-testid') ?? '-';
    const status =
      document.querySelector('.lesson-card [role="status"]')?.textContent?.trim().slice(0, 20) ??
      '-';
    return `${el?.tagName}${el?.getAttribute('type') ? `[${el.getAttribute('type')}]` : ''}:${label} | ${step} | ${status}`;
  });
const log = [];
await page.goto('/hu');
const start = page.getByRole('button', { name: 'Mintalecke indítása' });
await start.waitFor();
await start.focus();
for (const key of [
  'Enter',
  'Tab',
  'Space',
  'Tab',
  'Enter',
  'Enter',
  'Tab',
  'Shift+Tab',
  'Enter',
  'Tab',
]) {
  await page.keyboard.press(key);
  await page.waitForTimeout(250);
  log.push(`${key.padEnd(9)} → ${await state()}`);
}
console.log(log.join('\n'));
await browser.close();
