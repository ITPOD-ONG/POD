// Usage: node announcer.mjs <baseURL> — records the route announcer text after each client-side locale switch.
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const browser = await chromium.launch();
const page = await browser.newPage({
  baseURL: process.argv[2],
  viewport: { width: 390, height: 844 },
});
const read = () =>
  page.evaluate(() => {
    const host = document.querySelector('next-route-announcer, pod-route-announcer');
    const node = host?.shadowRoot?.childNodes[0];
    return {
      title: document.title,
      announced: node?.textContent ?? null,
      host: host?.tagName ?? null,
      role: node?.getAttribute?.('role') ?? null,
      live: node?.ariaLive ?? null,
      css: node?.style?.cssText ?? null,
    };
  });
await page.goto('/hu');
await page.getByRole('heading', { level: 1 }).waitFor();
await page.waitForTimeout(800);
console.log('load', JSON.stringify(await read()));
for (const target of ['RO', 'HU', 'RO', 'RO']) {
  await page.getByRole('link', { name: target, exact: true }).click();
  await page.waitForTimeout(800);
  console.log(target, page.url(), JSON.stringify(await read()));
}
await browser.close();
