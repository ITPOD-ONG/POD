// Usage: node pixels.mjs — screenshots old (3100) and new (4200) in three states and compares raw pixels.
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const browser = await chromium.launch();

async function shots(baseURL) {
  const page = await browser.newPage({
    baseURL,
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
  });
  const settle = async () => {
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
    );
    await page.waitForTimeout(200);
    await page.mouse.move(0, 0);
  };
  const raw = async () => {
    await settle();
    // Decode the PNG in the page to compare pixels, not encodings.
    const png = await page.screenshot({ fullPage: true });
    return page.evaluate(async (b64) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const canvas = new OffscreenCanvas(img.width, img.height);
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      return {
        w: img.width,
        h: img.height,
        data: Array.from(ctx.getImageData(0, 0, img.width, img.height).data),
      };
    }, png.toString('base64'));
  };
  const out = {};
  await page.goto('/hu');
  await page.getByRole('button', { name: 'Mintalecke indítása' }).waitFor();
  out.idle = await raw();
  writeFileSync(
    `${baseURL.endsWith('3100') ? 'old' : 'new'}-idle.png`,
    await page.screenshot({ fullPage: true }),
  );
  await page.getByRole('button', { name: 'Mintalecke indítása' }).click();
  await page.getByLabel('Viszontlátásra').check();
  await page.getByRole('button', { name: 'Válasz ellenőrzése' }).click();
  await page.getByRole('status').waitFor();
  await page.locator('body').click({ position: { x: 1, y: 1 } });
  out.feedback = await raw();
  writeFileSync(
    `${baseURL.endsWith('3100') ? 'old' : 'new'}-feedback.png`,
    await page.screenshot({ fullPage: true }),
  );
  await page.getByLabel('Jó napot').check();
  await page.getByRole('button', { name: 'Válasz ellenőrzése' }).click();
  await page.getByRole('button', { name: 'Következő feladat' }).click();
  await page.getByRole('textbox').fill('Bună ziua!');
  await page.getByRole('button', { name: 'Válasz ellenőrzése' }).click();
  await page.getByRole('button', { name: 'Következő feladat' }).click();
  await page.getByRole('heading', { name: 'A mintalecke kész.' }).waitFor();
  out.complete = await raw();
  await page.getByRole('button', { name: 'Fejlesztői profil törlése' }).click();
  await page.close();
  return out;
}

const before = await shots('http://localhost:3100');
const after = await shots(process.env.NEW_BASE || 'http://localhost:4300');
for (const state of Object.keys(before)) {
  const a = before[state];
  const b = after[state];
  let differing = 0;
  if (a.w === b.w && a.h === b.h)
    for (let i = 0; i < a.data.length; i += 4) {
      if (
        a.data[i] !== b.data[i] ||
        a.data[i + 1] !== b.data[i + 1] ||
        a.data[i + 2] !== b.data[i + 2]
      )
        differing++;
    }
  console.log(
    state,
    `${a.w}x${a.h} vs ${b.w}x${b.h}`,
    a.w === b.w && a.h === b.h ? `${differing} differing pixels` : 'size differs',
  );
}
await browser.close();
