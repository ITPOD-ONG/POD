// One-off Phase 7 Batch C step: move the lesson nameplates (first-guess placement, plaque and badge art, the smart
// placement solver, the plates() pass and its re-solve listeners) out of book.js into features/nameplates.js.
// The four art landmark coordinates the solver keeps clear (GATE, NEST, HAY, POPLARS) move to config/world-map.js.
// The plaque colours (PL) and badge shapes (badgeD) stay shared with book.js: regionMedal() draws the journey-card
// medals in the same plate language. Code moves as text; only wrappers and comments are new.
import fs from 'node:fs';
import path from 'node:path';

const APP = process.argv[2];
if (!APP) throw new Error('usage: node extract-nameplates.mjs <app folder>');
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
const indent = (arr, n) => arr.map(l => (l ? ' '.repeat(n) + l : l));
function replaceExactly(text, from, to, n, what) {
  const count = text.split(from).length - 1;
  if (count !== n) throw new Error(`${what}: expected ${n} occurrence(s) of ${JSON.stringify(from)}, found ${count}`);
  return text.split(from).join(to);
}
function editFile(rel, edits) {
  const p = path.join(APP, rel);
  let t = fs.readFileSync(p, 'utf8');
  if (t.includes('\r')) throw new Error(rel + ' has CR characters; expected LF only');
  for (const [from, to, what] of edits) t = replaceExactly(t, from, to, 1, rel + ': ' + what);
  fs.writeFileSync(p, t);
}

/* ---------------------------------------------------------------- anchors */
const iGate = find('const GATE = [56, 1394];');
const iHay = find('const HAY = [[30, 742], [66, 772], [112, 738]];');
const iNest = find('const NEST = [150, 1352];');
const iPoplars = find('const POPLARS = [[22, 470], [114, 468], [290, 470], [372, 472], [18, 590], [300, 586], [352, 590], [386, 580]];');
const iStart = find('/* ================================================================== lesson nameplates (cozy cloud glass)');
const iPlateAt = find('const PLATE_AT = {');
const iDress = find('const dressMap = html => html.replace(');
const iSmart = find('/* ------------------------------------------------------------------ smart plaque placement');
const iPlace = find('function placePlates(cps, dims) {');
const iArt = find('/* Illustrated nameplates (Phase 6.1, proposed).');
const iPlatesDoc = find('/** After layout: read every label size first, then draw');
const iPlates = find('function plates() {');
const iResizeDoc = find('// Re-solve the plaques when the map width changes (rotation, desktop window resize); layout only, no re-render.');
const iPlW = find('let plW = 0, plT = 0;');
const iFontsEnd = find('/* Phase 6: icons drawn by the shared core (sheets, lesson player, reward screen, chips) are swapped for the illustrated') - 2;
const iCall = lines.findIndex(l => l === '    plates();');

expect(iPlateAt === iStart + 3 && lines[iPlateAt + 3] === '  };', 'PLATE_AT block after the 3-line header');
expect(iDress === iPlateAt + 5 && lines[iDress + 3] === '  });' && lines[iDress + 4] === '', 'dressMap is 4 lines then blank');
expect(iSmart === iDress + 5, 'smart placement comment follows dressMap');
expect(lines[iPlace + 1] === "    const map = document.querySelector('.w-mapcard .map');", 'placePlates first line');
expect(iPlace < iArt && lines[iArt - 1] === '  }', 'placePlates closes right before the illustrated nameplates comment');
expect(lines[iPlatesDoc - 1] === '  }' && iPlates === iPlatesDoc + 1, 'plateSVG closes right before the plates() doc comment');
expect(lines[iResizeDoc - 1] === '' && lines[iResizeDoc - 2] === '  }', 'plates() closes before the resize comment');
expect(iPlW === iResizeDoc + 1, 'plW right after the resize comment');
expect(lines[iFontsEnd] === '  }' && lines[iFontsEnd + 1] === '', 'fonts block ends two lines before the icon section');
expect(iCall > iFontsEnd, 'plates() call in afterRender comes after the section');
expect(lines.filter(l => l === '    plates();').length === 1, 'exactly one plates() call site');
expect(iGate < iHay && iHay < iNest && iNest < iPoplars && iPoplars < iStart, 'landmark constants precede the section');

/* ---------------------------------------------------------------- features/nameplates.js */
const firstGuess = take(iStart, iDress + 3);                       // header comment, PLATE_AT, dressMap
const art = take(iArt, iPlatesDoc - 1);                            // PL, PL_TOP, plNumX, plaqueD, badgeD, plateSVG
let solver = indent(take(iSmart, iArt - 1), 2).join('\n');         // PL_* tiers, plStatic, placePlates
solver = replaceExactly(solver, "\n      const map = document.querySelector('.w-mapcard .map');\n      if (!map || !dims.length) return;",
  "\n      const P = core();\n      const map = document.querySelector('.w-mapcard .map');\n      if (!map || !dims.length) return;", 1, 'placePlates core handle');
const platesPass = indent(take(iPlatesDoc, iResizeDoc - 2), 2).join('\n');
const listeners = indent(take(iResizeDoc, iFontsEnd), 4).join('\n');

const moduleText = `/*
 * POD Design Lab · Opus prototype · lesson nameplates: the illustrated plaque and number badge beside every checkpoint,
 * placed automatically so that it hides as little of the map as possible.
 * Moved from book.js in Phase 7 (Batch C); markup and placement are unchanged.
 *
 *   PLATE_AT                authored first guess [side, dx, dy] per lesson; the solver uses it as a tie-breaker
 *   dressMap(html)          adds the first guess to the shared map markup (data-pl, --pdx, --pdy) and drops the leading
 *                           zero of checkpoint numbers; book.js render() wraps the core map HTML with it
 *   PL, badgeD(kind, R)     plaque colours per state and badge shapes; book.js regionMedal() (journey card) reuses them
 *   plateSVG(key, w, h, state, side, podium)   one plaque with its badge, sized to the measured label box
 *   create({ core }) → { plates, start }
 *     plates()              after every render: measures the labels, solves the placement, draws plaques and badges
 *     start()               installs the re-solve listeners (map width change, web font loaded); call once at startup
 *
 * Tuning: candidate offsets, tier weights and penalties are in placePlates(); colours per state are in PL.
 * Styles: .cp-label, .cp-plate and .cp-num in book.css, opus.css and game-ui.css.
 *
 * Module: PODBOOK.define('features/nameplates', { PLATE_AT, dressMap, PL, badgeD, plateSVG, create })
 */
(function () {
  'use strict';

  const { MW, N, ROUTE, LAMPS, GATE, NEST, HAY, POPLARS } = PODBOOK.require('config/world-map');
  const { rd, STAR_D } = PODBOOK.require('art/draw-kit');

${firstGuess.join('\n')}

${art.join('\n')}

  /**
   * The placement solver and the per-render pass. They read the live DOM, so they run in the browser only.
   * @param {object} deps
   * @param {() => object} deps.core  returns the core handle P (the solver reads P.currentIdx())
   */
  function create({ core }) {
${solver}
${platesPass}

    let started = false;
    /** Installs the listeners that re-solve the plaques: layout only, never a re-render. Call once at startup. */
    function start() {
      if (started) return;
      started = true;
${listeners}
    }

    return { plates, start };
  }

  PODBOOK.define('features/nameplates', { PLATE_AT, dressMap, PL, badgeD, plateSVG, create });
})();
`;

/* ---------------------------------------------------------------- config/world-map.js gains the art landmarks */
const mapPath = path.join(APP, 'config', 'world-map.js');
let map = fs.readFileSync(mapPath, 'utf8');
if (map.includes('\r')) throw new Error('world-map.js has CR characters; expected LF only');
const lampsLine = map.split('\n').filter(l => l.startsWith('  const LAMPS = ['));
expect(lampsLine.length === 1 && lampsLine[0].endsWith('];'), 'one single-line LAMPS definition in world-map');
map = replaceExactly(map, lampsLine[0] + '\n', lampsLine[0] + '\n' +
  '  /* Art landmarks drawn by book.js that the nameplate solver also keeps clear: the carved welcome gate and the stork\n' +
  '   * nest are one [x, y] point each; haystacks and poplars are lists of [x, y] points (ground line). */\n' +
  [lines[iGate], lines[iNest], lines[iHay], lines[iPoplars]].join('\n') + '\n', 1, 'world-map landmarks');
map = replaceExactly(map, '    V_HOUSES, T_HOUSES, WELL, BAKERY, MILL, HIVES, CROW, BOAT, SIGN, TOWER, FOUNTAIN, STALLS, FIELDS, LAMPS\n  });',
  '    V_HOUSES, T_HOUSES, WELL, BAKERY, MILL, HIVES, CROW, BOAT, SIGN, TOWER, FOUNTAIN, STALLS, FIELDS, LAMPS,\n    GATE, NEST, HAY, POPLARS\n  });', 1, 'world-map export');
map = replaceExactly(map, ' * (book.js placePlates) re-measures automatically.', ' * (features/nameplates.js) re-measures automatically.', 1, 'world-map header');

/* ---------------------------------------------------------------- book.js (bottom-up) */
const replace = (a, b, newLines) => { lines = [...lines.slice(0, a), ...newLines, ...lines.slice(b + 1)]; };
lines[iCall] = '    NAMEPLATES.plates();';
replace(iStart, iFontsEnd, [
  '  /* ================================================================== lesson nameplates: features/nameplates.js',
  '   * Plaques and number badges beside each checkpoint, placed by a solver after every render (afterRender).',
  '   * PL and badgeD are shared with the region medals (regionMedal, journey card). */',
  "  const { dressMap, PL, badgeD } = PODBOOK.require('features/nameplates');",
  "  const NAMEPLATES = PODBOOK.require('features/nameplates').create({ core: () => P });",
  '  NAMEPLATES.start();   // re-solve on map width change and once the web font has loaded'
]);
replace(iPoplars, iPoplars, []);
replace(iNest, iNest, []);
replace(iHay, iHay, []);
replace(iGate, iGate, []);
let text = lines.join('\n');
text = replaceExactly(text, "    V_HOUSES, T_HOUSES, WELL, BAKERY, MILL, HIVES, CROW, BOAT, SIGN, TOWER, FOUNTAIN, STALLS, FIELDS, LAMPS\n  } = PODBOOK.require('config/world-map');",
  "    V_HOUSES, T_HOUSES, WELL, BAKERY, MILL, HIVES, CROW, BOAT, SIGN, TOWER, FOUNTAIN, STALLS, FIELDS, LAMPS,\n    GATE, NEST, HAY, POPLARS\n  } = PODBOOK.require('config/world-map');", 1, 'book.js world-map destructure');
for (const gone of ['function placePlates', 'function plateSVG', 'function badgeD', 'const PLATE_AT', 'const PL = {', 'let plW', 'const GATE =', 'const NEST =', 'const HAY =', 'const POPLARS =']) {
  if (text.includes(gone)) throw new Error('book.js still contains ' + gone);
}

/* ---------------------------------------------------------------- write everything (only after all checks passed) */
fs.writeFileSync(path.join(APP, 'features', 'nameplates.js'), moduleText);
fs.writeFileSync(mapPath, map);
fs.writeFileSync(bookPath, text);
editFile('features/checkpoints.js', [[' Nameplates and number badges: book.js (placePlates).', ' Nameplates and number badges: features/nameplates.js.', 'header']]);
const count = t => t.split('\n').length - (t.endsWith('\n') ? 1 : 0);
console.log('book.js now', count(text), 'lines; features/nameplates.js', count(moduleText), 'lines');
