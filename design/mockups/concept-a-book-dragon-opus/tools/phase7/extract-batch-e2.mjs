// One-off Phase 7 Batch E step 2 (run after extract-batch-e1.mjs): move the learner's marker out of book.js, verbatim:
//   features/marker.js   the avatar with Podi in its current form, Podi's companion cue and mood, and the walk along
//                        the road between lessons
// The create() call stays where the marker section was. Its sound function (sfx) is declared further down in book.js
// (audio), so it is passed late-bound, as `tryOn` already is for the treasure feature.
// mapExtras() and the treasure wiring stay in book.js. Once the marker has moved, book.js no longer uses MOVE, so the
// require that extract-batch-e1.mjs left for it is removed.
import path from 'node:path';
import fs from 'node:fs';
import { editor, writer, expect, indent, once, codeIdentifiers, freeCoreUses, topLevelNames, lineCount } from './extract-lib.mjs';

const APP = process.argv[2];
if (!APP) throw new Error('usage: node extract-batch-e2.mjs <app folder>');
const ed = editor(path.join(APP, 'book.js'));
const out = writer(APP);
const names = block => [...topLevelNames(block).keys()];
const coreFn = (text, head, pad = '  ') => once(text, `\n${pad}${head}\n`, `\n${pad}${head}\n${pad}  const P = core();\n`, head);

const a = ed.findIn('/* ================================================================== marker: avatar + Podi */');
const mx = ed.findIn('function mapExtras() {');
const tr = ed.findIn("/* Treasures (chest art, discovery rule, map buttons, card, sheet): features/treasure.js.");
const wk = ed.findIn('/** Walk avatar + Podi along the road (and across the bridge) from one lesson to the next. */');
let wEnd = wk + 1; while (ed.lines[wEnd] !== '  }') wEnd++;
expect(ed.lines[wk + 1] === '  function walk(el, from, to, red) {', 'walk follows its comment');
expect(ed.lines[wEnd + 1] === '' && ed.lines[wEnd + 2].startsWith('  /* ================================================================== checkpoints: features/checkpoints.js'), 'walk ends the marker section');
expect(ed.lines[mx - 1] === '' && ed.lines[mx - 2] === '  }' && ed.lines[tr + 2] === '' && tr + 3 === wk, 'marker, mapExtras, treasure wiring, walk');
expect(ed.lines[a + 1].startsWith("  /** Podi's contextual companion cue") && ed.lines[a + 2].startsWith('  const PODI_CUE = ') &&
  ed.lines[a + 3].startsWith('  const podiCue = ') && ed.lines[a + 4].startsWith('  const podiMood = '), 'cue and mood first');
const cue = ed.take(a + 1, a + 4);
const mk = ed.take(a + 5, mx - 2);   // DSIZE comment, DSIZE, marker()
const walk = ed.take(wk, wEnd);
const moved = [...cue, ...mk, ...walk];
const declared = names(moved);
['PODI_CUE', 'podiCue', 'podiMood', 'DSIZE', 'marker', 'walk'].forEach(n => expect(declared.includes(n), 'marker section declares ' + n));
// walk() keeps its own local seg (path segment lengths); it shadows the Design Lab seg() as before.
ed.checkDeps('marker', moved.join('\n'), ['P', 'W', 'MOVE', 'MW', 'MH', 'ROUTE', 'RIDX', 'rd', 'icon', 'gearCond', 'sfx', 'arrive'], declared, ['seg']);
const cueUsed = codeIdentifiers(cue.join('\n'));
expect(!['P', 'W', 'gearCond', 'sfx', 'arrive'].some(n => cueUsed.has(n)), 'cue and mood are pure');

let body = '\n' + [...mk, '', ...walk].join('\n') + '\n';
body = coreFn(body, 'function marker() {');
const text = `/*
 * POD Design Lab · Opus prototype · the learner's marker on the map: the avatar with Podi in its current form (the egg
 * stages are carried by the learner, from the hatchling on Podi walks beside, the winged form is ridden), Podi's small
 * companion cue (from life.js), and the walk along the road and across the bridge from one lesson to the next.
 * The winged form's flight is in features/companion-growth.js (walkD), which uses this walk otherwise.
 * Moved verbatim from book.js in Phase 7 (Batch E). New are only this wrapper, its comments and the
 * \`const P = core();\` line.
 *
 *   podiCue(k), podiMood(k)    Podi's cue icon and mood for a life.js companion state (pure; the hello card uses them)
 *   create({ core, W, gearCond, sfx, arrive }) → { marker, walk }
 *     core       () => the shared core handle (null before the first render)
 *     W          world state: avatar, style, Podi's stage (dstage), life.podi, walk token and end time
 *     gearCond   weather outfit for the avatar; sfx: sound effects (footsteps, wood on the bridge)
 *     arrive     what runs when the marker reaches the lesson
 *     marker()                 the marker markup (POD.register marker)
 *     walk(el, from, to, red)  walk the marker element between two lessons (instant with reduced motion)
 *
 * Module: PODBOOK.define('features/marker', { podiCue, podiMood, create })
 */
(function () {
  'use strict';

  const { MW, MH, ROUTE, RIDX } = PODBOOK.require('config/world-map');
  const { MOVE } = PODBOOK.require('config/evolution');
  const { rd } = PODBOOK.require('art/draw-kit');
  const { icon } = PODBOOK.require('ui/icons');

${cue.join('\n')}

  /**
   * @param {object} deps  see the header
   */
  function create({ core, W, gearCond, sfx, arrive }) {
${indent(body.slice(1, -1).split('\n'), 2).join('\n')}

    return { marker, walk };
  }

  PODBOOK.define('features/marker', { podiCue, podiMood, create });
})();
`;
const free = freeCoreUses(text);
expect(!free.length, 'marker reads P only after const P = core() (lines ' + free.join(', ') + ')');
out.add('features/marker.js', text);

// book.js: walk first (lower), then the cue/mood/marker lines
ed.replace(wk, wEnd + 1, []);   // the walk and the blank line after it
ed.replace(a, mx - 2, [
  '  /* ================================================================== marker: avatar + Podi: features/marker.js',
  "   * The learner's marker (avatar with Podi in its current form), Podi's companion cue and the walk between lessons. */",
  "  const { podiCue, podiMood } = PODBOOK.require('features/marker');",
  "  const { marker, walk } = PODBOOK.require('features/marker').create({ core: () => P, W, gearCond, arrive, sfx: (id, o) => sfx(id, o) });   // sfx: audio, below"
]);
expect(ed.lines[ed.findIn("const TREASURE = PODBOOK.require('features/treasure')") + 1] === '', 'the treasure wiring now ends the marker section');

// MOVE: book.js used it only in marker(); drop the require extract-batch-e1.mjs kept for it
const MOVE_LINE = "  const { MOVE } = PODBOOK.require('config/evolution');   // marker pose per growth stage (marker())";
const mi = ed.lines.indexOf(MOVE_LINE);
expect(mi > 0 && ed.lines.filter(l => l === MOVE_LINE).length === 1, 'the MOVE require from extract-batch-e1.mjs');
ed.lines.splice(mi, 1);
expect(!codeIdentifiers(ed.text()).has('MOVE'), 'book.js no longer uses MOVE');

const textBook = ed.text();
for (const gone of ['function marker()', 'function walk(el', 'const PODI_CUE']) expect(!textBook.includes(gone), 'book.js no longer contains ' + gone);
out.commit();
fs.writeFileSync(ed.file, textBook);
console.log('book.js now', lineCount(textBook), 'lines;', out.files.map(f => `${f} ${lineCount(fs.readFileSync(path.join(APP, f), 'utf8'))}`).join('; '));
