// One-off Phase 7 Batch B step: move world layout, treasures, art palette, storage keys and growth thresholds out of
// book.js into config/*.js. Every value line is moved as text (no retyping); anchors are asserted before any write.
import fs from 'node:fs';
import path from 'node:path';

const APP = process.argv[2];
const bookPath = path.join(APP, 'book.js');
const src = fs.readFileSync(bookPath, 'utf8');
if (src.includes('\r')) throw new Error('book.js has CR characters; expected LF only');
let lines = src.split('\n');

/** Finds the single line index whose trimmed text starts with `start`. */
function find(start, from = 0) {
  const hits = [];
  lines.forEach((l, i) => { if (i >= from && l.trim().startsWith(start)) hits.push(i); });
  if (hits.length !== 1) throw new Error(`anchor "${start}" found ${hits.length} times`);
  return hits[0];
}
/** Index of the line that closes a block opened at `i` (first later line equal to `close` at the same indent). */
function closeOf(i, close) {
  const indent = lines[i].match(/^\s*/)[0];
  for (let j = i + 1; j < lines.length; j++) if (lines[j] === indent + close) return j;
  throw new Error('no close for line ' + (i + 1));
}
const take = (a, b) => lines.slice(a, b + 1);           // inclusive
const header = (title, body) => `/*\n * POD Design Lab · Opus prototype · ${title}\n${body.map(l => (l ? ' * ' + l : ' *')).join('\n')}\n */\n(function () {\n  'use strict';\n`;
const write = (rel, text) => { fs.mkdirSync(path.dirname(path.join(APP, rel)), { recursive: true }); fs.writeFileSync(path.join(APP, rel), text); };

/* ---------------------------------------------------------------- locate everything first */
const iWorlds = find('const WORLDS = [');
const iWorldsEnd = closeOf(iWorlds, '];');
const iMW = find('const MW = 400, MH = 1400;');
const iN = find('const N = [[112, 1290]');
const iRoute = find('const ROUTE = [');
const iRidx = find('const RIDX = [');
const iRegions = find('const REGIONS = [');
const iRegionsEnd = closeOf(iRegions, '];');
const iRegionAt = find('const regionAt = y =>');
const iPlanks = find('const PLANKS = 12;');
const iLandmarks = find('/* Landmarks (map coordinates). */');
const iVH = find('const V_HOUSES = [');
const iTH = find('const T_HOUSES = [');
const iWell = find('const WELL = [200, 1328]');
const iTower = find('const TOWER = [44, 300]');
const iFields = find('const FIELDS = [');
const iLamps = find('const LAMPS = [');
const iSpotsDoc = find('/** Discoverable surprises:');
const iSpots = find('const SPOTS = [');
const iSpotsEnd = closeOf(iSpots, '];');
const iK = find('const K = {');
const iKEnd = closeOf(iK, '};');
const iRPDoc = find('/** Region palettes:');
const iRP = find('const RP = {');
const iRPEnd = closeOf(iRP, '};');
const iOpusPal = find('/* Opus art direction: the same two-tone language');
const iDetailDoc = find('/** Quality setting (Design Lab): rich (default) or lite');
const iDetail = find("const DETAIL_KEY = 'pod.design-lab.book-dragon.detail';");
const iMotion = find("const MOTION_KEY = 'pod.book-dragon.motion';");
const iGrowDoc = find('/* ================================================================== Dragon Podi: growth arc */');
const iDstage = find('const DSTAGE_AT = [0, 1, 2, 3, 3, 4, 4, 5, 5, 5], FIRST_AT = [0, 1, 2, 3, 5, 7];');
const iMove = find("const MOVE = ['hands', 'arms', 'carry', 'hop', 'stride', 'ride'];");

// Expected shapes (the block between anchors must be exactly what we think it is).
const expect = (cond, msg) => { if (!cond) throw new Error('layout check failed: ' + msg); };
expect(iMW === iWorldsEnd + 2 && lines[iWorldsEnd + 1].trim() === '', 'blank line after WORLDS, then MW');
expect(iN === iMW + 1 && iRoute === iN + 1 && iRidx === iRoute + 1 && iRegions === iRidx + 1, 'MW, N, ROUTE, RIDX, REGIONS consecutive');
expect(iRegionAt === iRegionsEnd + 1 && iPlanks === iRegionAt + 1, 'regionAt then PLANKS after REGIONS');
expect(lines[iPlanks + 1].trim() === '' && iLandmarks === iPlanks + 2, 'blank line then landmarks comment');
expect(iVH === iLandmarks + 1 && iTH === iVH + 1 && iWell === iTH + 1 && iTower === iWell + 1 && iFields === iTower + 1 && iLamps === iFields + 1, 'landmark lines consecutive');
expect(lines[iLamps + 1].trim() === '' && iSpotsDoc === iLamps + 2 && iSpots === iSpotsDoc + 1, 'blank line, SPOTS doc, SPOTS');
expect(lines[iSpotsEnd + 1].trim() === '' && lines[iSpotsEnd + 2].includes('==== state'), 'SPOTS followed by blank and state section');
expect(iK === iOpusPal + 2 && iRPDoc === iKEnd + 1 && iRP === iRPDoc + 1, 'palette comment, K, RP doc, RP');
expect(iDetail === iDetailDoc + 1 && iMotion === iDetail + 1, 'detail doc, DETAIL_KEY, MOTION_KEY');
expect(iDstage === iGrowDoc + 7 && iMove === iDstage + 1, 'growth comment block, DSTAGE_AT, MOVE');
expect(lines[iWorlds - 1].trim() === '' && lines[iWorlds - 2].includes("PODBOOK.require('i18n/strings')"), 'WORLDS follows the strings require');

/* ---------------------------------------------------------------- config/world-map.js */
write('config/world-map.js', header('world map layout of "Română de la 0" (map units).', [
  'Moved verbatim from book.js in Phase 7 (Batch B). Coordinates are map units in the world SVG: the viewBox is',
  '0 0 MW MH, x grows to the east and y to the south, so the village is at the bottom and the camp at the top.',
  'Moving a checkpoint or landmark here moves its art, hit area and nameplate together; the nameplate placer',
  '(book.js placePlates) re-measures automatically. Run the equivalence suite afterwards to see what changed.',
  '',
  "Module: PODBOOK.define('config/world-map', { WORLDS, MW, MH, N, ROUTE, RIDX, REGIONS, PLANKS, landmarks… })"
]) + [
  '',
  '  /** World selection screen. Only "ro0" is playable in the prototype; the other two are shown as coming soon. */',
  ...take(iWorlds, iWorldsEnd),
  '',
  '  /** Map size in map units. */',
  lines[iMW],
  '  /** Checkpoint centres [x, y] in the order of the shared core LESSONS: l1–l6, the level test p1 (river), l7, l8. */',
  lines[iN],
  '  /** The road: start, checkpoints 1–7, two river-crossing points, checkpoints 8–9, the camp. */',
  lines[iRoute],
  '  /** Where each checkpoint sits on the road: ROUTE[RIDX[i]] is N[i]. */',
  lines[iRidx],
  '  /** Regions are horizontal bands y0 ≤ y < y1 holding the checkpoint indices in `nodes`. "camp" is a future region. */',
  ...take(iRegions, iRegionsEnd),
  '  /** Bridge planks: one per streak day and finished lesson (at most 11); the level test lays the 12th, the keystone. */',
  lines[iPlanks],
  '',
  '  /* Landmarks (map coordinates). Houses are [x, y, …] ground-line points (the third value is not read by the',
  '   * current renderer; town houses carry a fourth value, 1 = shop awning). Single landmarks are [x, y].',
  '   * FIELDS are [x, y, width, height, rotation°, colour]; LAMPS are [x, y] (the first five are in town). */',
  ...take(iVH, iLamps),
  '',
  "  PODBOOK.define('config/world-map', {",
  '    WORLDS, MW, MH, N, ROUTE, RIDX, REGIONS, PLANKS,',
  '    V_HOUSES, T_HOUSES, WELL, BAKERY, MILL, HIVES, CROW, BOAT, SIGN, TOWER, FOUNTAIN, STALLS, FIELDS, LAMPS',
  '  });',
  '})();',
  ''
].join('\n'));

/* ---------------------------------------------------------------- config/treasures.js */
write('config/treasures.js', header('discoverable treasures ("surprises") on the world map.', [
  'Moved verbatim from book.js in Phase 7 (Batch B). Each spot is one chest on the map:',
  '  id      unique id; the map button is #spot-<id>',
  '  at      the landmark it belongs to (shared with config/world-map.js, same array object)',
  '  btn     chest position [x, y] in map units (the 44 × 44 hit area is centred on it)',
  '  wet     true for the chest submerged in the river (drawn half under water)',
  "  kind    'words' (bonus vocabulary) · 'culture' (fact) · 'dialog' (mini dialogue) · 'cosmetic' (avatar item)",
  '  title   { hu, ro } sheet title; body { hu, ro } text for culture and cosmetic spots',
  '  words   [[ro, hu], …] for word spots; lines [[ro, hu], …] for dialogue spots',
  '  item    [slot, id] avatar item granted by a cosmetic spot (see ../shared/avatar.js)',
  'Discovery rules live in book.js (one unfound chest per open region at a time).',
  '',
  "Module: PODBOOK.define('config/treasures', { SPOTS })"
]) + [
  '',
  "  const { WELL, BAKERY, HIVES, CROW, BOAT, SIGN, FOUNTAIN, STALLS } = PODBOOK.require('config/world-map');",
  '',
  ...take(iSpotsDoc, iSpotsEnd),
  '',
  "  PODBOOK.define('config/treasures', { SPOTS });",
  '})();',
  ''
].join('\n'));

/* ---------------------------------------------------------------- config/art-palette.js */
write('config/art-palette.js', header('picture-book art palette.', [
  'Moved verbatim from book.js in Phase 7 (Batch B). K is the drawing palette for every map illustration; each',
  'colour has a lit tone and, where it has a suffix S, its shade tone (two-tone art, light from the top-left).',
  'The four official POD colours (#127370 teal, #FFC83D yellow, #1E2A3B ink, #FBF8F3 cream) are K.teal, K.yel,',
  'K.ink and K.cream; interface colours are CSS custom properties, not this table (see DESIGN_SYSTEM.md).',
  '',
  "Module: PODBOOK.define('config/art-palette', { K, RP })"
]) + [
  '',
  ...take(iOpusPal, iRPEnd),
  '',
  "  PODBOOK.define('config/art-palette', { K, RP });",
  '})();',
  ''
].join('\n'));

/* ---------------------------------------------------------------- config/evolution.js */
write('config/evolution.js', header("Podi's growth thresholds (dragon companion).", [
  'Moved verbatim from book.js in Phase 7 (Batch B).',
  '',
  "Module: PODBOOK.define('config/evolution', { DSTAGE_AT, FIRST_AT, MOVE })"
]) + [
  '',
  ...take(iGrowDoc + 1, iGrowDoc + 6).map(l => l), // the doc comment of the growth arc (without the section rule)
  lines[iDstage],
  '  /** How Podi travels with the learner at each stage (0 egg … 5 winged). */',
  lines[iMove],
  '',
  "  PODBOOK.define('config/evolution', { DSTAGE_AT, FIRST_AT, MOVE });",
  '})();',
  ''
].join('\n'));

/* ---------------------------------------------------------------- config/storage.js */
write('config/storage.js', `/*
 * POD Design Lab · Opus prototype · browser storage keys (localStorage) and what each one holds.
 * Added in Phase 7 (Batch B) as the one place that lists every key; values are unchanged. Learning progress is NOT
 * stored: every reload starts from the URL seed (see docs/PHASE7_AUDIT.md, section 4).
 *
 * Keys owned by book.js are read from here. The audio and roleplay engines keep their own constants so they stay
 * self-contained; tests/unit/config.unit.mjs fails if those drift from the values listed here.
 * Never rename a key without a migration: renaming silently resets the setting for every learner.
 *
 * Module: PODBOOK.define('config/storage', { DETAIL_KEY, MOTION_KEY, AUDIO_SETTINGS_KEY, AUDIO_OPTIN_KEY, ROLEPLAY_KEY })
 */
(function () {
  'use strict';

${lines[iDetailDoc]}
${lines[iDetail]}
${lines[iMotion]}
  /** Audio settings, owned by audio.js (PODAUDIO.SETTINGS_KEY): JSON { version: 1, muted: boolean, volumes: {…} }. */
  const AUDIO_SETTINGS_KEY = 'pod.audio-settings.v1';
  /** Prototype only, owned by audio.js: '1' once the learner turned sound on, so it can resume after a reload. */
  const AUDIO_OPTIN_KEY = 'pod.design-lab.audio-optin.v1';
  /** Roleplay completion, owned by roleplay/rp-engine.js (PODRP.store.key):
   *  JSON { v: 1, done: { <scenarioId>: { n: times completed, at: timestamp } }, brand, tr }. */
  const ROLEPLAY_KEY = 'pod.design-lab.book-dragon.roleplay.v1';

  PODBOOK.define('config/storage', { DETAIL_KEY, MOTION_KEY, AUDIO_SETTINGS_KEY, AUDIO_OPTIN_KEY, ROLEPLAY_KEY });
})();
`);

/* ---------------------------------------------------------------- rewrite book.js (bottom-up so indices stay valid) */
const replace = (a, b, newLines) => { lines = [...lines.slice(0, a), ...newLines, ...lines.slice(b + 1)]; };
replace(iDstage, iMove, ["  const { DSTAGE_AT, FIRST_AT, MOVE } = PODBOOK.require('config/evolution');"]);
replace(iGrowDoc + 1, iGrowDoc + 6, ['  /* Growth thresholds and movement per stage: config/evolution.js. */']);
replace(iDetailDoc, iMotion, ["  const { DETAIL_KEY, MOTION_KEY } = PODBOOK.require('config/storage');   // keys and value formats: config/storage.js"]);
replace(iOpusPal, iRPEnd, ["  const { K, RP } = PODBOOK.require('config/art-palette');   // picture-book palette and region palettes"]);
replace(iSpotsDoc, iSpotsEnd, ["  const { SPOTS } = PODBOOK.require('config/treasures');   // discoverable treasures: config/treasures.js"]);
replace(iWorlds, iLamps, [
  '  /* ================================================================== world layout: config/world-map.js */',
  '  const {',
  '    WORLDS, MW, MH, N, ROUTE, RIDX, REGIONS, PLANKS,',
  '    V_HOUSES, T_HOUSES, WELL, BAKERY, MILL, HIVES, CROW, BOAT, SIGN, TOWER, FOUNTAIN, STALLS, FIELDS, LAMPS',
  "  } = PODBOOK.require('config/world-map');",
  lines[iRegionAt]
]);
fs.writeFileSync(bookPath, lines.join('\n'));
console.log('book.js now', lines.length - (lines[lines.length - 1] === '' ? 1 : 0), 'lines');
