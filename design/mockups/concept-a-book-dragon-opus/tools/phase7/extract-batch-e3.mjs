// One-off Phase 7 Batch E step 3: split roleplay/rp-engine.js into its layers, verbatim. Each layer goes to its own
// file, loaded before rp-engine.js and registered with PODBOOK; the public window.PODRP API does not change.
//   roleplay/rp-kernel.js    helpers, 2D matrices, the scene clock, tweens and easing
//   roleplay/rp-rig.js       the layered SVG character rig and movable props
//   roleplay/rp-scene.js     the mounted scene: rigs, props, anchors, layers and the camera
//   roleplay/rp-director.js  the cancellable action vocabulary that scenario choreography is written in
//   roleplay/rp-store.js     roleplay progress in the browser (its own versioned key)
//   roleplay/rp-ui-text.js   the hub and scene interface text (HU/RO) and the interface icons
//   roleplay/rp-ui.js        hub, scene chrome, bubbles, answers, hints, progress, completion and the exit question
// rp-engine.js keeps the scene audio links, the scenario registry, the controller (state machine) and the host
// integration. The director and the UI are created where their sections were. The director reaches the UI, which is
// created later, through a late-bound getter (`const UI = ui();`, the same pattern as book.js's `const P = core();`);
// the UI reaches the host core handle the same way (`const P = host();`).
import path from 'node:path';
import fs from 'node:fs';
import { editor, writer, expect, indent, once, codeOnly, codeIdentifiers, freeCoreUses, topLevelNames, lineCount } from './extract-lib.mjs';

const APP = process.argv[2];
if (!APP) throw new Error('usage: node extract-batch-e3.mjs <app folder>');
const ed = editor(path.join(APP, 'roleplay', 'rp-engine.js'));
const out = writer(APP);
const names = block => [...topLevelNames(block).keys()];
const H = '/* ================================================================== ';
const at = title => ed.findIn(H + title);
const line = (i, text) => expect(ed.lines[i] === text, `line ${i + 1} is "${text.slice(0, 60)}" (found "${(ed.lines[i] || '').slice(0, 60)}")`);
const blank = i => expect(ed.lines[i] === '', `line ${i + 1} is blank`);

/* ------------------------------------------------------------------ anchors and layout */
const rpLine = ed.findIn('const RP = window.PODRP = window.PODRP || {};');
line(rpLine + 1, "  const STORE_KEY = 'pod.design-lab.book-dragon.roleplay.v1';");
expect(ed.lines[rpLine + 2].startsWith('  const esc = s => ') && ed.lines[rpLine + 3].startsWith('  const clamp = ') &&
  ed.lines[rpLine + 4].startsWith('  const rd = ') && ed.lines[rpLine + 5] === '  const CANCEL = { cancelled: true };', 'helpers follow the RP line');
const mat = at('2D affine matrices [a b c d e f] */'), clk = at('clock, tweens, easing */'), rig = at('Rig */'), prp = at('props */');
const scn = at('scene runtime */'), dir = at('director: the action vocabulary */'), aud = at('audio (reuses the variant');
const per = at('persistence (roleplay only) */'), reg = at('scenario registry */'), ctl = at('controller */'), uis = at('UI */');
const hst = at('host integration (book.js) */');
expect(mat === rpLine + 7 && ed.lines[rpLine + 6] === '', 'matrices follow the helpers after a blank line');
[[mat, clk], [clk, rig], [rig, prp], [prp, scn], [scn, dir], [dir, aud], [aud, per], [per, reg], [reg, ctl], [ctl, uis], [uis, hst]]
  .forEach(([a, b]) => { expect(a < b, 'section order'); blank(b - 1); });
line(clk - 2, '  RP.M = M;');
line(rig - 2, '  function sleep(ms) { if (clock.instant || ms <= 0 || !clock.running) return Promise.resolve(); return new Promise(res => timers.add({ at: clock.now + ms, res })); }');
line(prp - 2, '  RP.Rig = Rig;');
line(scn - 2, '  }');
line(dir - 2, '  RP.anchor = anchor;');
line(dir + 1, '  const RUN = { tok: 0 };');
line(aud - 2, '  RP.director = director;');
expect(ed.lines[reg - 2].startsWith('  RP.store = { key: STORE_KEY, load, save, reset: '), 'persistence ends with RP.store');
line(reg - 3, '  function save(d) { try { localStorage.setItem(STORE_KEY, JSON.stringify(d)); } catch (e) { /* private mode */ } }');
line(uis + 1, '  const UI = { root: null };');
line(uis + 2, '  RP.UI = UI;');
line(uis + 3, '  const TXT = {');

/* ------------------------------------------------------------------ the blocks */
const helpers = ed.take(rpLine + 2, rpLine + 5);
const storeKey = ed.take(rpLine + 1, rpLine + 1);
const matrices = ed.take(mat, clk - 2);
const clockB = ed.take(clk, rig - 2);
const rigB = ed.take(rig, prp - 2);
const propsB = ed.take(prp, scn - 2);
const sceneB = ed.take(scn, dir - 2);
const dirB = ed.take(dir, aud - 2);
// load() and save(). The `RP.store = …` line stays in rp-engine.js: it publishes PODRP.store right after
// PODRP.director, as before, so window.PODRP keeps its member order.
const perB = ed.take(per, reg - 3);
// UI: the TXT table and the icon table are data; they go to rp-ui-text.js
let txtClose = uis + 4; while (ed.lines[txtClose] !== '  };') txtClose++;
expect(ed.lines[txtClose + 1].startsWith('  const tx = (k, ...a) => '), 'TXT is followed by tx');
const icOpen = ed.findIn('const IC = {', uis);
let icClose = icOpen + 1; while (ed.lines[icClose] !== '  };') icClose++;
expect(ed.lines[icClose + 1].startsWith('  const ic = (k, cls = \'\') => '), 'IC is followed by ic');
expect(ed.lines[icOpen - 1] === '  RP.brandKey = brandKey;', 'IC follows brandKey');
const txtB = ed.take(uis + 3, txtClose), icB = ed.take(icOpen, icClose);
const uiHead = ed.take(uis + 1, uis + 2);   // const UI, RP.UI
const uiMid = ed.take(txtClose + 1, icOpen - 1);   // tx … RP.brandKey
const uiRest = ed.take(icClose + 1, hst - 2);   // ic … UI.refresh

/* ------------------------------------------------------------------ declared names */
const KERNEL = names([...helpers, ...matrices, ...clockB]);
['esc', 'clamp', 'rd', 'CANCEL', 'M', 'EASE', 'clock', 'tweens', 'timers', 'objId', 'oid', 'loop', 'startClock', 'stopClock', 'killAll', 'tw', 'sleep']
  .forEach(n => expect(KERNEL.includes(n), 'kernel declares ' + n));
const RIG = names([...rigB, ...propsB]);
expect(RIG.join() === 'Rig,decK,Prop', 'rig layer declares Rig, decK, Prop (found ' + RIG + ')');
const SCENE = names(sceneB);
expect(SCENE.join() === 'SC,mountScene,measureView,applyCam,anchor', 'scene declares ' + SCENE);
const DIRN = names(dirB);
expect(DIRN.join() === 'RUN,director', 'director declares ' + DIRN);
const STORE = names([...storeKey, ...perB]);
expect(STORE.join() === 'STORE_KEY,load,save', 'store declares ' + STORE);
const TEXT = names([...txtB, ...icB]);
expect(TEXT.join() === 'TXT,IC', 'interface text declares ' + TEXT);
const UIN = names([...uiHead, ...uiMid, ...uiRest]);
['UI', 'tx', 'L', 'brandKey', 'ic', 'rootEl', 'onClick', 'onKeyLocal', 'modalLayer', 'syncInert', 'onEscCapture', 'requestBack']
  .forEach(n => expect(UIN.includes(n), 'UI declares ' + n));

/* ------------------------------------------------------------------ dependency checks (every name provided explicitly) */
const has = (block, n) => codeIdentifiers(block.join('\n')).has(n);
ed.checkDeps('kernel', [...helpers, ...matrices, ...clockB].join('\n'), ['RP'], KERNEL);
// Rig and Prop: P (this.proc), L (a bone's or a prop's local transform), calm (a tick() parameter) and tx (a solved
// target) are locals that shadow engine names, as before.
ed.checkDeps('rig', [...rigB, ...propsB].join('\n'), ['RP', 'M', 'clamp', 'rd'], RIG,
  ['P', 'L', ['calm', /tick\(t, dt, calm\) \{/], ['tx', /const \[tx, ty\] = M\.ap\(/]]);
ed.checkDeps('scene', sceneB.join('\n'), ['RP', 'M', 'clamp', 'Rig', 'Prop'], SCENE);
// The director: P is a local pose in reach(); UI is created after the director (late-bound); playCue and playVoice are
// function declarations of the audio section (hoisted).
ed.checkDeps('director', dirB.join('\n'), ['RP', 'CANCEL', 'M', 'clamp', 'rd', 'clock', 'tw', 'sleep', 'SC', 'anchor', 'UI', 'playCue', 'playVoice'], DIRN,
  [['P', /const T0 = anchor\(target\), P = Object\.assign\(/]]);
ed.checkDeps('store', [...storeKey, ...perB].join('\n'), [], STORE);
ed.checkDeps('interface text', [...txtB, ...icB].join('\n'), [], TEXT);
const UI_DEPS = ['RP', 'esc', 'clamp', 'rd', 'M', 'clock', 'stopClock', 'SC', 'mountScene', 'measureView', 'applyCam', 'load', 'save', 'TXT', 'IC',
  'CTL', 'LINK', 'SCEN', 'P', 'lang', 'calm', 'lite', 'choose', 'exitScene', 'skipIntro', 'startScenario'];
ed.checkDeps('UI', [...uiHead, ...uiMid, ...uiRest].join('\n'), UI_DEPS, UIN);
// Values handed to a create() must never be reassigned by the moved code (they are captured once).
const assigns = (block, n) => new RegExp(`(^|[^.\\w$])${n.replace(/\$/g, '\\$')}\\s*(=(?![=>])|\\+=|-=|\\+\\+|--)`, 'm').test(codeOnly(block.join('\n')));
['CTL', 'LINK', 'SCEN', 'lang', 'calm', 'lite', 'choose', 'exitScene', 'skipIntro', 'startScenario', 'P'].forEach(n => expect(!assigns(uiRest.concat(uiMid), n), `the UI never reassigns ${n}`));
['UI', 'playCue', 'playVoice'].forEach(n => expect(!assigns(dirB, n), `the director never reassigns ${n}`));
// The UI uses the host core handle only in its click handler: it is read there, at click time.
const pUses = uiRest.concat(uiMid).filter(l => /(^|[^.\w$])P([^\w$]|$)/.test(l.replace(/'[^']*'/g, '')));
expect(pUses.length === 2 && pUses.every(l => /^    else if \(a === '(labreset|legacy)'/.test(l)), 'P is used only by the labreset and legacy clicks');

/* ------------------------------------------------------------------ module texts */
const header = (title, lines, def) => `/*
 * POD Design Lab · Opus prototype · roleplay engine (Phase 5 "Beszélgetés Podival" / "Conversații cu Podi") · ${title}
${lines.map(l => (l ? ' * ' + l : ' *')).join('\n')}
 * Moved verbatim from roleplay/rp-engine.js in Phase 7 (Batch E). New are only this wrapper${def.core ? ', its comments and the\n * ' + def.core + ' line' : ' and its comments'}.
 *
 * Module: PODBOOK.define('${def.name}', ${def.exports})
 */
(function () {
  'use strict';
`;
const define = (name, exportsList) => `  PODBOOK.define('${name}', { ${exportsList.join(', ')} });\n})();\n`;
const req = (mod, list) => `  const { ${list.join(', ')} } = PODBOOK.require('${mod}');`;

// rp-kernel.js
const kernelExports = ['RP', 'esc', 'clamp', 'rd', 'CANCEL', 'M', 'EASE', 'clock', 'tweens', 'timers', 'startClock', 'stopClock', 'killAll', 'tw', 'sleep'];
const kernelText = header('kernel: helpers, 2D matrices, the scene clock, tweens and easing.', [
  'One requestAnimationFrame loop drives every tween, timer and per-frame ticker of a scene. The scene clock can run',
  'faster (tap to hurry), be paused (speed 0 while the exit question is open) or run instantly (calm / reduced motion:',
  'every tween and sleep resolves at once, so a scene jumps to its end state).',
  '',
  '  RP                     the roleplay object every layer adds to; rp-engine.js publishes it as window.PODRP',
  '                         once the whole engine has loaded (book.js and the dock check for it)',
  '  esc, clamp, rd         HTML escaping, clamping, rounding (rd(n, k): to 1/k)',
  '  CANCEL                 the value a cancelled choreography throws',
  '  M                      2D affine matrices [a b c d e f] (also RP.M)',
  '  EASE                   easing curves by name (also RP.EASE)',
  '  clock                  { now, speed, test, instant, running, tickers, … }; tweens, timers: what the loop runs',
  '  startClock, stopClock, killAll   start / stop the loop; resolve and drop every pending tween and timer',
  '  tw(obj, to, d, ease)   tween numeric properties (last writer wins per object + property)',
  '  sleep(ms)              a promise resolved by the scene clock'
], { name: 'roleplay/kernel', exports: `{ ${kernelExports.join(', ')} }` }) +
  `\n  const RP = window.PODRP || {};   // published as window.PODRP by rp-engine.js\n${helpers.join('\n')}\n\n${matrices.join('\n')}\n\n${clockB.join('\n')}\n\n` + define('roleplay/kernel', kernelExports);
out.add('roleplay/rp-kernel.js', kernelText);

// rp-rig.js
const rigText = header('the character rig and the movable props.', [
  'Rig: a layered SVG character with bones and pivots, forward kinematics, two-bone IK for the arms, and procedural',
  'breathing, blinking, tail, wings, walk cycle and talking mouth on top of keyed poses. Prop: every movable object has a',
  'parent (the world or a hand) and a local transform, so a held object follows the hand and is handed over without a',
  'jump. Rigs are defined by each scenario (see roleplay/rp-art.js and docs/ROLEPLAY_ENGINE.md).',
  '',
  '  Rig    new Rig(svgElement, def, { name, x, y, s, face }) (also RP.Rig)',
  '  Prop   new Prop(scene, id, svgElement)'
], { name: 'roleplay/rig', exports: '{ Rig, Prop }' }) +
  `\n${req('roleplay/kernel', ['RP', 'M', 'clamp', 'rd'])}\n\n${rigB.join('\n')}\n\n${propsB.join('\n')}\n\n` + define('roleplay/rig', ['Rig', 'Prop']);
out.add('roleplay/rp-rig.js', rigText);

// rp-scene.js
const sceneText = header('the mounted scene.', [
  'SC holds the scene that is on screen: its SVG, rigs, props, anchors, layers, camera and animated values.',
  'mountScene() builds it from a scenario environment; the camera keeps both characters in frame on tall phones.',
  '',
  '  SC                          the scene state (also RP.SC)',
  '  mountScene(svg, def, env)   create the rigs and props of a scenario environment',
  '  measureView(), applyCam()   fit the visible world to the stage box; apply the camera (also RP.measureView)',
  '  anchor(a)                   a named anchor, a prop or a point → [x, y] (also RP.anchor)'
], { name: 'roleplay/scene', exports: '{ SC, mountScene, measureView, applyCam, anchor }' }) +
  `\n${req('roleplay/kernel', ['RP', 'M', 'clamp'])}\n${req('roleplay/rig', ['Rig', 'Prop'])}\n\n${sceneB.join('\n')}\n\n` + define('roleplay/scene', SCENE);
out.add('roleplay/rp-scene.js', sceneText);

// rp-director.js
let dirBody = dirB.slice(1).join('\n');   // without the section header (it becomes the module header)
dirBody = once(dirBody, '\n      async say(w, line, o = {}) {\n', '\n      async say(w, line, o = {}) {\n        const UI = ui();\n', 'say');
const dirText = header('the director: the action vocabulary.', [
  'Scenario choreography is written in these actions (D.say, D.walk, D.reach, D.grab, D.place, D.cam, D.nod, …).',
  'Every action is cancellable: a director belongs to one run (RUN.tok), and an action of a superseded run throws',
  'CANCEL, so an exit or a new answer stops the old choreography at its next step.',
  '',
  '  create({ ui, playCue, playVoice }) → { RUN, director }',
  '    ui                   () => the roleplay UI (created after the director; D.say shows its bubble there)',
  '    playCue, playVoice   scene sound cues and recorded voice lines (rp-engine.js, audio section)',
  '    RUN                  { tok, fast }: the current run; director() a new director for it (also RP.director)'
], { name: 'roleplay/director', exports: '{ create }', core: '`const UI = ui();`' }) +
  `\n${req('roleplay/kernel', ['RP', 'CANCEL', 'M', 'clamp', 'rd', 'clock', 'tw', 'sleep'])}\n${req('roleplay/scene', ['SC', 'anchor'])}\n\n` +
  `  /**\n   * @param {object} deps  see the header\n   */\n  function create({ ui, playCue, playVoice }) {\n${indent(dirBody.split('\n'), 2).join('\n')}\n\n    return { RUN, director };\n  }\n\n` +
  define('roleplay/director', ['create']);
{ const free = freeCoreUses(dirText, 'UI', 'ui'); expect(!free.length, 'the director reads UI only after const UI = ui() (lines ' + free.join(', ') + ')'); }
out.add('roleplay/rp-director.js', dirText);

// rp-store.js
const storeText = header('roleplay progress in the browser.', [
  'Its own versioned key (also listed in config/storage.js). Map progress, XP and the bridge are never read or written',
  'here. A missing, corrupt or foreign value falls back to the defaults; private mode (no storage) is silently ignored.',
  '',
  '  STORE_KEY     the localStorage key',
  '  load()        { v: 1, done: { <scenario id>: { n, at } }, brand: null | "concept" | "neutral", tr: boolean }',
  '  save(state)   write it back',
  'rp-engine.js publishes them as PODRP.store = { key, load, save, reset } (the Design Lab reset uses it).'
], { name: 'roleplay/store', exports: '{ STORE_KEY, load, save }' }) +
  `\n${storeKey.join('\n')}\n\n${perB.slice(1).join('\n')}\n\n` + define('roleplay/store', STORE);
out.add('roleplay/rp-store.js', storeText);

// rp-ui-text.js
const textText = header('interface text and icons.', [
  'The hub and scene interface text in Hungarian and Romanian (the conversation itself is in the scenario file), and the',
  'interface icons (24 × 24 SVG paths). Placeholders: {0}, {1} are filled in order by tx(key, …) in roleplay/rp-ui.js;',
  'a key missing in one language falls back to Hungarian, then to the key itself.',
  '',
  '  TXT   { hu: { key: text }, ro: { key: text } }',
  '  IC    { name: SVG path markup }'
], { name: 'roleplay/ui-text', exports: '{ TXT, IC }' }) + `\n${txtB.join('\n')}\n${icB.join('\n')}\n\n` + define('roleplay/ui-text', TEXT);
out.add('roleplay/rp-ui-text.js', textText);

// rp-ui.js
let uiBody = [...uiHead, ...uiMid, ...uiRest].join('\n');
uiBody = once(uiBody, "\n  function onClick(e) {\n", "\n  function onClick(e) {\n    const P = host();\n", 'onClick');
const uiText = header('the interface.', [
  'The hub (scenario cards), the scene chrome (title, step stones, help, translation), Podi\'s and the learner\'s speech',
  'bubbles, the answers with their hints and tips, progress for screen readers, the completion card and the exit',
  'question. Keyboard: 1–3 or A–C answer, Tab stays inside the completion card and the exit question, Escape asks first.',
  '',
  '  create({ host, CTL, LINK, SCEN, lang, calm, lite, choose, exitScene, skipIntro, startScenario })',
  '    → { UI, tx, L, rootEl, onEscCapture }',
  '    host                 () => the host core handle (null until the hub first opens)',
  '    CTL, LINK, SCEN      controller state, host links (avatar, detail, sound), the scenario registry',
  '    lang, calm, lite     current language, calm (reduced motion), lite detail',
  '    choose, exitScene, skipIntro, startScenario   controller actions',
  '  Creating it sets RP.UI, RP.tx, RP.L, RP.txl, RP.brandKey and RP.ic.'
], { name: 'roleplay/ui', exports: '{ create }', core: '`const P = host();`' }) +
  `\n${req('roleplay/kernel', ['RP', 'esc', 'clamp', 'rd', 'M', 'clock', 'stopClock'])}\n${req('roleplay/scene', ['SC', 'mountScene', 'measureView', 'applyCam'])}\n` +
  `${req('roleplay/store', ['load', 'save'])}\n${req('roleplay/ui-text', ['TXT', 'IC'])}\n\n` +
  `  /**\n   * @param {object} deps  see the header\n   */\n  function create({ host, CTL, LINK, SCEN, lang, calm, lite, choose, exitScene, skipIntro, startScenario }) {\n` +
  `${indent(uiBody.split('\n'), 2).join('\n')}\n\n    return { UI, tx, L, rootEl, onEscCapture };\n  }\n\n` + define('roleplay/ui', ['create']);
{ const free = freeCoreUses(uiText, 'P', 'host'); expect(!free.length, 'the UI reads P only after const P = host() (lines ' + free.join(', ') + ')'); }
out.add('roleplay/rp-ui.js', uiText);

/* ------------------------------------------------------------------ rp-engine.js */
// Bottom-up, so earlier indices stay valid.
ed.replace(uis, hst - 2, [
  '  /* ================================================================== UI: roleplay/rp-ui.js (interface text and icons: roleplay/rp-ui-text.js) */',
  "  const { UI, tx, L, rootEl, onEscCapture } = PODBOOK.require('roleplay/ui').create({ host: () => P, CTL, LINK, SCEN, lang, calm, lite, choose, exitScene, skipIntro, startScenario });"
]);
ed.replace(per, reg - 3, ['  /* ================================================================== persistence (roleplay only): roleplay/rp-store.js */']);
ed.replace(dir, aud - 2, [
  '  /* ================================================================== director (the action vocabulary): roleplay/rp-director.js */',
  "  const { RUN, director } = PODBOOK.require('roleplay/director').create({ ui: () => UI, playCue, playVoice });   // UI: created below; playCue, playVoice: audio, below"
]);
ed.replace(mat, dir - 2, []);
ed.lines.splice(mat - 1, 1);   // the blank line before the matrices
ed.replace(rpLine + 1, rpLine + 5, []);
// The engine publishes the object the layers share: window.PODRP still appears only once the whole engine has loaded,
// as before (book.js and the dock treat a missing PODRP as "no roleplay").
line(rpLine, '  const RP = window.PODRP = window.PODRP || {};');
ed.lines[rpLine] = "  const RP = window.PODRP = PODBOOK.require('roleplay/kernel').RP;   // the object the layers share (rp-kernel.js)";

// What the rest of rp-engine.js still uses from each layer → one require per layer, right after the RP line.
const rest = codeIdentifiers(ed.text());
const pick = list => list.filter(n => rest.has(n));
const layers = [
  ['roleplay/kernel', pick(KERNEL)],
  ['roleplay/scene', pick(SCENE)],
  ['roleplay/store', pick(STORE)]
];
expect(!pick(RIG).length, 'rp-engine.js no longer uses Rig or Prop');
expect(!pick(TEXT).length, 'rp-engine.js no longer uses TXT or IC');
expect(!pick(['objId', 'oid', 'loop', 'decK', 'EASE']).length, 'kernel internals stay inside the kernel');
expect(!rest.has('STORE_KEY') || pick(STORE).includes('STORE_KEY'), 'STORE_KEY');
const missingExports = layers.flatMap(([mod, list]) => list.filter(n => mod === 'roleplay/kernel' && !kernelExports.includes(n)));
expect(!missingExports.length, 'kernel exports everything rp-engine.js uses: ' + missingExports);
ed.insertAfter(rpLine, [
  '  /* Layers below the controller (loaded before this file): kernel (clock, tweens, matrices), rig and props, scene,',
  '   * director, store, UI. See the header and docs/ROLEPLAY_ENGINE.md. */',
  ...layers.filter(([, list]) => list.length).map(([mod, list]) => req(mod, list))
]);

// The header's layer map now names the files.
const hdrFrom = ed.findIn('* Layers (all inside window.PODRP):');
const hdrTo = ed.findIn('*   UI                  hub (scenario selection), scene chrome, bubbles, answers, hints, progress, completion, exit confirm');
ed.replace(hdrFrom, hdrTo, [
  ' * Layers (all inside window.PODRP; Phase 7 moved each into its own file, loaded before this one):',
  ' *   roleplay/rp-kernel.js    one rAF loop, a scene clock that can run faster (tap to hurry) or instantly (calm / reduced),',
  ' *                            tweens, easing, 2D matrices',
  ' *   roleplay/rp-rig.js       Rig: layered SVG character: bones with pivots, forward kinematics, two-bone IK for arms,',
  ' *                            procedural breathing / blinking / tail / walk cycle / speech mouth on top of keyed poses;',
  ' *                            props: every movable object has a parent (the world or a hand) and a local transform, so a',
  ' *                            held object follows the hand exactly and is handed over without jumping',
  ' *   roleplay/rp-scene.js     the mounted scene (rigs, props, anchors, layers, camera)',
  ' *   roleplay/rp-director.js  director (D): the cancellable action vocabulary scenario choreography is written in',
  ' *   roleplay/rp-store.js     roleplay progress (its own versioned key)',
  ' *   roleplay/rp-ui.js        UI: hub (scenario selection), scene chrome, bubbles, answers, hints, progress, completion,',
  ' *                            exit confirm (its text and icons: roleplay/rp-ui-text.js)',
  ' *   this file                scene audio links, the scenario registry, the controller (an explicit state machine:',
  ' *                            select → loading → intro → podiSpeaking → awaiting → learnerSpeaking → evaluating →',
  ' *                            reacting → feedback → retry | advancing → … → completing → completed → exiting) and the',
  ' *                            host integration (book.js)'
]);

const textEngine = ed.text();
for (const gone of ['class Rig', 'class Prop', 'function director()', 'function load()', 'const TXT = {', 'const IC = {', 'function mountScene', 'function tw(']) {
  expect(!textEngine.includes(gone), 'rp-engine.js no longer contains ' + gone);
}
out.commit();
fs.writeFileSync(ed.file, textEngine);
console.log('rp-engine.js now', lineCount(textEngine), 'lines;', out.files.map(f => `${f} ${lineCount(fs.readFileSync(path.join(APP, f), 'utf8'))}`).join('; '));
