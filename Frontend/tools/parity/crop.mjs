import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [, , a, b, y0, y1, out] = process.argv;
const browser = await chromium.launch();
const page = await browser.newPage();
const b64 = await page.evaluate(
  async ([x, y, y0, y1]) => {
    const load = async (s) => {
      const i = new Image();
      i.src = `data:image/png;base64,${s}`;
      await i.decode();
      return i;
    };
    const A = await load(x),
      B = await load(y);
    const h = y1 - y0,
      s = 3;
    const c = new OffscreenCanvas(A.width * s, h * s * 3 + 8);
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(A, 0, y0, A.width, h, 0, 0, A.width * s, h * s);
    g.drawImage(B, 0, y0, B.width, h, 0, h * s + 4, B.width * s, h * s);
    const ca = new OffscreenCanvas(A.width, h),
      cb = new OffscreenCanvas(A.width, h);
    ca.getContext('2d').drawImage(A, 0, y0, A.width, h, 0, 0, A.width, h);
    cb.getContext('2d').drawImage(B, 0, y0, A.width, h, 0, 0, A.width, h);
    const da = ca.getContext('2d').getImageData(0, 0, A.width, h),
      db = cb.getContext('2d').getImageData(0, 0, A.width, h);
    for (let i = 0; i < da.data.length; i += 4) {
      const d =
        da.data[i] !== db.data[i] ||
        da.data[i + 1] !== db.data[i + 1] ||
        da.data[i + 2] !== db.data[i + 2];
      da.data[i] = d ? 255 : da.data[i] / 3;
      da.data[i + 1] = d ? 0 : da.data[i + 1] / 3;
      da.data[i + 2] = d ? 0 : da.data[i + 2] / 3;
    }
    ca.getContext('2d').putImageData(da, 0, 0);
    g.drawImage(ca, 0, 0, A.width, h, 0, 2 * h * s + 8, A.width * s, h * s);
    const blob = await c.convertToBlob();
    const buf = new Uint8Array(await blob.arrayBuffer());
    let bin = '';
    for (const x of buf) bin += String.fromCharCode(x);
    return btoa(bin);
  },
  [readFileSync(a).toString('base64'), readFileSync(b).toString('base64'), +y0, +y1],
);
writeFileSync(out, Buffer.from(b64, 'base64'));
await browser.close();
