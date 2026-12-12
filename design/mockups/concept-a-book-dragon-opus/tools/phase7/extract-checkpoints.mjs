// One-off Phase 7 Batch C step: move the checkpoint art (cozy pebble system) out of book.js into
// features/checkpoints.js, and the shared star path STAR_D into art/draw-kit.js. Code is moved as text.
import fs from 'node:fs';
import path from 'node:path';

const APP = process.argv[2];
const bookPath = path.join(APP, 'book.js');
const src = fs.readFileSync(bookPath, 'utf8');
if (src.includes('\r')) throw new Error('book.js has CR characters; expected LF only');
let lines = src.split('\n');

function find(start) {
  const hits = [];
  lines.forEach((l, i) => { if (l.trim().startsWith(start)) hits.push(i); });
  if (hits.length !== 1) throw new Error(`anchor "${start}" found ${hits.length} times`);
  return hits[0];
}
const expect = (cond, msg) => { if (!cond) throw new Error('layout check failed: ' + msg); };
const take = (a, b) => lines.slice(a, b + 1);
function replaceExactly(text, from, to, n, what) {
  const count = text.split(from).length - 1;
  if (count !== n) throw new Error(`${what}: expected ${n} occurrence(s) of ${JSON.stringify(from)}, found ${count}`);
  return text.split(from).join(to);
}

const iStart = find('/* ================================================================== checkpoints (cozy pebble system)');
const iStar = find("const STAR_D = 'M0 -8.4 2.5 -2.9 8.4 -2.4 3.9 1.5 5.2 7.4 0 4.4 -5.2 7.4 -3.9 1.5 -8.4 -2.4 -2.5 -2.9Z';");
const iCp = find('function checkpoint(l, st) {');
const iUiParts = find('/* ================================================================== UI parts */');
const iEnd = iUiParts - 2;   // closing } of checkpoint()
expect(lines[iEnd] === '  }' && lines[iEnd + 1] === '', 'checkpoint() ends two lines before UI parts');
expect(iStart < iStar && iStar < iCp && iCp < iEnd, 'section order');
expect(lines[iStart - 1] === '', 'blank line before the section');

// The section header comment runs until the first code line (const COZY).
const iCozy = find("const COZY = \"'POD Baloo','Baloo 2',ui-rounded,'Segoe UI',system-ui,sans-serif\";");
expect(iCozy > iStart && iCozy < iStar, 'COZY inside the section');
const headerComment = take(iStart, iCozy - 1);
const body = [...take(iCozy, iStar - 1), ...take(iStar + 1, iEnd)];   // without STAR_D

/* ---------------------------------------------------------------- art/draw-kit.js gains STAR_D */
const kitPath = path.join(APP, 'art', 'draw-kit.js');
let kit = fs.readFileSync(kitPath, 'utf8');
kit = replaceExactly(kit, "\n  PODBOOK.define('art/draw-kit', { rd, gStops });",
  '\n  /** Five-point star path centred on 0,0 (radius 8.4): checkpoints, the bridge keystone and nameplate badges. */\n' +
  lines[iStar] + "\n\n  PODBOOK.define('art/draw-kit', { rd, gStops, STAR_D });", 1, 'draw-kit define');
kit = replaceExactly(kit, " * Module: PODBOOK.define('art/draw-kit', { rd, gStops })", " * Module: PODBOOK.define('art/draw-kit', { rd, gStops, STAR_D })", 1, 'draw-kit header');
fs.writeFileSync(kitPath, kit);

/* ---------------------------------------------------------------- features/checkpoints.js */
fs.mkdirSync(path.join(APP, 'features'), { recursive: true });
fs.writeFileSync(path.join(APP, 'features', 'checkpoints.js'), `/*
 * POD Design Lab · Opus prototype · lesson checkpoints on the world map (the cozy pebble / platform system).
 * Moved from book.js in Phase 7 (Batch C); the markup is unchanged.
 *
 *   create({ core }) → { checkpoint, checkpointBase }
 *     checkpoint(lesson, state)      full checkpoint art for the map: the platform plus its state signature (the
 *                                    honey glow and motes of the current lesson). The shared core calls it through
 *                                    the adapter hook POD.register({ checkpoint }).
 *     checkpointBase(lesson, state)  the platform alone
 *   state is 'done' | 'current' | 'locked'. Lessons with a kind (the level test p1) draw the three-platform cairn.
 *
 * Styles and animation: .cp-* in book.css and opus.css. Nameplates and number badges: book.js (placePlates).
 *
 * Module: PODBOOK.define('features/checkpoints', { create })
 */
(function () {
  'use strict';

  const { rd, gStops, STAR_D } = PODBOOK.require('art/draw-kit');

  /**
   * @param {object} deps
   * @param {() => object} deps.core  returns the core handle P; the level-test cairn reads the medal tier (P.S.tier)
   */
  function create({ core }) {
${headerComment.map(l => '  ' + l).join('\n')}
${replaceExactly(body.map(l => (l ? '  ' + l : l)).join('\n'),
    "\n      const medal = st === 'done' && P.S.tier && CPM[P.S.tier] ? P.S.tier : null;",
    "\n      const P = core();\n      const medal = st === 'done' && P.S.tier && CPM[P.S.tier] ? P.S.tier : null;", 1, 'podiumArt medal tier')}

    return { checkpoint, checkpointBase };
  }

  PODBOOK.define('features/checkpoints', { create });
})();
`);

/* ---------------------------------------------------------------- book.js */
lines = [
  ...lines.slice(0, iStart),
  '  /* ================================================================== checkpoints: features/checkpoints.js */',
  "  const { checkpoint } = PODBOOK.require('features/checkpoints').create({ core: () => P });",
  ...lines.slice(iEnd + 1)
];
let text = lines.join('\n');
text = replaceExactly(text, "  const { rd, gStops } = PODBOOK.require('art/draw-kit');", "  const { rd, gStops, STAR_D } = PODBOOK.require('art/draw-kit');", 1, 'book.js draw-kit destructure');
for (const gone of ['const COZY', 'const CPM', 'function platform', 'function discArt', 'function podiumArt', 'const CP_GLYPH']) {
  if (text.includes(gone)) throw new Error('book.js still contains ' + gone);
}
fs.writeFileSync(bookPath, text);
console.log('book.js now', text.split('\n').length - (text.endsWith('\n') ? 1 : 0), 'lines');
