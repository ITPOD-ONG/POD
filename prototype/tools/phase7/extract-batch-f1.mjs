// One-off Phase 7 Batch F step 1: move the prototype's sound glue out of book.js, verbatim:
//   features/audio-settings.js   the soundscape switch (region, weather, season, time → audio.js), the settings gear and
//                                its sheet (sound on/off, mute, four channel volumes, the animation setting), and the
//                                interaction sounds read from the lesson state around each click
// audio.js (the engine) is not changed. The `AUD` adapter and `sfx()` stay in book.js: many features play sounds through
// them. The module is created where the section was, right before the bridge cinematic, which now receives
// updateScape from it (the cinematic's create() has no side effects, so creating it a few lines later changes nothing).
import path from 'node:path';
import fs from 'node:fs';
import { editor, writer, expect, indent, once, codeIdentifiers, freeCoreUses, topLevelNames, lineCount } from './extract-lib.mjs';

const APP = process.argv[2];
if (!APP) throw new Error('usage: node extract-batch-f1.mjs <app folder>');
const ed = editor(path.join(APP, 'book.js'));
const out = writer(APP);
const names = block => [...topLevelNames(block).keys()];
const line = (i, text) => expect(ed.lines[i] === text, `line ${i + 1} is "${text.slice(0, 70)}" (found "${(ed.lines[i] || '').slice(0, 70)}")`);

const a = ed.findIn('function audioRegion() {');
const z = ed.findIn("document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'type-in') observe(e); }, true);");
expect(ed.lines[z + 1] === '' && ed.lines[z + 2].startsWith('  /* ================================================================== Dragon Podi: growth arc and travel'), 'the section ends before the growth section');
const cine = a - 4;
line(cine, '  // Bridge cinematic (features/bridge-cinematic.js): created here because it plays its sound through AUD.');
line(cine + 1, "  const { startCine, endCine, cineHTML } = PODBOOK.require('features/bridge-cinematic').create({");
line(cine + 2, '    core: () => P, W, WX, AUD, kit: KIT, poplar, tower, treeArt, FLOWER_C, timeNow, gearCond, reduced, refocus, updateScape');
line(cine + 3, '  });');
line(cine - 1, "  if (window.PODRP) PODRP.connect({ sfx, audio: AUD, avatar: () => W.avatar, name: () => W.name, detail: () => W.detail });");
line(cine - 3, "  const sfx = (id, o) => { if (AUD && AUD.active) AUD.play('effects', id, o); };");
line(cine - 4, '  const AUD = window.PODAUDIO || null;');

const block = ed.take(a, z);
const declared = names(block);
['audioRegion', 'updateScape', 'soundState', 'SOUND_LBL', 'gearArt', 'soundBtn', 'syncSoundBtn', 'audioHTML', 'rerenderAudio', 'motionMode', 'saveMotion',
  'motionSetting', 'lessonSnap', 'NO_TAP', 'observe'].forEach(n => expect(declared.includes(n), 'the section declares ' + n));
ed.checkDeps('audio settings', block.join('\n'), ['P', 'W', 'AUD', 'sfx', 'actions', 'refocus', 'N', 'regionAt', 'icon', 'MOTION_KEY', 'DETAIL_KEY'], declared);

// What the rest of book.js still uses from the block: the module's exports.
const restText = [...ed.lines.slice(0, a), ...ed.lines.slice(z + 1)].join('\n');
const restIds = codeIdentifiers(restText);
const EXPORTS = declared.filter(n => restIds.has(n));
expect(EXPORTS.join() === 'updateScape,soundState,soundBtn,audioHTML', 'exports: ' + EXPORTS);

/* The core handle is read where it is used (`const P = core();`), as in every feature module. */
let body = block.join('\n');
const ins = [
  ['  function audioRegion() {\n', '  function audioRegion() {\n    const P = core();\n'],
  ["  const soundBtn = (id = 'sound-btn') => { const s = soundState();", "  const soundBtn = (id = 'sound-btn') => { const P = core(); const s = soundState();"],
  ['  function syncSoundBtn() {\n', '  function syncSoundBtn() {\n    const P = core();\n'],
  ['  if (AUD) AUD.subscribe(() => { if (P) syncSoundBtn(); });', '  if (AUD) AUD.subscribe(() => { const P = core(); if (P) syncSoundBtn(); });'],
  ['  function audioHTML() {\n', '  function audioHTML() {\n    const P = core();\n'],
  ["  const rerenderAudio = id => { P.rerender();", "  const rerenderAudio = id => { const P = core(); P.rerender();"],
  ["  const motionMode = () => P.S.calm ? 'calm' : P.motionOn() ? 'rich' : 'auto';", "  const motionMode = () => { const P = core(); return P.S.calm ? 'calm' : P.motionOn() ? 'rich' : 'auto'; };"],
  ['  function motionSetting() {\n', '  function motionSetting() {\n    const P = core();\n'],
  ['    motionmode(el) {\n', '    motionmode(el) {\n      const P = core();\n'],
  ["  document.addEventListener('click', e => {\n    const a = e.target.closest && e.target.closest('[data-action=\"calm\"], [data-action=\"motionon\"]'); if (!a || !P) return;",
    "  document.addEventListener('click', e => {\n    const P = core();\n    const a = e.target.closest && e.target.closest('[data-action=\"calm\"], [data-action=\"motionon\"]'); if (!a || !P) return;"],
  ["    audio(el) { P.openOverlay({ type: 'audio' }, el.id); },", "    audio(el) { const P = core(); P.openOverlay({ type: 'audio' }, el.id); },"],
  ['    audioon() { if (!AUD) return;', '    audioon() { const P = core(); if (!AUD) return;'],
  ['  const lessonSnap = () => { const L = P && P.S.lesson;', '  const lessonSnap = () => { const P = core(); const L = P && P.S.lesson;'],
  ['    setTimeout(() => {\n      const after = lessonSnap(), L = P.S.lesson;', '    setTimeout(() => {\n      const P = core();\n      const after = lessonSnap(), L = P.S.lesson;']
];
ins.forEach(([from, to], i) => { body = once(body, from, to, 'core line ' + (i + 1)); });

const text = `/*
 * POD Design Lab · Opus prototype · sound and animation settings, and the prototype's glue to the audio engine.
 * The soundscape follows the map: region (or the cinematic's region), weather, season and time of day → audio.js. The
 * settings gear in the header shows the sound state; its sheet turns sound on and off (inside the click, as browsers
 * require), mutes, sets the four channel volumes and the animation setting (Automatic · Rich · Calm, saved under
 * MOTION_KEY). Lesson sounds come from reading the lesson state just before and after each click or Enter (the
 * shared core has no answer hooks; it is never changed).
 * Moved verbatim from book.js in Phase 7 (Batch F). New are only this wrapper, its comments and the
 * \`const P = core();\` lines.
 *
 *   create({ core, W, AUD, sfx, actions, refocus }) → { updateScape, soundState, soundBtn, audioHTML }
 *     core       () => the shared core handle (null before the first render)
 *     W          world state: screen, life (phase, season, weather), the cinematic's region, detail level
 *     AUD        the audio engine (window.PODAUDIO) or null; sfx(id, o): play a sound effect when sound is on
 *     actions    book.js action map; create() adds motionmode, audio, audioon, audiooff, audiomute and voicetest
 *     refocus    focus restore after a re-render
 *     updateScape()   switch the soundscape to the current map situation
 *     soundState()    'on' | 'muted' | 'off'; soundBtn(id): the gear button; audioHTML(): the settings sheet
 *   Creating it subscribes to the engine (the gear follows its state) and adds four document listeners: the core's
 *   Calm switch and the map note's button (saved as the animation setting), the volume sliders, and the lesson sounds
 *   (click and Enter in the type-in answer).
 *
 * Module: PODBOOK.define('features/audio-settings', { create })
 */
(function () {
  'use strict';

  const { N, regionAt } = PODBOOK.require('config/world-map');
  const { MOTION_KEY, DETAIL_KEY } = PODBOOK.require('config/storage');
  const { icon } = PODBOOK.require('ui/icons');

  /**
   * @param {object} deps  see the header
   */
  function create({ core, W, AUD, sfx, actions, refocus }) {
${indent(body.split('\n'), 2).join('\n')}

    return { updateScape, soundState, soundBtn, audioHTML };
  }

  PODBOOK.define('features/audio-settings', { create });
})();
`;
const free = freeCoreUses(text);
expect(!free.length, 'the module reads P only after const P = core() (lines ' + free.join(', ') + ')');
out.add('features/audio-settings.js', text);

// book.js: the section becomes one create() call, placed before the cinematic, which receives updateScape from it.
ed.replace(cine, z, [
  '  // Sound and animation settings, the soundscape switch and the interaction sounds: features/audio-settings.js.',
  "  const { updateScape, soundState, soundBtn, audioHTML } = PODBOOK.require('features/audio-settings').create({ core: () => P, W, AUD, sfx, actions, refocus });",
  '  // Bridge cinematic (features/bridge-cinematic.js): created here because it plays its sound through AUD.',
  "  const { startCine, endCine, cineHTML } = PODBOOK.require('features/bridge-cinematic').create({",
  '    core: () => P, W, WX, AUD, kit: KIT, poplar, tower, treeArt, FLOWER_C, timeNow, gearCond, reduced, refocus, updateScape',
  '  });'
]);
const textBook = ed.text();
for (const gone of ['function audioRegion()', 'function audioHTML()', 'function observe(e)', 'const NO_TAP']) expect(!textBook.includes(gone), 'book.js no longer contains ' + gone);
// book.js still needs MOTION_KEY and DETAIL_KEY (motion and detail are read at start), N and regionAt elsewhere.
const bookIds = codeIdentifiers(textBook);
['MOTION_KEY', 'DETAIL_KEY', 'N', 'regionAt', 'icon', 'refocus', 'actions', 'sfx', 'AUD'].forEach(n => expect(bookIds.has(n), 'book.js still uses ' + n));
out.commit();
fs.writeFileSync(ed.file, textBook);
console.log('book.js now', lineCount(textBook), 'lines;', out.files.map(f => `${f} ${lineCount(fs.readFileSync(path.join(APP, f), 'utf8'))}`).join('; '));
