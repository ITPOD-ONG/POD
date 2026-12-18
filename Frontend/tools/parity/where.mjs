import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { OUT } from './paths.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const OUT_DIR = OUT + '/card-out';
const [name, y0, y1] = [process.argv[2], +process.argv[3], +process.argv[4]];
const b = await chromium.launch();
const page = await b.newPage();
console.log(
  await page.evaluate(
    async ([x, y, y0, y1]) => {
      const load = async (b64) => {
        const i = new Image();
        i.src = `data:image/png;base64,${b64}`;
        await i.decode();
        const c = new OffscreenCanvas(i.width, i.height);
        const g = c.getContext('2d');
        g.drawImage(i, 0, 0);
        return { w: i.width, d: g.getImageData(0, 0, i.width, i.height).data };
      };
      const A = await load(x),
        B = await load(y);
      const pts = [];
      for (let r = y0; r < y1; r++)
        for (let c = 0; c < A.w; c++) {
          const p = (r * A.w + c) * 4;
          const m = Math.max(...[0, 1, 2].map((k) => Math.abs(A.d[p + k] - B.d[p + k])));
          if (m > 4) pts.push([c, r, m]);
        }
      const xs = pts.map((p) => p[0]),
        ys = pts.map((p) => p[1]);
      return JSON.stringify({
        n: pts.length,
        box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
        max: Math.max(...pts.map((p) => p[2])),
      });
    },
    [
      readFileSync(`${OUT_DIR}/${name}-ref.png`).toString('base64'),
      readFileSync(`${OUT_DIR}/${name}-new.png`).toString('base64'),
      y0,
      y1,
    ],
  ),
);
await b.close();
