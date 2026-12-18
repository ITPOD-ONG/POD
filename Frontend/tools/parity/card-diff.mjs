import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { OUT } from './paths.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const OUT_DIR = OUT + '/card-out';
const b = await chromium.launch();
const page = await b.newPage();
for (const name of process.argv.slice(2)) {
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
      const out = new OffscreenCanvas(A.w, A.h),
        g = out.getContext('2d'),
        img = g.createImageData(A.w, A.h);
      const hist = [0, 0, 0, 0];
      const rows = {};
      for (let p = 0; p < A.d.length; p += 4) {
        const m = Math.max(
          Math.abs(A.d[p] - B.d[p]),
          Math.abs(A.d[p + 1] - B.d[p + 1]),
          Math.abs(A.d[p + 2] - B.d[p + 2]),
        );
        hist[m === 0 ? 0 : m <= 4 ? 1 : m <= 32 ? 2 : 3]++;
        const v = m > 32 ? 255 : m > 4 ? 120 : 0;
        img.data[p] = v;
        img.data[p + 3] = 255;
        if (m > 4) {
          const row = Math.floor(p / 4 / A.w / 50) * 50;
          rows[row] = (rows[row] || 0) + 1;
        }
      }
      g.putImageData(img, 0, 0);
      const blob = await out.convertToBlob();
      const buf = new Uint8Array(await blob.arrayBuffer());
      let s = '';
      for (const c of buf) s += String.fromCharCode(c);
      return { hist, rows, png: btoa(s) };
    },
    [
      readFileSync(`${OUT_DIR}/${name}-ref.png`).toString('base64'),
      readFileSync(`${OUT_DIR}/${name}-new.png`).toString('base64'),
    ],
  );
  writeFileSync(`${OUT_DIR}/${name}-diff.png`, Buffer.from(r.png, 'base64'));
  console.log(name, 'same/≤4/≤32/>32', r.hist.join(' / '), 'rows>32', JSON.stringify(r.rows));
}
await b.close();
