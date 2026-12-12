// One-off Phase 7 Batch D step 2: move four parts of book.js with one-way dependencies into modules, verbatim:
//   art/inhabitants.js        the village cast (LIFE), folk spots, held props and activity poses
//   art/atmosphere.js         the animated layers: lighting, night sky, fauna, weather effects, roof drips
//   ui/world-select.js        the world-selection screen
//   features/avatar-studio.js the avatar studio overlay
// Each create() call stays exactly where its block was, so the order of evaluation does not change.
import path from 'node:path';
import { editor, writer, expect, indent, once, codeIdentifiers, freeCoreUses, topLevelNames, lineCount } from './extract-lib.mjs';

const APP = process.argv[2];
if (!APP) throw new Error('usage: node extract-batch-d2.mjs <app folder>');
const ed = editor(path.join(APP, 'book.js'));
const out = writer(APP);
const names = block => [...topLevelNames(block).keys()];
/** Module-level code must not read book.js state. */
const pure = (what, text, forbidden) => { const used = codeIdentifiers(text); const bad = forbidden.filter(n => used.has(n)); expect(!bad.length, `${what} is pure (uses ${bad.join(', ')})`); };
/** `const f = (…) => expr;` on one line → `const f = (…) => { const P = core(); return expr; };` */
const coreArrow = (text, head) => {
  const lines = text.split('\n').filter(l => l.startsWith(head));
  expect(lines.length === 1 && lines[0].endsWith(';'), 'one-line arrow ' + head.trim());
  return once(text, lines[0], head + '{ const P = core(); return ' + lines[0].slice(head.length, -1) + '; };', head.trim());
};
const coreFn = (text, head, pad = '  ') => once(text, `\n${pad}${head}\n`, `\n${pad}${head}\n${pad}  const P = core();\n`, head);
const HEAD = 'Moved verbatim from book.js in Phase 7 (Batch D). New are only this wrapper, its comments';

/* ================================================================ 1. features/avatar-studio.js (lowest block first) */
{
  const a = ed.findIn('/* ================================================================== overlays: avatar studio + surprise */');
  const end = ed.findIn('/* ================================================================== cinematic: "The bridge"') - 2;
  expect(ed.lines[end] === '  }' && ed.lines[end + 1] === '', 'studioHTML ends the studio block');
  const block = ed.take(a + 1, end);
  const declared = names(block);
  ['AV', 'optBtn', 'swatches', 'group', 'tryOn', 'tryBody', 'studioPanel', 'studioHTML'].forEach(n => expect(declared.includes(n), 'studio declares ' + n));
  ed.checkDeps('avatar studio', block.join('\n'), ['P', 'W', 'icon', 'outfitReason', 'timeNow'], declared);
  let body = '\n' + block.join('\n') + '\n';
  body = coreFn(body, 'function optBtn(k, v, inner, labelTxt, locked) {');
  body = coreArrow(body, '  const swatches = (k, list) => ');
  body = coreArrow(body, '  const group = (key, body) => ');
  body = coreFn(body, 'function studioPanel() {');
  body = coreFn(body, 'function studioHTML() {');
  const text = `/*
 * POD Design Lab · Opus prototype · the avatar studio overlay: the learner's look (skin, hair), clothes, extras (hats,
 * glasses and items, some unlocked by discovered treasures) and the "about me" choices (age group, job) that decide
 * which outfit Podi wears. A live preview of the avatar and Podi sits above the options.
 * ${HEAD} and the
 * \`const P = core();\` lines.
 *
 *   create({ core, W, outfitReason, timeNow }) → { AV, group, tryOn, studioHTML }
 *     core            () => the shared core handle (null before the first render)
 *     W               world state: avatar, name, style, owned unlockables, studio tab, age group, job
 *     outfitReason    why Podi wears an outfit (book.js); timeNow: time of day for the stage lighting
 *     AV              AVATAR.OPTIONS (the option lists; read when created, after avatar.js has loaded)
 *     group(key, body)   one labelled option group
 *     tryOn(patch)    a bust preview of the avatar with one change applied (the surprise sheet uses it too)
 *     studioHTML()    the overlay markup (overlay type 'studio')
 *
 * Module: PODBOOK.define('features/avatar-studio', { create })
 */
(function () {
  'use strict';

  const { icon } = PODBOOK.require('ui/icons');

  /**
   * @param {object} deps  see the header
   */
  function create({ core, W, outfitReason, timeNow }) {
${indent(body.slice(1, -1).split('\n'), 2).join('\n')}

    return { AV, group, tryOn, studioHTML };
  }

  PODBOOK.define('features/avatar-studio', { create });
})();
`;
  const free = freeCoreUses(text);
  expect(!free.length, 'avatar studio reads P only after const P = core() (lines ' + free.join(', ') + ')');
  out.add('features/avatar-studio.js', text);
  ed.replace(a, end, [
    '  /* ================================================================== avatar studio overlay: features/avatar-studio.js */',
    "  const { AV, group, tryOn, studioHTML } = PODBOOK.require('features/avatar-studio').create({ core: () => P, W, outfitReason, timeNow });"
  ]);
}

/* ================================================================ 2. ui/world-select.js */
{
  const a = ed.findIn('/* ================================================================== world selection */');
  const ws = ed.findIn('function worldsScreen() {');
  let end = ws; while (ed.lines[end] !== '  }') end++;
  expect(ed.lines[end + 1] === '' && ed.lines[end + 2].startsWith('  /* ================================================================== avatar studio overlay'), 'worldsScreen ends the world selection');
  expect(ed.lines[a + 1] === '  function worldArt(id) {' && ed.lines[ws - 2] === '  }' && ed.lines[ws - 1] === '', 'worldArt, then worldsScreen');
  const art = ed.take(a + 1, ws - 2), screen = ed.take(ws, end);
  ed.checkDeps('world selection', [...art, ...screen].join('\n'), ['P', 'W', 'WORLDS', 'icon'], ['worldArt', 'worldsScreen']);
  pure('worldArt', art.join('\n'), ['P', 'W', 'icon', 'WORLDS']);
  const body = coreFn('\n' + screen.join('\n') + '\n', 'function worldsScreen() {');
  const text = `/*
 * POD Design Lab · Opus prototype · the world-selection screen: one card per learning world (config/world-map.js
 * WORLDS) with its illustration, Podi in the world's outfit, the learner's progress and the enter button. Worlds that
 * are not live yet show "soon".
 * ${HEAD} and the
 * \`const P = core();\` line.
 *
 *   worldArt(id)                         the card illustration (pure)
 *   create({ core, W }) → { worldsScreen }   the screen markup
 *
 * Module: PODBOOK.define('ui/world-select', { worldArt, create })
 */
(function () {
  'use strict';

  const { WORLDS } = PODBOOK.require('config/world-map');
  const { icon } = PODBOOK.require('ui/icons');

${art.join('\n')}

  /**
   * @param {object} deps
   * @param {() => object} deps.core  the shared core handle (null before the first render)
   * @param {object} deps.W           world state (avatar, style)
   */
  function create({ core, W }) {
${indent(body.slice(1, -1).split('\n'), 2).join('\n')}

    return { worldsScreen };
  }

  PODBOOK.define('ui/world-select', { worldArt, create });
})();
`;
  const free = freeCoreUses(text);
  expect(!free.length, 'world selection reads P only after const P = core() (lines ' + free.join(', ') + ')');
  out.add('ui/world-select.js', text);
  ed.replace(a, end, [
    '  /* ================================================================== world selection: ui/world-select.js */',
    "  const { worldsScreen } = PODBOOK.require('ui/world-select').create({ core: () => P, W });"
  ]);
}

/* ================================================================ 3. art/atmosphere.js */
const ATMO_MAP = ['MW', 'MH', 'PLANKS', 'V_HOUSES', 'T_HOUSES', 'BAKERY', 'MILL', 'FOUNTAIN', 'LAMPS', 'regionAt'];
{
  const a = ed.findIn('/* ================================================================== animated layers (decorative) */');
  const end = ed.findIn('/* ================================================================== marker: avatar + Podi */') - 2;
  expect(ed.lines[end] === '  }' && ed.lines[end + 1] === '', 'roofDrips ends the animated layers');
  const ml = ed.findIn('function mapLayers() {');
  let mlEnd = ml; while (ed.lines[mlEnd] !== '  }') mlEnd++;
  expect(ed.lines[mlEnd + 1].startsWith('  /** Rain (Phase 4.2)'), 'mapLayers, then the weather drawings');
  const block = ed.take(a + 1, end), moduleLevel = [...ed.take(a + 1, ml - 1), ...ed.take(mlEnd + 1, end)], layers = ed.take(ml, mlEnd);
  const declared = names(block);
  ['FLIES', 'BFLY', 'mapLayers', 'snowFlakes', 'rainDrops', 'roofDrips'].forEach(n => expect(declared.includes(n), 'animated layers declare ' + n));
  ed.checkDeps('animated layers', block.join('\n'), ['W', 'reduced', 'festiveGlow', 'trees', 'rd', ...ATMO_MAP], declared);
  pure('weather drawings', moduleLevel.join('\n'), ['W', 'P', 'reduced', 'festiveGlow', 'trees']);
  const text = `/*
 * POD Design Lab · Opus prototype · the animated layers drawn over the map (decorative): lighting (lit windows, lamp
 * pools, street lanterns, lanterns carried home, moonlight on the river, fireflies, golden bursts where new planks
 * land), the night sky, fauna (clouds, butterflies, migrating birds, leaves) and the weather effects (snowfall, rain,
 * fog bands, wind gusts, storm glow, rain dripping from the eaves). Everything is flat SVG and CSS: no filters.
 * Moved verbatim from book.js in Phase 7 (Batch D). New are only this wrapper and its comments.
 *
 *   FLIES, BFLY              firefly and butterfly spots
 *   snowFlakes(), rainDrops(storm), roofDrips(townOpen)   seeded weather drawings (pure: the same every render)
 *   create({ W, reduced, festiveGlow, trees }) → { mapLayers }
 *     mapLayers()  every layer for the current world state (time, season, weather, open regions, life ambience)
 *
 * Module: PODBOOK.define('art/atmosphere', { FLIES, BFLY, snowFlakes, rainDrops, roofDrips, create })
 */
(function () {
  'use strict';

  const { ${ATMO_MAP.join(', ')} } = PODBOOK.require('config/world-map');
  const { rd } = PODBOOK.require('art/draw-kit');

${moduleLevel.join('\n')}

  /**
   * @param {object} deps
   * @param {object} deps.W                world state (regions, life, weather, fresh planks, lanterns)
   * @param {() => boolean} deps.reduced   reduced-motion check
   * @param {() => string} deps.festiveGlow  the festive lights' glow (book.js, winter storytelling)
   * @param {() => object[]} deps.trees    the map's trees (book.js), for falling leaves
   */
  function create({ W, reduced, festiveGlow, trees }) {
${indent(layers, 2).join('\n')}

    return { mapLayers };
  }

  PODBOOK.define('art/atmosphere', { FLIES, BFLY, snowFlakes, rainDrops, roofDrips, create });
})();
`;
  out.add('art/atmosphere.js', text);
  ed.replace(a, end, [
    '  /* ================================================================== animated layers (decorative): art/atmosphere.js',
    '   * Lighting, night sky, fauna and weather effects drawn over the map. */',
    "  const { roofDrips } = PODBOOK.require('art/atmosphere');",
    "  const { mapLayers } = PODBOOK.require('art/atmosphere').create({ W, reduced, festiveGlow, trees });"
  ]);
}

/* ================================================================ 4. art/inhabitants.js */
{
  const a = ed.findIn('/* ---- living world: inhabitants resolved by the environmental simulation (life.js) ----');
  const end = ed.findIn('/* ================================================================== PLUS · Phase 4.1 living world expansion') - 2;
  expect(ed.lines[end] === '  };' && ed.lines[end + 1] === '', 'POSE ends the living-world data');
  const block = ed.take(a, end);
  const declared = names(block);
  ['LIFE', 'FOLK_AT', 'HOLD', 'KITE', 'POSE'].forEach(n => expect(declared.includes(n), 'living world declares ' + n));
  ed.checkDeps('living world', block.join('\n'), ['BOAT', 'K', 'TOPS'], declared);
  const text = `/*
 * POD Design Lab · Opus prototype · the village's inhabitants: who lives where (role, region, the region stage they
 * appear from, outdoor spot, door, home), what they wear, the small props they hold and which pose each activity
 * uses. PODLIFE.resolve() (life.js) decides what every inhabitant is doing; book.js draws them. Edit the cast here.
 * Moved verbatim from book.js in Phase 7 (Batch D). New are only this wrapper and its comments.
 *
 *   create({ kit }) → { LIFE, FOLK_AT, HOLD, POSE }
 *     kit    art/scene-kit.js instance (shirt colours: TOPS)
 *     LIFE   the inhabitants;  FOLK_AT  spots of the generic villagers;  HOLD  props held in the hand;
 *     POSE   activity → act class, held prop, lean, sitting
 *
 * Module: PODBOOK.define('art/inhabitants', { create })
 */
(function () {
  'use strict';

  const { K } = PODBOOK.require('config/art-palette');
  const { BOAT } = PODBOOK.require('config/world-map');

  /**
   * @param {object} deps
   * @param {object} deps.kit  art/scene-kit.js instance
   */
  function create({ kit }) {
    const { TOPS } = kit;

${indent(block, 2).join('\n')}

    return { LIFE, FOLK_AT, HOLD, POSE };
  }

  PODBOOK.define('art/inhabitants', { create });
})();
`;
  out.add('art/inhabitants.js', text);
  ed.replace(a, end, [
    '  /* ---- living world: the inhabitants (cast, clothes, held props, poses): art/inhabitants.js ---- */',
    "  const { LIFE, FOLK_AT, HOLD, POSE } = PODBOOK.require('art/inhabitants').create({ kit: KIT });"
  ]);
}

/* ================================================================ write (only after every check passed) */
const text = ed.text();
for (const gone of ['function mapLayers', 'function worldsScreen', 'function studioHTML', 'const LIFE = [', 'function snowFlakes']) expect(!text.includes(gone), 'book.js no longer contains ' + gone);
out.commit();
(await import('node:fs')).writeFileSync(ed.file, text);
const fs = await import('node:fs');
console.log('book.js now', lineCount(text), 'lines;', out.files.map(f => `${f} ${lineCount(fs.readFileSync(path.join(APP, f), 'utf8'))}`).join('; '));
