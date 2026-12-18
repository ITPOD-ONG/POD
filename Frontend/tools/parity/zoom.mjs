// node zoom.mjs name x y w h scale — ref | new | diff side by side, enlarged.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { OUT } from './paths.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const OUT_DIR = OUT + '/card-out';
const [name, x, y, w, h, k] = [process.argv[2], ...process.argv.slice(3).map(Number)];
const b = await chromium.launch();
const page = await b.newPage();
const png = await page.evaluate(
  async ([a, c, x, y, w, h, k]) => {
    const load = async (b64) => {
      const i = new Image();
      i.src = `data:image/png;base64,${b64}`;
      await i.decode();
      return i;
    };
    const A = await load(a),
      B = await load(c);
    const out = new OffscreenCanvas(w * k * 2 + 8, h * k),
      g = out.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.fillStyle = '#f0f';
    g.fillRect(0, 0, out.width, out.height);
    g.drawImage(A, x, y, w, h, 0, 0, w * k, h * k);
    g.drawImage(B, x, y, w, h, w * k + 8, 0, w * k, h * k);
    const blob = await out.convertToBlob();
    const buf = new Uint8Array(await blob.arrayBuffer());
    let s = '';
    for (const ch of buf) s += String.fromCharCode(ch);
    return btoa(s);
  },
  [
    readFileSync(`${OUT_DIR}/${name}-ref.png`).toString('base64'),
    readFileSync(`${OUT_DIR}/${name}-new.png`).toString('base64'),
    x,
    y,
    w,
    h,
    k,
  ],
);
writeFileSync(`${OUT_DIR}/${name}-zoom.png`, Buffer.from(png, 'base64'));
await b.close();
