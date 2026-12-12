// One-off Phase 7 Batch C step: move the drawing helpers (rd, gStops), regionAt and the treasure feature (chest art,
// discovery rule, map buttons, card, sheet) out of book.js. Code is moved as text; anchors are asserted first.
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
const indent = (arr, n) => arr.map(l => (l ? ' '.repeat(n) + l : l));
const write = (rel, text) => { fs.mkdirSync(path.dirname(path.join(APP, rel)), { recursive: true }); fs.writeFileSync(path.join(APP, rel), text); };
/** Replaces `from` with `to` exactly `n` times in `text`. */
function replaceExactly(text, from, to, n, what) {
  const count = text.split(from).length - 1;
  if (count !== n) throw new Error(`${what}: expected ${n} occurrence(s) of ${JSON.stringify(from)}, found ${count}`);
  return text.split(from).join(to);
}

/* ---------------------------------------------------------------- anchors */
const iRd = find('const rd = n => Math.round(n * 10) / 10;');
const iGStops = find('const gStops = stops => stops.map(');
const iRegionAt = find('const regionAt = y => REGIONS.find(');
const iExtras = find('function mapExtras() {');
const iIcKind = find("const IC_KIND = { words: 'words', dialog: 'dialog', culture: 'culture', cosmetic: 'cosmetic' };");
const iWalkDoc = find('/** Walk avatar + Podi along the road (and across the bridge) from one lesson to the next. */');
const iChestEnd = iWalkDoc - 2;
const iSurp = find('function surprisesCard() {');
const iSpotHTML = find('function spotHTML(o) {');
const iCine = find('/* ================================================================== cinematic: "The bridge" (Living Picture-Book)');

expect(lines[iChestEnd] === '  }' && lines[iChestEnd + 1] === '', 'chestArt closes two lines before the walk() doc');
expect(lines[iExtras + 1] === '    const R = W.R;', 'mapExtras starts with const R = W.R');
expect(lines[iExtras + 2].includes('Rare, not noisy'), 'mapExtras rule comment');
expect(lines[iExtras + 3] === '    const next = new Set();', 'mapExtras next set');
expect(lines[iExtras + 4] === '    return `<div class="w-spots">` + SPOTS.filter(s => {', 'mapExtras return line');
expect(lines[iExtras + 6] === '      if (W.found.has(s.id)) return true;', 'filter: found');
expect(lines[iExtras + 8] === '    }).map(s => {', 'spot map start');
expect(lines[iExtras + 15].startsWith('        `<span class="w-spot-core">${chestArt(f ? s.kind : null, opening, s.wet)}</span></button>`;'), 'spot button end');
expect(lines[iExtras + 16].startsWith("    }).join('') + REACT.filter("), 'REACT part follows');
expect(lines[iExtras + 19] === '  }' && iIcKind === iExtras + 20, 'IC_KIND right after mapExtras');
expect(lines[iSurp + 7] === '  }' && lines[iSurp + 8] === '', 'surprisesCard is 8 lines');
expect(lines[iSpotHTML + 16] === '  }' && lines[iSpotHTML + 17] === '' && iCine === iSpotHTML + 18, 'spotHTML is 17 lines, then cinematic');
expect(iRegionAt < iRd && iRd < iExtras && iExtras < iIcKind && iChestEnd < iGStops && iGStops < iSurp && iSurp < iSpotHTML, 'expected order of blocks');

/* ---------------------------------------------------------------- art/draw-kit.js */
write('art/draw-kit.js', `/*
 * POD Design Lab · Opus prototype · drawing helpers shared by the map illustrations (pure string builders).
 * Moved verbatim from book.js in Phase 7 (Batch C). No DOM, no state.
 *
 * Module: PODBOOK.define('art/draw-kit', { rd, gStops })
 */
(function () {
  'use strict';

  /** Rounds to one decimal. SVG coordinates go through it so the markup stays short and identical between renders. */
${lines[iRd]}
  /** SVG gradient stops from [offset, colour, opacity?] triples. */
${lines[iGStops]}

  PODBOOK.define('art/draw-kit', { rd, gStops });
})();
`);

/* ---------------------------------------------------------------- features/treasure.js */
const filterBody = take(iExtras + 5, iExtras + 7).map(l => l.replace('W.found.has(s.id)', 'found.has(s.id)'));
expect(filterBody[1] === '      if (found.has(s.id)) return true;', 'filter body rewritten to use found');
write('features/treasure.js', `/*
 * POD Design Lab · Opus prototype · treasures: the discoverable chests on the world map.
 * Moved from book.js in Phase 7 (Batch C); the markup is unchanged.
 *
 *   chestArt(kind, opening, wet)  the chest illustration: closed (kind null), opening (first discovery) or the quiet
 *                                 keepsake token; dry, or half-submerged for the river chest (wet)
 *   visibleSpots(regions, found)  the discovery rule (below), pure
 *   create(deps) → { buttonsHTML, cardHTML, sheetHTML }   markup that needs the core handle and the world state
 *
 * Discovery rule: chests appear only in open regions (current or done). In each region every found chest stays as a
 * keepsake and only the NEXT unfound chest (in config/treasures.js order) is offered, so the map is never noisy.
 * Sizes: the chest is drawn at 30 px (token 20 px) inside a 44 × 44 px button (styles: .w-spot, .w-chest in
 * book.css and opus.css).
 *
 * Stays in book.js: the tap flow (anticipation wobble, discovery sound, camera peek, Podi's reaction) and the reward
 * hand-over (W.owned, the "wear it" action), because they drive shared map animation and state.
 * Data (positions, kinds, content, rewards): config/treasures.js.
 *
 * Module: PODBOOK.define('features/treasure', { IC_KIND, chestArt, visibleSpots, create })
 */
(function () {
  'use strict';

  const { SPOTS } = PODBOOK.require('config/treasures');
  const { MW, MH, regionAt } = PODBOOK.require('config/world-map');
  const { rd, gStops } = PODBOOK.require('art/draw-kit');

  /** Interface icon per treasure kind (book.js icon() names). */
${take(iIcKind, iChestEnd).join('\n')}

  /**
   * The discovery rule: which chests the map shows for the given region states and discovered ids.
   * @param {Record<string, {st: string}>} regions  region states by id (st: 'locked' | 'now' | 'done' | 'future')
   * @param {Set<string>} found                     ids of discovered treasures
   * @returns {object[]} the visible entries of SPOTS, in config order
   */
  function visibleSpots(regions, found) {
    const R = regions;
${lines[iExtras + 2]}
${lines[iExtras + 3]}
    return SPOTS.filter(s => {
${filterBody.join('\n')}
    });
  }

  /**
   * Markup that depends on the core and the world state.
   * @param {object} deps
   * @param {() => object} deps.core   returns the core handle P (t, esc, icon, S); it exists from the first render on
   * @param {object} deps.W            the world state (R, found, avatar, openedNow)
   * @param {(name: string, cls?: string) => string} deps.icon   interface icon (Game UI library)
   * @param {(patch: object) => string} deps.tryOn               avatar bust wearing the given item
   */
  function create({ core, W, icon, tryOn }) {
    /** Map buttons for the visible chests (book.js mapExtras puts them first in .w-spots). */
    function buttonsHTML() {
      const P = core();
      return visibleSpots(W.R, W.found).map(s => {
${indent(take(iExtras + 9, iExtras + 15), 2).join('\n')}
      }).join('');
    }

    /** The "Surprises" card: every treasure, found ones by title, the rest by region. */
    function cardHTML() {
      const P = core();
${indent(take(iSurp + 1, iSurp + 7), 2).join('\n')}

    /** The sheet that opens on discovery: words, dialogue, culture fact or cosmetic reward (with "wear it"). */
    function sheetHTML(o) {
      const P = core();
${indent(take(iSpotHTML + 1, iSpotHTML + 16), 2).join('\n')}

    return { buttonsHTML, cardHTML, sheetHTML };
  }

  PODBOOK.define('features/treasure', { IC_KIND, chestArt, visibleSpots, create });
})();
`);

/* ---------------------------------------------------------------- config/world-map.js gains regionAt */
const mapPath = path.join(APP, 'config', 'world-map.js');
let map = fs.readFileSync(mapPath, 'utf8');
const regionsEnd = "    { id: 'camp', y0: 0, y1: 200, nodes: [], future: true }\n  ];\n";
map = replaceExactly(map, regionsEnd, regionsEnd + '  /** The region a map y coordinate falls in (the village for anything outside the bands). */\n' + lines[iRegionAt] + '\n', 1, 'world-map regionAt');
map = replaceExactly(map, '    WORLDS, MW, MH, N, ROUTE, RIDX, REGIONS, PLANKS,\n', '    WORLDS, MW, MH, N, ROUTE, RIDX, REGIONS, regionAt, PLANKS,\n', 1, 'world-map export');
map = replaceExactly(map, '{ WORLDS, MW, MH, N, ROUTE, RIDX, REGIONS, PLANKS, landmarks… }', '{ WORLDS, MW, MH, N, ROUTE, RIDX, REGIONS, regionAt, PLANKS, landmarks… }', 1, 'world-map header');
fs.writeFileSync(mapPath, map);

/* ---------------------------------------------------------------- rewrite book.js (bottom-up) */
const replace = (a, b, newLines) => { lines = [...lines.slice(0, a), ...newLines, ...lines.slice(b + 1)]; };
replace(iSpotHTML, iSpotHTML + 17, []);                                     // spotHTML and its trailing blank line
replace(iSurp, iSurp + 8, []);                                              // surprisesCard and its trailing blank line
replace(iGStops, iGStops, []);                                              // gStops (now from art/draw-kit.js)
replace(iIcKind, iChestEnd, [
  '  /* Treasures (chest art, discovery rule, map buttons, card, sheet): features/treasure.js. The tap flow is below in actions. */',
  '  const TREASURE = PODBOOK.require(\'features/treasure\').create({ core: () => P, W, icon, tryOn: patch => tryOn(patch) });'
]);
replace(iExtras + 2, iExtras + 16, [
  '    // Chests first (features/treasure.js: only the next unfound chest per open region), then the tappable map reactions.',
  '    return `<div class="w-spots">` + TREASURE.buttonsHTML() + ' + lines[iExtras + 16].slice("    }).join('') + ".length)
]);
replace(iRd, iRd, ["  const { rd, gStops } = PODBOOK.require('art/draw-kit');   // drawing helpers: art/draw-kit.js"]);
replace(iRegionAt, iRegionAt, []);                                          // regionAt (now from config/world-map.js)

let text = lines.join('\n');
text = replaceExactly(text, '    WORLDS, MW, MH, N, ROUTE, RIDX, REGIONS, PLANKS,\n', '    WORLDS, MW, MH, N, ROUTE, RIDX, REGIONS, regionAt, PLANKS,\n', 1, 'book.js world-map destructure');
text = replaceExactly(text, '${surprisesCard()}', '${TREASURE.cardHTML()}', 2, 'surprises card call sites');
text = replaceExactly(text, 'spot: (p, o) => spotHTML(o),', 'spot: (p, o) => TREASURE.sheetHTML(o),', 1, 'spot overlay');
for (const gone of ['chestArt(', 'IC_KIND', 'CHEST_EMBLEM', 'function surprisesCard', 'function spotHTML']) {
  if (text.includes(gone)) throw new Error('book.js still references ' + gone);
}
fs.writeFileSync(bookPath, text);
console.log('book.js now', text.split('\n').length - (text.endsWith('\n') ? 1 : 0), 'lines');
