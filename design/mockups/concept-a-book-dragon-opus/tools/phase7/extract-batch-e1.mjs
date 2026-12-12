// One-off Phase 7 Batch E step: move two companion and motion features out of book.js, verbatim:
//   features/companion-growth.js  Podi's growth arc (stage rules, evolution sheet), travel between lessons (walk or
//                                 fly) and the Design Lab growth rows and actions
//   features/bridge-cinematic.js  the "The bridge" cinematic (scene art, timeline, sound, skip and end)
// Every identifier the moved code uses that book.js declares must be provided explicitly; the script stops otherwise.
// Code moves as text. New are only the wrappers, comments and `const P = core();` lines: the core handle exists only
// from the first render, so each function that uses it reads it when it runs. A scope check proves that every use of
// P inside the modules sees one of those lines. Nothing is written unless every check passes.
import fs from 'node:fs';
import path from 'node:path';

const APP = process.argv[2];
if (!APP) throw new Error('usage: node extract-batch-e1.mjs <app folder>');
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
/** Exact text replacement that must match exactly once. */
const once = (text, from, to, what) => {
  const n = text.split(from).length - 1;
  if (n !== 1) throw new Error(`${what}: "${from.slice(0, 70)}" found ${n} times`);
  return text.replace(from, () => to);
};

const REGEX_AFTER = /[(,=:[!&|?{};+\-*%<>~^]$/, REGEX_KEYWORD = /(^|[^\w$])(return|typeof|case|in|of|delete|void|throw|new|else|do)$/;
function skipRegex(text, i) {   // i at the opening "/"; returns the index after the flags
  let cls = false; i++;
  while (i < text.length && (text[i] !== '/' || cls)) { if (text[i] === '\\') i++; else if (text[i] === '[') cls = true; else if (text[i] === ']') cls = false; i++; }
  i++; while (/[a-z]/.test(text[i] || '')) i++;
  return i;
}
/** Identifiers used as code (not in comments, string text, template text, regex literals, property names or keys). */
function codeIdentifiers(text) {
  let out = '', i = 0, mode = 'code';
  const stack = [];
  while (i < text.length) {
    const c = text[i], n = text[i + 1];
    if (mode === 'code') {
      if (c === '/' && n === '/') { while (i < text.length && text[i] !== '\n') i++; continue; }
      if (c === '/' && n === '*') { i = text.indexOf('*/', i + 2) + 2; continue; }
      if (c === '/') { const prev = out.trimEnd(); if (!prev || REGEX_KEYWORD.test(prev) || REGEX_AFTER.test(prev)) { i = skipRegex(text, i); out += ' 0 '; continue; } }
      if (c === "'" || c === '"') { const q = c; i++; while (i < text.length && text[i] !== q) { if (text[i] === '\\') i++; i++; } i++; out += ' 0 '; continue; }
      if (c === '`') { mode = 'tpl'; i++; out += ' '; continue; }
      if (stack.length && c === '{') stack[stack.length - 1]++;
      if (stack.length && c === '}') { if (stack[stack.length - 1] === 0) { stack.pop(); mode = 'tpl'; i++; out += ' '; continue; } stack[stack.length - 1]--; }
      out += c; i++; continue;
    }
    if (c === '\\') { i += 2; continue; }
    if (c === '`') { mode = 'code'; i++; out += ' 0 '; continue; }
    if (c === '$' && n === '{') { stack.push(0); mode = 'code'; i += 2; out += ' '; continue; }
    i++;
  }
  const ids = new Set();
  for (const m of out.matchAll(/[A-Za-z_$][\w$]*/g)) {
    const before = out.slice(0, m.index).trimEnd(), after = out.slice(m.index + m[0].length).trimStart();
    if (before.endsWith('.') && !before.endsWith('...')) continue;
    if (after.startsWith(':') && !after.startsWith('::') && /[{,]$/.test(before)) continue;
    ids.add(m[0]);
  }
  return ids;
}
/** Line numbers (1-based, in `text`) where P is used outside every brace scope that declares `const P = core();`. */
function freeCoreUses(text) {
  const bad = [], scopes = [false], tpl = [];
  let out = '', i = 0, mode = 'code';
  const lineAt = k => text.slice(0, k).split('\n').length;
  while (i < text.length) {
    const c = text[i], n = text[i + 1];
    if (mode === 'tpl') {
      if (c === '\\') { i += 2; continue; }
      if (c === '`') { mode = 'code'; i++; out += ' 0 '; continue; }
      if (c === '$' && n === '{') { tpl.push(0); mode = 'code'; i += 2; out += ' ('; continue; }
      i++; continue;
    }
    if (c === '/' && n === '/') { while (i < text.length && text[i] !== '\n') i++; continue; }
    if (c === '/' && n === '*') { i = text.indexOf('*/', i + 2) + 2; continue; }
    if (c === '/') { const prev = out.trimEnd(); if (!prev || REGEX_KEYWORD.test(prev) || REGEX_AFTER.test(prev)) { i = skipRegex(text, i); out += ' 0 '; continue; } }
    if (c === "'" || c === '"') { const q = c; i++; while (i < text.length && text[i] !== q) { if (text[i] === '\\') i++; i++; } i++; out += ' 0 '; continue; }
    if (c === '`') { mode = 'tpl'; i++; continue; }
    if (c === '{') { if (tpl.length) tpl[tpl.length - 1]++; scopes.push(false); out += c; i++; continue; }
    if (c === '}') {
      if (tpl.length && tpl[tpl.length - 1] === 0) { tpl.pop(); mode = 'tpl'; i++; out += ') '; continue; }
      if (tpl.length) tpl[tpl.length - 1]--;
      scopes.pop(); out += c; i++; continue;
    }
    if (/[A-Za-z_$]/.test(c)) {
      let j = i; while (j < text.length && /[\w$]/.test(text[j])) j++;
      const id = text.slice(i, j), before = out.trimEnd();
      if (id === 'const' && text.startsWith('const P = core();', i)) scopes[scopes.length - 1] = true;
      if (id === 'P' && !(before.endsWith('.') && !before.endsWith('...'))) {
        const isKey = text.slice(j).trimStart().startsWith(':') && /[{,]$/.test(before);
        if (!isKey && !scopes.some(Boolean)) bad.push(lineAt(i));
      }
      out += id; i = j; continue;
    }
    out += c; i++;
  }
  return bad;
}
/** Top-level names book.js declares (2-space indent inside its IIFE), multi-line destructures included. */
function topLevelNames(all) {
  const names = new Map();
  all.forEach((l, i) => {
    let m = l.match(/^  function\s+([A-Za-z_$][\w$]*)/);
    if (m) { names.set(m[1], i); return; }
    m = l.match(/^  (?:const|let|var)\s+(.*)$/);
    if (!m) return;
    let head = m[1];
    if (head.startsWith('{')) {
      for (let j = i + 1; !head.includes('}') && j < all.length; j++) head += ' ' + all[j];
      head.slice(1, head.indexOf('}')).split(',').map(s => s.trim().split(/[:\s=]/).pop()).filter(Boolean).forEach(n => names.set(n, i));
      return;
    }
    let depth = 0, tok = '', expectName = true;
    for (const ch of head) {
      if ('([{'.includes(ch)) depth++;
      if (')]}'.includes(ch)) depth--;
      if (depth === 0 && expectName && /[\w$]/.test(ch)) { tok += ch; continue; }
      if (expectName && tok) { names.set(tok, i); tok = ''; expectName = false; }
      if (depth === 0 && ch === ',') expectName = true;
      if (ch === '`' || ch === "'" || ch === '"') break;
    }
    if (tok) names.set(tok, i);
  });
  return names;
}
function checkDeps(what, blockText, provided, declaredHere, localShadows = []) {
  const book = topLevelNames(lines);
  const used = codeIdentifiers(blockText);
  localShadows.forEach(n => expect(new RegExp(`(const|let)\\s+${n}\\s*=`).test(blockText), `${what}: ${n} is declared locally`));
  const missing = [...used].filter(x => book.has(x) && !declaredHere.includes(x) && !provided.includes(x) && !localShadows.includes(x));
  if (missing.length) throw new Error(`${what}: uses book.js names that are not provided: ${missing.join(', ')}`);
  const unused = provided.filter(x => !used.has(x));
  if (unused.length) throw new Error(`${what}: provides names it does not use: ${unused.join(', ')}`);
}
/** Names a block declares at its top level (block lines at book.js indentation). */
const blockNames = block => [...topLevelNames(block).keys()];

const written = [];
const out = (rel, text) => { fs.mkdirSync(path.dirname(path.join(APP, rel)), { recursive: true }); fs.writeFileSync(path.join(APP, rel + '.next'), text); written.push(rel); };

/* ================================================================ 1. features/companion-growth.js (lower in the file) */
const GROW_EXPORTS = ['syncDragon', 'applyDone', 'growLine', 'dragonLab', 'openEvo', 'finishEvo', 'evoHTML', 'anchor', 'walkD'];
const GROW_DEPS = ['W', 'actions', 'applyStage', 'arrive', 'walk', 'refocus', 'sfx', 'reduced'];
{
  const a = findIn('/* ================================================================== Dragon Podi: growth arc */');
  const stop = findIn("/** Shown only while the device's reduced-motion request is what keeps the map still");
  const end = stop - 2;
  expect(lines[end] === '  });' && lines[end + 1] === '', 'the growth block ends with the Design Lab actions, then a blank line');
  expect(lines[a + 1] === '  /* Growth thresholds and movement per stage: config/evolution.js. */', 'growth header');
  expect(lines[a + 2] === "  const { DSTAGE_AT, FIRST_AT, MOVE } = PODBOOK.require('config/evolution');", 'evolution require');
  const block = take(a, end);
  const names = blockNames(block);
  [...GROW_EXPORTS, 'cleared', 'stageOf', 'dName', 'nextIn', 'flight'].forEach(n => expect(names.includes(n), 'growth block declares ' + n));
  // flight() keeps its own local seg (path segment lengths); it shadows the Design Lab seg() as before.
  checkDeps('growth', block.join('\n'), [...GROW_DEPS, 'P', 'MW', 'MH', 'N', 'rd', 'icon'], names, ['seg']);

  // module level: the evolution require and the two pure rules (unit-testable); everything else inside create()
  const STAGE_OF = '  const stageOf = n => DSTAGE_AT[Math.max(0, Math.min(DSTAGE_AT.length - 1, n))];';
  const NEXT_IN = '  function nextIn(stage, n) { const nx = FIRST_AT[stage + 1]; return nx == null ? 0 : Math.max(1, nx - n); }';
  expect(block.filter(l => l === STAGE_OF).length === 1 && block.filter(l => l === NEXT_IN).length === 1, 'stageOf and nextIn lines');
  let body = block.slice(3).filter(l => l !== STAGE_OF && l !== NEXT_IN).join('\n');
  body = once(body, "  const cleared = () => P.LESSONS.filter(l => P.S.status[l.id] === 'done').length;",
    "  const cleared = () => { const P = core(); return P.LESSONS.filter(l => P.S.status[l.id] === 'done').length; };", 'cleared');
  body = once(body, "  const dName = k => P.t('ds_' + k);", "  const dName = k => { const P = core(); return P.t('ds_' + k); };", 'dName');
  for (const head of ['function applyDone(n) {', 'function growLine() {', 'function dragonLab(sfxId) {', 'function openEvo() {', 'function finishEvo() {', 'function evoHTML() {', 'function walkD(el, from, to, red) {']) {
    body = once(body, `\n  ${head}\n`, `\n  ${head}\n    const P = core();\n`, head);
  }
  body = once(body, "  const anchor = (el, i) => { if (el && P.LESSONS[i])", "  const anchor = (el, i) => { const P = core(); if (el && P.LESSONS[i])", 'anchor');
  body = once(body, '    dstage(el) { W.suppressCine = true;', '    dstage(el) { const P = core(); W.suppressCine = true;', 'dstage');
  body = once(body, '    dmove() {\n', '    dmove() {\n      const P = core();\n', 'dmove');

  const moduleText = `/*
 * POD Design Lab · Opus prototype · Podi's growth arc and travel. Podi grows with the checkpoints the learner clears
 * (thresholds in config/evolution.js). The form the learner has seen lags the lesson count until its evolution moment
 * has played: a short, skippable sheet (anticipation, one soft bloom, the new form). Movement between lessons follows
 * the growth stage: Podi walks with the learner, and the winged form flies with the learner on its back (with a
 * victory lap over the town once every lesson is done). The Design Lab rows jump to any stage, replay an evolution or
 * replay the last move.
 * Moved verbatim from book.js in Phase 7 (Batch E). New are only this wrapper, its comments and the
 * \`const P = core();\` lines.
 *
 *   stageOf(n)          growth stage for n cleared checkpoints
 *   nextIn(stage, n)    checkpoints left until the stage after \`stage\` (0 at the final stage)
 *   create({ core, ${GROW_DEPS.join(', ')} })
 *     → { ${GROW_EXPORTS.join(', ')} }
 *     core        () => the shared core handle (null before the first render)
 *     W           the prototype's world state; create() adds the growth fields (dstage, evo, pendingWalk, …)
 *     actions     book.js action map; create() adds dstage, evoplay and dmove
 *     applyStage  Design Lab stage presets (applyDone() uses them)
 *     walk        walking between two checkpoints (the forms before the winged one, and reduced motion)
 *     arrive      what runs when the marker reaches a checkpoint (called when a flight lands)
 *     refocus, sfx, reduced   focus restore, sound effects, reduced-motion check
 *   Creating it also makes DRAGON.current() report the stage the learner has seen.
 *
 * Module: PODBOOK.define('features/companion-growth', { stageOf, nextIn, create })
 */
(function () {
  'use strict';

${lines[a + 1]}
${lines[a + 2]}
  const { MW, MH, N } = PODBOOK.require('config/world-map');
  const { rd } = PODBOOK.require('art/draw-kit');
  const { icon } = PODBOOK.require('ui/icons');

  /** Growth stage for n cleared checkpoints, and checkpoints left until the next stage (pure rules). */
${STAGE_OF}
${NEXT_IN}

  /**
   * @param {object} deps  see the header
   */
  function create({ core, ${GROW_DEPS.join(', ')} }) {
${indent(body.split('\n'), 2).join('\n')}

    return { ${GROW_EXPORTS.join(', ')} };
  }

  PODBOOK.define('features/companion-growth', { stageOf, nextIn, create });
})();
`;
  const free = freeCoreUses(moduleText);
  if (free.length) throw new Error('companion-growth: P used without const P = core() at module lines ' + free.join(', '));
  out('features/companion-growth.js', moduleText);
  replace(a, end, [
    '  /* ================================================================== Dragon Podi: growth arc and travel: features/companion-growth.js',
    '   * The stage Podi shows (it lags the lesson count until its evolution moment has played), the evolution sheet,',
    '   * walking or flying between lessons, and the Design Lab growth rows. Creating it adds the growth fields to W,',
    '   * DRAGON.current() and the dstage, evoplay and dmove actions. */',
    "  const { MOVE } = PODBOOK.require('config/evolution');   // marker pose per growth stage (marker())",
    `  const { ${GROW_EXPORTS.join(', ')} } =`,
    `    PODBOOK.require('features/companion-growth').create({ core: () => P, ${GROW_DEPS.join(', ')} });`
  ]);
}

/* ================================================================ 2. features/bridge-cinematic.js */
const CINE_EXPORTS = ['startCine', 'endCine', 'cineHTML'];
const CINE_DEPS = ['W', 'WX', 'AUD', 'kit', 'poplar', 'tower', 'treeArt', 'FLOWER_C', 'timeNow', 'gearCond', 'reduced', 'refocus', 'updateScape'];
const CINE_KIT = ['TOPS', 'bld', 'duck', 'folk'];
{
  const a = findIn('/* ================================================================== cinematic: "The bridge" (Living Picture-Book)');
  const next = findIn('/* ================================================================== progression previews (Design Lab) */');
  const end = next - 2;
  expect(lines[end] === '  }' && lines[end + 1] === '', 'cineHTML ends the cinematic block, then a blank line');
  const block = take(a, end);
  const names = blockNames(block);
  [...CINE_EXPORTS, 'CINE', 'runCine', 'cineAudio', 'seqWindows', 'layer', 'cineScene', 'cineFg'].forEach(n => expect(names.includes(n), 'cinematic block declares ' + n));
  checkDeps('cinematic', block.join('\n'), [...CINE_DEPS.filter(n => n !== 'kit'), ...CINE_KIT, 'P', 'K', 'rd', 'icon'], names);
  // every statement at the block's top level only declares (no work at creation time, so it may be created later)
  block.forEach((l, i) => { if (/^  [^ /*}]/.test(l)) expect(/^  (const|function) /.test(l), `cinematic top-level line ${i + 1} only declares: ${l.slice(0, 60)}`); });

  let body = block.join('\n');
  body = once(body, '\n  function startCine(id) {\n', '\n  function startCine(id) {\n    const P = core();\n', 'startCine');
  body = once(body, '\n  function cineHTML() {\n', '\n  function cineHTML() {\n    const P = core();\n', 'cineHTML');

  const moduleText = `/*
 * POD Design Lab · Opus prototype · the bridge cinematic ("The bridge", Living Picture-Book): when the learner finishes
 * the bridge, the map zooms onto the avatar and an illustrated, layered scene plays (keystone plank, the crossing, the
 * town revealed, the celebration). Skippable at any moment; reduced motion shows the final frame only. Its timeline
 * is described in the comment at the top of create().
 * Moved verbatim from book.js in Phase 7 (Batch E). New are only this wrapper, its comments and the
 * \`const P = core();\` lines.
 *
 *   create({ core, ${CINE_DEPS.join(', ')} })
 *     → { ${CINE_EXPORTS.join(', ')} }
 *     core          () => the shared core handle (null before the first render)
 *     W, WX         world state and the weather service (weather, season and time apply to the scene)
 *     AUD           the audio adapter (PODAUDIO) or null; all cinematic sound runs in its cine group
 *     kit           art/scene-kit.js instance (villagers, buildings, ducks); poplar, tower from art/landmarks.js
 *     treeArt, FLOWER_C, timeNow, gearCond, reduced   map tree art, flower colours, time of day, weather outfit, motion
 *     refocus, updateScape   focus restore after the end, ambience switch when the scene crosses into the town
 *   startCine(id) opens it (overlay type 'cine'), cineHTML() draws it, endCine() runs when the overlay closes.
 *
 * Module: PODBOOK.define('features/bridge-cinematic', { create })
 */
(function () {
  'use strict';

  const { K } = PODBOOK.require('config/art-palette');
  const { rd } = PODBOOK.require('art/draw-kit');
  const { icon } = PODBOOK.require('ui/icons');

  /**
   * @param {object} deps  see the header
   */
  function create({ core, ${CINE_DEPS.join(', ')} }) {
    const { ${CINE_KIT.join(', ')} } = kit;

${indent(body.split('\n'), 2).join('\n')}

    return { ${CINE_EXPORTS.join(', ')} };
  }

  PODBOOK.define('features/bridge-cinematic', { create });
})();
`;
  const free = freeCoreUses(moduleText);
  if (free.length) throw new Error('bridge-cinematic: P used without const P = core() at module lines ' + free.join(', '));
  out('features/bridge-cinematic.js', moduleText);
  replace(a, end, [
    '  /* ================================================================== cinematic "The bridge": features/bridge-cinematic.js',
    '   * Created after the audio adapter below, because it plays its own sound (AUD). */'
  ]);
  // create() after the audio adapter and the roleplay connection
  const conn = findIn('if (window.PODRP) PODRP.connect({ sfx, audio: AUD,');
  expect(lines[conn - 1].startsWith('  // Phase 5 roleplay: reuses this audio adapter') && lines[conn - 2].startsWith('  const sfx = '), 'audio adapter layout');
  lines.splice(conn + 1, 0,
    '  // Bridge cinematic (features/bridge-cinematic.js): created here because it plays its sound through AUD.',
    `  const { ${CINE_EXPORTS.join(', ')} } = PODBOOK.require('features/bridge-cinematic').create({`,
    `    core: () => P, ${CINE_DEPS.map(n => (n === 'kit' ? 'kit: KIT' : n)).join(', ')}`,
    '  });');
}

/* ================================================================ write (only after every check passed) */
const text = lines.join('\n');
for (const gone of ['function startCine', 'function cineScene', 'function syncDragon', 'function flight', 'const stageOf']) if (text.includes(gone)) throw new Error('book.js still contains ' + gone);
for (const rel of written) fs.renameSync(path.join(APP, rel + '.next'), path.join(APP, rel));
fs.writeFileSync(bookPath, text);
const count = t => t.split('\n').length - (t.endsWith('\n') ? 1 : 0);
console.log('book.js now', count(text), 'lines;', written.map(f => `${f} ${count(fs.readFileSync(path.join(APP, f), 'utf8'))}`).join('; '));
