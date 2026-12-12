// One-off Phase 7 Batch C step: move the progress cards out of book.js into ui/progress-cards.js: the illustrated
// bridge card (planks built / required), the region medals and the journey card (region by region progress).
// Runs after the nameplates step (it needs features/nameplates.js for PL and badgeD). Code moves as text.
import fs from 'node:fs';
import path from 'node:path';

const APP = process.argv[2];
if (!APP) throw new Error('usage: node extract-progress-cards.mjs <app folder>');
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

/* ---------------------------------------------------------------- anchors */
const iBridge = find('function bridgeCard() {');
const iMedalDoc = find('/** Phase 6.1: region medals in the plate language');
const iMedal = find('function regionMedal(st) {');
const iJourney = find("function journeyCard(cls = '') {");
const iLab = find("function labCard(sfx = '') {");

expect(lines[iBridge - 1] === '' && lines[iBridge + 1] === '    const b = W.bridge, fresh = W.fresh.planks;', 'bridgeCard opening');
expect(lines[iMedalDoc - 1] === '' && lines[iMedalDoc - 2] === '  }', 'bridgeCard closes before the medal doc comment');
expect(iMedal === iMedalDoc + 2, 'regionMedal after its 2-line doc comment');
expect(lines[iJourney - 1] === '' && lines[iJourney - 2] === '  }', 'regionMedal closes before journeyCard');
expect(lines[iJourney + 1].startsWith('    return `<section class="a-card w-journey ${cls}">'), 'journeyCard opening');
expect(lines[iLab - 1] === '' && lines[iLab - 2] === '  }' && iLab - 2 > iJourney, 'journeyCard closes before labCard');

/* ---------------------------------------------------------------- ui/progress-cards.js */
const medal = take(iMedalDoc, iJourney - 2);                       // doc comment + regionMedal (pure)
let bridge = indent(take(iBridge, iMedalDoc - 2), 2).join('\n');
bridge = replaceExactly(bridge, '    function bridgeCard() {\n      const b = W.bridge, fresh = W.fresh.planks;',
  '    function bridgeCard() {\n      const P = core();\n      const b = W.bridge, fresh = W.fresh.planks;', 1, 'bridgeCard core handle');
let journey = indent(take(iJourney, iLab - 2), 2).join('\n');
journey = replaceExactly(journey, "    function journeyCard(cls = '') {\n      return `", "    function journeyCard(cls = '') {\n      const P = core();\n      return `", 1, 'journeyCard core handle');

const moduleText = `/*
 * POD Design Lab · Opus prototype · progress cards: the illustrated bridge card (planks built of the twelve) and the
 * journey card (each region's state, with its medal and stage bar). They appear below the map on mobile and in the
 * desktop rail. Moved from book.js in Phase 7 (Batch C); markup is unchanged.
 *
 *   regionMedal(state)          'done' (green rosette with ribbon tails), 'now' (honey star), anything else (stone disc
 *                               with a lock); drawn in the nameplate plate language (PL, badgeD)
 *   create({ core, W, icon }) → { bridgeCard, journeyCard }
 *     bridgeCard()              W.bridge.built of PLANKS; planks laid this visit (W.fresh.planks) animate in
 *     journeyCard(cls)          one row per region from W.R (state, progress, stage bar)
 *
 * Styles: .w-bridgecard, .w-journey, .w-region, .w-medal in book.css, opus.css and game-ui.css.
 *
 * Module: PODBOOK.define('ui/progress-cards', { regionMedal, create })
 */
(function () {
  'use strict';

  const { PLANKS, REGIONS } = PODBOOK.require('config/world-map');
  const { rd, STAR_D } = PODBOOK.require('art/draw-kit');
  const { PL, badgeD } = PODBOOK.require('features/nameplates');

${medal.join('\n')}

  /**
   * @param {object} deps
   * @param {() => object} deps.core  returns the core handle P (copy, escaping, streak)
   * @param {object} deps.W           the prototype's world state (bridge, fresh planks, region info W.R)
   * @param {(key: string, cls?: string) => string} deps.icon  book.js interface icon
   */
  function create({ core, W, icon }) {
${bridge}

${journey}

    return { bridgeCard, journeyCard };
  }

  PODBOOK.define('ui/progress-cards', { regionMedal, create });
})();
`;

/* ---------------------------------------------------------------- book.js */
const replace = (a, b, newLines) => { lines = [...lines.slice(0, a), ...newLines, ...lines.slice(b + 1)]; };
replace(iBridge, iLab - 2, [
  '  /* Progress cards (bridge planks, region journey with medals): ui/progress-cards.js */',
  "  const { bridgeCard, journeyCard } = PODBOOK.require('ui/progress-cards').create({ core: () => P, W, icon });"
]);
let text = lines.join('\n');
text = replaceExactly(text, "   * PL and badgeD are shared with the region medals (regionMedal, journey card). */\n  const { dressMap, PL, badgeD } = PODBOOK.require('features/nameplates');",
  "   * Its plaque colours (PL) and badge shapes (badgeD) also draw the region medals (ui/progress-cards.js). */\n  const { dressMap } = PODBOOK.require('features/nameplates');", 1, 'book.js nameplates require');
for (const gone of ['function bridgeCard', 'function regionMedal', 'function journeyCard']) if (text.includes(gone)) throw new Error('book.js still contains ' + gone);
for (const id of ['PL', 'badgeD']) if (new RegExp(`\\b${id}\\b`).test(text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, ''))) throw new Error('book.js still uses ' + id);

const npPath = path.join(APP, 'features', 'nameplates.js');
let np = fs.readFileSync(npPath, 'utf8');
np = replaceExactly(np, 'plaque colours per state and badge shapes; book.js regionMedal() (journey card) reuses them',
  'plaque colours per state and badge shapes; ui/progress-cards.js (region medals) reuses them', 1, 'nameplates header');

fs.mkdirSync(path.join(APP, 'ui'), { recursive: true });
fs.writeFileSync(path.join(APP, 'ui', 'progress-cards.js'), moduleText);
fs.writeFileSync(bookPath, text);
fs.writeFileSync(npPath, np);
const count = t => t.split('\n').length - (t.endsWith('\n') ? 1 : 0);
console.log('book.js now', count(text), 'lines; ui/progress-cards.js', count(moduleText), 'lines');
