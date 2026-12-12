// One-off Phase 7 Batch D step: move three self-contained parts of book.js into modules, verbatim:
//   ui/icons.js        the interface icon set (IC outline icons, GI library map, icon(), TIME_IC, WX_IC)
//   art/scene-kit.js   the picture-book drawing kit (snow and ground helpers, generic buildings, villagers, animals)
//   art/landmarks.js   the named landmarks (bakery … lamp) and the top-down bridge
// Every identifier the moved code uses that book.js declares must be provided explicitly (module requires or
// create() dependencies); the script stops otherwise. Code moves as text; only wrappers and comments are new.
import fs from 'node:fs';
import path from 'node:path';

const APP = process.argv[2];
if (!APP) throw new Error('usage: node extract-batch-d1.mjs <app folder>');
const bookPath = path.join(APP, 'book.js');
const src = fs.readFileSync(bookPath, 'utf8');
if (src.includes('\r')) throw new Error('book.js has CR characters; expected LF only');
let lines = src.split('\n');

const findIn = (start, from = 0) => {
  const hits = [];
  lines.forEach((l, i) => { if (i >= from && l.trim().startsWith(start)) hits.push(i); });
  if (hits.length !== 1) throw new Error(`anchor "${start}" found ${hits.length} times`);
  return hits[0];
};
const expect = (cond, msg) => { if (!cond) throw new Error('layout check failed: ' + msg); };
const take = (a, b) => lines.slice(a, b + 1);
const indent = (arr, n) => arr.map(l => (l ? ' '.repeat(n) + l : l));
const replace = (a, b, newLines) => { lines = [...lines.slice(0, a), ...newLines, ...lines.slice(b + 1)]; };

/** Identifiers used as code (not in comments, string text, template text, property names or object keys). */
function codeIdentifiers(text) {
  let out = '', i = 0;
  const stack = [];   // template nesting: each entry counts open braces inside a ${ … }
  let mode = 'code';
  const regexAllowed = () => {   // a "/" starts a regex literal after an operator, an opening bracket or a keyword
    const prev = out.trimEnd();
    if (!prev) return true;
    if (/(^|[^\w$])(return|typeof|case|in|of|delete|void|throw|new|else|do)$/.test(prev)) return true;
    return /[(,=:[!&|?{};+\-*%<>~^]$/.test(prev);
  };
  while (i < text.length) {
    const c = text[i], n = text[i + 1];
    if (mode === 'code') {
      if (c === '/' && n === '/') { while (i < text.length && text[i] !== '\n') i++; continue; }
      if (c === '/' && n === '*') { i = text.indexOf('*/', i + 2) + 2; continue; }
      if (c === '/' && regexAllowed()) {   // skip the regex literal and its flags
        let cls = false; i++;
        while (i < text.length && (text[i] !== '/' || cls)) { if (text[i] === '\\') i++; else if (text[i] === '[') cls = true; else if (text[i] === ']') cls = false; i++; }
        i++; while (/[a-z]/.test(text[i] || '')) i++;
        out += ' 0 '; continue;
      }
      if (c === "'" || c === '"') { const q = c; i++; while (i < text.length && text[i] !== q) { if (text[i] === '\\') i++; i++; } i++; out += ' 0 '; continue; }
      if (c === '`') { mode = 'tpl'; i++; out += ' '; continue; }
      if (stack.length && c === '{') stack[stack.length - 1]++;
      if (stack.length && c === '}') { if (stack[stack.length - 1] === 0) { stack.pop(); mode = 'tpl'; i++; out += ' '; continue; } stack[stack.length - 1]--; }
      out += c; i++; continue;
    }
    // template text
    if (c === '\\') { i += 2; continue; }
    if (c === '`') { mode = 'code'; i++; out += ' 0 '; continue; }
    if (c === '$' && n === '{') { stack.push(0); mode = 'code'; i += 2; out += ' '; continue; }
    i++;
  }
  const ids = new Set();
  for (const m of out.matchAll(/[A-Za-z_$][\w$]*/g)) {
    const before = out.slice(0, m.index).trimEnd(), after = out.slice(m.index + m[0].length).trimStart();
    if (before.endsWith('.') && !before.endsWith('...')) continue;                       // property access
    if (after.startsWith(':') && !after.startsWith('::') && /[{,]$/.test(before)) continue;   // object key
    ids.add(m[0]);
  }
  return ids;
}
/** Top-level names book.js declares (2-space indent inside its IIFE). */
function topLevelNames(all) {
  const names = new Map();
  all.forEach((l, i) => {
    let m = l.match(/^  function\s+([A-Za-z_$][\w$]*)/);
    if (m) { names.set(m[1], i); return; }
    m = l.match(/^  (?:const|let|var)\s+(.*)$/);
    if (!m) return;
    let head = m[1];
    if (head.startsWith('{')) {
      for (let j = i + 1; !head.includes('}') && j < all.length; j++) head += ' ' + all[j];   // multi-line destructure
      head.slice(1, head.indexOf('}')).split(',').map(s => s.trim().split(/[:\s=]/).pop()).filter(Boolean).forEach(n => names.set(n, i));
      return;
    }
    // const a = …, b = … (only names at bracket depth 0)
    let depth = 0, tok = '', expectName = true;
    for (const ch of head) {
      if ('([{'.includes(ch)) depth++;
      if (')]}'.includes(ch)) depth--;
      if (depth === 0 && expectName && /[\w$]/.test(ch)) { tok += ch; continue; }
      if (expectName && tok) { names.set(tok, i); tok = ''; expectName = false; }
      if (depth === 0 && ch === ',') expectName = true;
      if (ch === '`' || ch === "'" || ch === '"') break;   // stop at the first string: good enough for these heads
    }
    if (tok) names.set(tok, i);
  });
  return names;
}
function checkDeps(what, blockText, provided, declaredHere, localShadows = []) {
  const book = topLevelNames(lines);
  const used = codeIdentifiers(blockText);
  // Names the block declares locally (shadowing a book.js name): allowed only when the local declaration is there.
  localShadows.forEach(n => expect(new RegExp(`(const|let)\\s+${n}\\s*=`).test(blockText), `${what}: ${n} is declared locally`));
  const missing = [...used].filter(x => book.has(x) && !declaredHere.includes(x) && !provided.includes(x) && !localShadows.includes(x));
  if (missing.length) throw new Error(`${what}: uses book.js names that are not provided: ${missing.join(', ')}`);
  return [...used].filter(x => provided.includes(x));
}

/* ================================================================ 1. art/landmarks.js (bottom-up: last block first) */
const LAND_NAMES = ['bakery', 'well', 'mill', 'hives', 'crow', 'boat', 'sign', 'tower', 'fountain', 'stalls', 'gate', 'haystack', 'nest', 'poplar', 'lamp', 'bridgeMap'];
const KIT_NAMES = ['snowy', 'SEASON_G', 'groundC', 'shadowAt', 'snowOn', 'snowCap', 'bld', 'roofFor', 'SKINS', 'TOPS', 'folk', 'hen', 'sheep', 'stork', 'duck'];
const MAP_NAMES = ['PLANKS', 'WELL', 'BAKERY', 'MILL', 'HIVES', 'CROW', 'BOAT', 'SIGN', 'TOWER', 'FOUNTAIN', 'STALLS', 'GATE', 'NEST'];
{
  const a = findIn('/* ---- landmarks: each one says what it is for ---- */');
  const b = findIn('function bridgeMap(b) {');
  let end = b; while (lines[end] !== '  }') end++;
  expect(lines[end + 1] === '' && lines[end + 2] === '  let TREES = null;', 'bridgeMap is the last landmark, then TREES');
  expect(lines[a - 1] === '', 'blank line before the landmarks comment');
  const block = take(a, end);
  const names = topLevelNames(block.map(l => l));
  LAND_NAMES.forEach(n => expect(names.has(n), 'landmark block declares ' + n));
  // stalls() has its own local X (stall position) and flowers (stall goods); they shadow book.js names as before.
  const usedKit = checkDeps('landmarks', block.join('\n'), [...KIT_NAMES, ...MAP_NAMES, 'K', 'RP', 'rd', 'W'], LAND_NAMES, ['X', 'flowers']);
  const kitUsed = KIT_NAMES.filter(n => usedKit.includes(n)), mapUsed = MAP_NAMES.filter(n => usedKit.includes(n));
  const moduleText = `/*
 * POD Design Lab · Opus prototype · named landmarks of the world map, each drawn so that it says what it is for: the
 * bakery (bread and oven smoke while open), well, mill, beehives, scarecrow, boat, signpost, bell tower, fountain,
 * market stalls, carved gate, haystacks, stork nest, poplars, lamps, and the top-down bridge with its planks.
 * Moved verbatim from book.js in Phase 7 (Batch D). Positions are in config/world-map.js; book.js mapArt() places
 * and depth-sorts them, and the bridge cinematic reuses some of them.
 *
 *   create({ W, kit }) → { ${LAND_NAMES.join(', ')} }
 *     W     the prototype's world state (life ambience for the stork nest, freshly laid planks)
 *     kit   art/scene-kit.js (snow helpers, generic buildings, villagers)
 *
 * Module: PODBOOK.define('art/landmarks', { create })
 */
(function () {
  'use strict';

  const { K } = PODBOOK.require('config/art-palette');
  const { ${mapUsed.join(', ')} } = PODBOOK.require('config/world-map');

  /**
   * @param {object} deps
   * @param {object} deps.W    world state
   * @param {object} deps.kit  art/scene-kit.js instance
   */
  function create({ W, kit }) {
    const { ${kitUsed.join(', ')} } = kit;

${indent(block, 2).join('\n')}

    return { ${LAND_NAMES.join(', ')} };
  }

  PODBOOK.define('art/landmarks', { create });
})();
`;
  for (const n of ['rd', 'RP']) if (usedKit.includes(n)) throw new Error('landmarks uses ' + n + ': add it to the module requires');
  fs.mkdirSync(path.join(APP, 'art'), { recursive: true });
  fs.writeFileSync(path.join(APP, 'art', 'landmarks.js.next'), moduleText);
  replace(a, end, [
    '  /* ---- landmarks: art/landmarks.js (bakery, well, mill, hives, crow, boat, sign, tower, fountain, stalls, gate,',
    '   * haystack, nest, poplar, lamp, and the top-down bridge) ---- */',
    `  const { ${LAND_NAMES.join(', ')} } = PODBOOK.require('art/landmarks').create({ W, kit: KIT });`
  ]);
}

/* ================================================================ 2. art/scene-kit.js */
{
  const a = findIn('/** Snow on the ground: falling snow, or a cold winter');
  const b = findIn('const duck = (x, y, d, c = K.teal) =>');
  let end = b; while (!lines[end].endsWith('`;')) end++;
  expect(lines[end + 1] === '' && lines[end + 2].startsWith('  /* ---- landmarks: art/landmarks.js'), 'duck ends the kit, then the landmarks');
  expect(lines[a - 1].startsWith("  const { rd, gStops, STAR_D } = PODBOOK.require('art/draw-kit');"), 'kit follows the draw-kit require');
  const block = take(a, end);
  const names = topLevelNames(block);
  KIT_NAMES.forEach(n => expect(names.has(n), 'kit block declares ' + n));
  const used = checkDeps('scene kit', block.join('\n'), ['K', 'RP', 'rd', 'W'], KIT_NAMES);
  const moduleText = `/*
 * POD Design Lab · Opus prototype · the picture-book drawing kit shared by every map drawing: snow cover (snowy,
 * snowOn, snowCap), seasonal ground colours (SEASON_G, groundC), soft contact shadows, generic 3/4-view buildings
 * (bld, roofFor), villagers (folk with SKINS and TOPS) and small animals (hen, sheep, stork, duck).
 * Art rules (ART_BIBLE.md): flat two-tone shapes, one light from the top-left, no outlines or gradients.
 * Moved verbatim from book.js in Phase 7 (Batch D).
 *
 *   create({ W }) → { ${KIT_NAMES.join(', ')} }
 *     W   the prototype's world state; snowy() and groundC() read the current weather (W.wx)
 *
 * Module: PODBOOK.define('art/scene-kit', { create })
 */
(function () {
  'use strict';

  const { ${['K', 'RP'].filter(n => used.includes(n)).join(', ')} } = PODBOOK.require('config/art-palette');
  const { rd } = PODBOOK.require('art/draw-kit');

  /**
   * @param {object} deps
   * @param {object} deps.W  world state
   */
  function create({ W }) {
${indent(block, 2).join('\n')}

    return { ${KIT_NAMES.join(', ')} };
  }

  PODBOOK.define('art/scene-kit', { create });
})();
`;
  fs.writeFileSync(path.join(APP, 'art', 'scene-kit.js.next'), moduleText);
  replace(a, end, [
    '  /* Drawing kit (snow and ground helpers, generic buildings, villagers, animals): art/scene-kit.js */',
    "  const KIT = PODBOOK.require('art/scene-kit').create({ W });",
    `  const { ${KIT_NAMES.join(', ')} } = KIT;`
  ]);
}

/* ================================================================ 3. ui/icons.js */
{
  const a = findIn('/* ================================================================== icons (24px grid, 2px stroke) */');
  const ic = findIn('const IC = {');
  const tIc = findIn("const TIME_IC = { dawn: 'dawn', day: 'sun', dusk: 'dusk', night: 'moon' };");
  const wx = findIn("const wxIcon = w => (w.condition === 'sunny' && timeNow() === 'night' ? 'moon' : WX_IC[w.condition]);");
  const wxIc = findIn("const WX_IC = { sunny: 'sun', cloudy: 'cloud', rain: 'rain', snow: 'snow', wind: 'wind', fog: 'fog', storm: 'storm' };");
  expect(ic === a + 1 && wx === tIc + 1 && wxIc === wx + 1 && lines[wxIc + 1] === '', 'icon section layout');
  const moved = [...take(ic, tIc), lines[wxIc]];
  checkDeps('icons', moved.join('\n'), [], ['IC', 'GI', 'icon', 'TIME_IC', 'WX_IC']);
  const moduleText = `/*
 * POD Design Lab · Opus prototype · interface icons (24 px grid, 2 px stroke). icon(key) draws the illustrated POD
 * library icon (game-ui.js, PODGUI) when it has one and the outline icon from IC otherwise. book.js adds more outline
 * icons to IC with Object.assign (the living-world section), so IC is exported as the same object.
 * Moved verbatim from book.js in Phase 7 (Batch D).
 *
 *   IC            outline icon paths by key
 *   GI            our key → POD library icon name
 *   icon(key, cls)  the SVG markup, decorative (aria-hidden); the label always comes from the surrounding text
 *   TIME_IC       time of day → icon key; WX_IC weather condition → icon key
 *
 * Module: PODBOOK.define('ui/icons', { IC, GI, icon, TIME_IC, WX_IC })
 */
(function () {
  'use strict';

${moved.join('\n')}

  PODBOOK.define('ui/icons', { IC, GI, icon, TIME_IC, WX_IC });
})();
`;
  fs.mkdirSync(path.join(APP, 'ui'), { recursive: true });
  fs.writeFileSync(path.join(APP, 'ui', 'icons.js.next'), moduleText);
  replace(a, wxIc, [
    '  /* ================================================================== interface icons: ui/icons.js */',
    "  const { IC, icon, TIME_IC, WX_IC } = PODBOOK.require('ui/icons');",
    lines[wx]
  ]);
}

/* ================================================================ write (only after every check passed) */
const text = lines.join('\n');
for (const gone of ['function bakery', 'function bld', 'const snowy =', 'const IC = {', 'const GI =']) if (text.includes(gone)) throw new Error('book.js still contains ' + gone);
for (const [tmp, fin] of [['art/landmarks.js.next', 'art/landmarks.js'], ['art/scene-kit.js.next', 'art/scene-kit.js'], ['ui/icons.js.next', 'ui/icons.js']]) {
  fs.renameSync(path.join(APP, tmp), path.join(APP, fin));
}
fs.writeFileSync(bookPath, text);
const count = t => t.split('\n').length - (t.endsWith('\n') ? 1 : 0);
console.log('book.js now', count(text), 'lines;', ['art/landmarks.js', 'art/scene-kit.js', 'ui/icons.js'].map(f => `${f} ${count(fs.readFileSync(path.join(APP, f), 'utf8'))}`).join('; '));
