// One-off Phase 7 Batch C step: move the header and dock (HUD) markup out of book.js into ui/hud.js: the dock order
// (TABS), the 32-grid UI icons (UIC fallback, GUIC map, uic), the two resource meters (chipsHtml), the jump button,
// the dock / side-rail items (navHtml) and the HU/RO toggle (langHtml). Code moves as text; only wrappers are new.
import fs from 'node:fs';
import path from 'node:path';

const APP = process.argv[2];
if (!APP) throw new Error('usage: node extract-hud.mjs <app folder>');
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
const iStart = find('/* ---------- cozy header + dock (Phase 4.4): light cream–mint glass, the POD picture-book icon family and a yellow');
const iTabs = find("const TABS = ['learn', 'practice', 'talk', 'opps', 'profile'];");
const iUic = find('const uic = k => window.PODGUI ? PODGUI.icon(GUIC[k] || k,');
const iSwap = find('const swapIc = (html, art) => html.replace(');
const iMeterDoc = find('/** HUD counters (Phase 6.1): game resource meters');
const iMeter = find('const meter = (cls, ic, pct, num, of, sr, mod) => `');
const iLang = find("const langHtml = p => p.langToggle('w-lang')");
const iSlime = find('/* Yellow slime selection. Rendering replaces the DOM');

expect(iTabs === iStart + 2, 'TABS follows the 2-line section comment');
expect(iSwap === iUic + 1 && iMeterDoc === iSwap + 1, 'uic, swapIc, then the meter doc comment');
expect(iMeter === iMeterDoc + 4, 'meter after its 4-line doc comment');
expect(lines[iLang + 1] === '' && iSlime === iLang + 2, 'langHtml ends the section, then a blank line and the slime comment');

/* ---------------------------------------------------------------- ui/hud.js */
const pure = take(iStart, iSwap);                                  // section comment, TABS, UIC, GUIC, uic, swapIc
let markup = indent(take(iMeterDoc, iLang), 2).join('\n');         // meter, chipsHtml, jumpHtml, navHtml, langHtml
markup = replaceExactly(markup, 'const meter = (cls, ic, pct, num, of, sr, mod) => `', 'const meter = (cls, ic, pct, num, of, sr, mod) => { const P = core(); return `', 1, 'meter opening');
markup = replaceExactly(markup, '<span class="sr-only">${P.esc(sr)}</span></span>`;', '<span class="sr-only">${P.esc(sr)}</span></span>`; };', 1, 'meter closing');

const moduleText = `/*
 * POD Design Lab · Opus prototype · header and dock (HUD): the two resource meters (bridge planks, XP), the HU/RO
 * toggle, the "jump to my lesson" button, and the navigation dock and side rail with their illustrated icons.
 * Moved from book.js in Phase 7 (Batch C); markup is unchanged. Everything here wraps the shared core's own markup
 * (p.nav(), p.langToggle(), p.jumpBtn()), so ids, actions, labels and destinations stay the core's.
 *
 *   TABS                 dock order; the slime selection in book.js (uiMotion) uses it too
 *   uic(key)             a 32-grid UI icon: the Game UI library icon when PODGUI is loaded, else the inline fallback (UIC)
 *   create({ core, W }) → { chipsHtml, jumpHtml, navHtml, langHtml }     each takes the core handle p
 *     chipsHtml(p)       bridge-plank and XP meters (header and side rail)
 *     jumpHtml(p)        the "jump to my lesson" button with the illustrated arrow
 *     navHtml(p)         dock / side-rail items: icons, Podi's portrait for the talk tab, the learner's face for profile
 *     langHtml(p)        HU/RO toggle with the knob the slime animation carries
 *
 * Styles: .a-top, .a-chips, .g-meter, .a-bottom, .a-sidenav, .nav-*, .w-lang in book.css, opus.css and game-ui.css.
 *
 * Module: PODBOOK.define('ui/hud', { TABS, uic, create })
 */
(function () {
  'use strict';

  const { PLANKS } = PODBOOK.require('config/world-map');
  const { rd } = PODBOOK.require('art/draw-kit');

${pure.join('\n')}

  /**
   * @param {object} deps
   * @param {() => object} deps.core  returns the core handle P (meter reads P.esc)
   * @param {object} deps.W           the prototype's world state (bridge, avatar, style)
   */
  function create({ core, W }) {
${markup}

    return { chipsHtml, jumpHtml, navHtml, langHtml };
  }

  PODBOOK.define('ui/hud', { TABS, uic, create });
})();
`;

/* ---------------------------------------------------------------- book.js */
const replace = (a, b, newLines) => { lines = [...lines.slice(0, a), ...newLines, ...lines.slice(b + 1)]; };
replace(iStart, iLang, [
  '  /* ---------- header and dock (HUD): ui/hud.js. Resource meters, HU/RO toggle, jump button, dock and side-rail icons.',
  '   * It wraps the shared nav / chip / lang / jump markup; ids, actions, labels and destinations are unchanged. */',
  "  const { TABS, uic } = PODBOOK.require('ui/hud');",
  "  const { chipsHtml, jumpHtml, navHtml, langHtml } = PODBOOK.require('ui/hud').create({ core: () => P, W });"
]);
const text = lines.join('\n');
for (const gone of ['const UIC = {', 'const GUIC =', 'const meter =', 'function navHtml', 'const swapIc']) {
  if (text.includes(gone)) throw new Error('book.js still contains ' + gone);
}

fs.mkdirSync(path.join(APP, 'ui'), { recursive: true });
fs.writeFileSync(path.join(APP, 'ui', 'hud.js'), moduleText);
fs.writeFileSync(bookPath, text);
const count = t => t.split('\n').length - (t.endsWith('\n') ? 1 : 0);
console.log('book.js now', count(text), 'lines; ui/hud.js', count(moduleText), 'lines');
