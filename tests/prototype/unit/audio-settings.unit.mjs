/**
 * Sound and animation settings (features/audio-settings.js): the settings gear and its sound-state badge, the settings
 * sheet, the animation setting (Automatic · Rich · Calm), the soundscape the map asks for, and the answer, lesson and
 * button sounds read from the lesson state around each click or Enter. The audio engine, the shared core and the page
 * are stand-ins; the markup and the decisions are the module's own. Sound itself is covered in the browser by
 * tests/prototype/regression/roleplay-audio.plan.cjs.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadModules, ALL_MODULES, plain } from './load.mjs';

const timers = [], listeners = [], stored = [], htmlClass = [], asked = new Set();
let gears = [];
const document = {
  hidden: false,
  addEventListener: (type, fn, capture) => listeners.push({ type, fn, capture: capture === true }),
  querySelectorAll: sel => (sel === '.w-soundbtn' ? gears : []),
  documentElement: { classList: { toggle: (c, on) => htmlClass.push([c, on]) } }
};
const PODGUI = { icon: (n, c) => `<gi ${n}${c ? ' ' + c : ''}>`, has: c => c !== 'voice' };
const NS = loadModules(ALL_MODULES, {
  document, PODGUI, setTimeout: fn => timers.push(fn), localStorage: { setItem: (k, v) => stored.push([k, v]) }
});
const AS = NS.require('features/audio-settings');
const { MOTION_KEY, DETAIL_KEY } = NS.require('config/storage');
const STR = NS.require('i18n/strings');
const flush = () => { while (timers.length) timers.shift()(); };

/** A stand-in for window.PODAUDIO with the members the module uses; calls are recorded. */
function engine({ active = false, muted = false, optedIn = false, scape = null } = {}) {
  const e = {
    CHANNELS: ['music', 'ambience', 'effects', 'voice'],
    active, optedIn, scape, calls: [], subs: [],
    settings: { muted, volumes: { music: .45, ambience: .55, effects: .65, voice: 1 } },
    getSettings: () => ({ muted: e.settings.muted, volumes: { ...e.settings.volumes } }),
    subscribe: fn => e.subs.push(fn),
    notify: () => e.subs.forEach(fn => fn()),
    soundscape: o => ({ profile: 'resolved', ...o }),
    setScape: sc => e.calls.push(['setScape', plain(sc)]),
    activate: () => { e.calls.push(['activate']); e.active = true; return Promise.resolve(true); },
    deactivate: () => { e.calls.push(['deactivate']); e.active = false; },
    setMuted: m => { e.calls.push(['setMuted', m]); e.settings.muted = m; },
    setVolume: (c, v) => e.calls.push(['setVolume', c, v]),
    voiceTest: () => e.calls.push(['voiceTest'])
  };
  return e;
}

/** Creates the module with a stand-in core (P). `noCore` starts before the first render (core() is null). */
function setup({ aud = engine(), noCore = false, tab = 'map', screen = 'world', idx = 0, calm = false, motion = 'auto', devReduce = false,
  lesson = null, life = { ctx: { phase: 'day', season: 'summer', condition: 'sunny' } } } = {}) {
  listeners.length = 0; timers.length = 0; stored.length = 0; htmlClass.length = 0; gears = [];
  const log = [], sounds = [];
  const P = {
    S: { tab, calm, motion, overlay: null, lesson },
    t: (k, ...a) => { asked.add(k); return a.length ? `${k}(${a.join('|')})` : k; },
    esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'),
    icon: n => `<x-${n}>`,
    currentIdx: () => idx,
    motionOn: () => P.S.motion === 'on',          // as in shared/core.js: only an explicit "on"
    deviceReduce: () => devReduce,
    rerender: () => log.push('rerender'),
    toast: m => log.push('toast ' + m),
    openOverlay: (o, id) => log.push(`overlay ${o.type} ${id}`)
  };
  const W = { screen, life, detail: 'rich', cineRegion: null, dirty: false };
  const actions = {};
  let core = noCore ? null : P;
  const api = AS.create({
    core: () => core, W, AUD: aud, actions, refocus: sel => log.push('refocus ' + sel),
    sfx: (id, o) => sounds.push(o ? [id, plain(o)] : [id])
  });
  const on = type => listeners.filter(l => l.type === type).map(l => l.fn);
  return { api, P, W, actions, aud, log, sounds, on, setCore: () => { core = P; } };
}
/** A clicked element: matches the selectors the module asks closest() for. */
function clicked(action, { disabled = false, button = true } = {}) {
  const el = { dataset: action ? { action } : {}, disabled };
  el.closest = sel => ((button && sel === 'button, a, [role="switch"]') || sel.includes(`[data-action="${action}"]`) ? el : null);
  return el;
}

test('creating it adds four page listeners, the six settings actions and one engine subscription', () => {
  const s = setup();
  assert.deepEqual(listeners.map(l => [l.type, l.capture]), [['click', true], ['input', false], ['click', true], ['keydown', true]]);
  assert.deepEqual(Object.keys(s.actions), ['motionmode', 'audio', 'audioon', 'audiooff', 'audiomute', 'voicetest']);
  assert.deepEqual(plain(Object.keys(s.api)), ['updateScape', 'soundState', 'soundBtn', 'audioHTML']);
  assert.equal(s.aud.subs.length, 1);
  assert.equal(setup({ aud: null }).on('click').length, 2, 'the same listeners without an engine');
});

test('the gear shows the sound state: off without the engine or before sound is on, muted, on', () => {
  assert.equal(setup({ aud: null }).api.soundState(), 'off');
  assert.equal(setup().api.soundState(), 'off');
  assert.equal(setup({ aud: engine({ active: true, muted: true }) }).api.soundState(), 'muted');
  const on = setup({ aud: engine({ active: true }) });
  assert.equal(on.api.soundState(), 'on');
  assert.equal(on.api.soundBtn(), '<button type="button" class="w-soundbtn g-gear is-on" data-action="audio" id="sound-btn" aria-label="audioBtnOn">' +
    '<gi gear g-gear-ic><span class="g-gear-st" aria-hidden="true"><gi sound></span></button>');
  assert.match(setup({ aud: engine({ active: true, muted: true }) }).api.soundBtn('hud-gear'),
    /^<button type="button" class="w-soundbtn g-gear is-muted" data-action="audio" id="hud-gear" aria-label="audioBtnMuted"><gi gear g-gear-ic><span class="g-gear-st" aria-hidden="true"><gi soundOff><\/span><\/button>$/);
  assert.match(setup({ aud: null }).api.soundBtn(), /class="w-soundbtn g-gear is-off" .*aria-label="audioBtnOff".*<gi soundOff>/);
});

test('engine changes redraw every gear on the page, once the core exists', () => {
  const s = setup({ aud: engine({ active: true }), noCore: true });
  const gear = () => ({ className: 'old', innerHTML: '', attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } });
  gears = [gear(), gear()];
  s.aud.notify();
  assert.ok(gears.every(g => g.className === 'old'), 'nothing to redraw before the first render');
  s.setCore();
  s.aud.settings.muted = true;
  s.aud.notify();
  for (const g of gears) {
    assert.equal(g.className, 'w-soundbtn g-gear is-muted');
    assert.deepEqual(g.attrs, { 'aria-label': 'audioBtnMuted' });
    assert.equal(g.innerHTML, '<gi gear g-gear-ic><span class="g-gear-st" aria-hidden="true"><gi soundOff></span>');
  }
});

test("the soundscape follows the map: the current lesson's region, the camp tab, the bridge cinematic, the start screen", () => {
  const scape = o => { const s = setup(o); s.api.updateScape(); return s.aud.calls; };
  assert.deepEqual(scape({ idx: 0 }), [['setScape', { profile: 'resolved', phase: 'day', season: 'summer', condition: 'sunny', region: 'village' }]]);
  assert.deepEqual([2, 3, 5, 6, 7, 8, 9].map(idx => scape({ idx })[0][1].region), ['village', 'fields', 'fields', 'river', 'town', 'town', 'town'],
    'after the last lesson the region of the last checkpoint');
  assert.equal(scape({ tab: 'opps', idx: 0 })[0][1].region, 'camp');
  assert.equal(scape({ screen: 'select', idx: 6 })[0][1].region, 'village');
  assert.equal(scape({ noCore: true, idx: 6 })[0][1].region, 'village', 'before the first render');
  const cine = setup({ idx: 0 });
  cine.W.cineRegion = 'river';
  cine.api.updateScape();
  assert.equal(cine.aud.calls[0][1].region, 'river');
  assert.deepEqual(scape({ life: { ctx: { phase: 'night', season: 'winter', condition: 'snow' } } })[0][1],
    { profile: 'resolved', phase: 'night', season: 'winter', condition: 'snow', region: 'village' });
  assert.deepEqual(scape({ life: null }), [], 'nothing before the living map exists');
  assert.doesNotThrow(() => setup({ aud: null }).api.updateScape());
});

test('the settings sheet before sound is on: the animation setting, an enable button, the four volumes, no off button', () => {
  const html = setup().api.audioHTML();
  assert.match(html, /^<div class="pod-backdrop" data-action="close"><\/div><section class="pod-sheet w-audiosheet" role="dialog" aria-modal="true" aria-labelledby="audio-title">/);
  assert.match(html, /<p class="sheet-kicker">audioOff<\/p><h2 id="audio-title" tabindex="-1">settingsTitle<\/h2>/);
  assert.match(html, /<div class="sheet-body"><section class="w-motionset" aria-labelledby="motion-lbl">/);
  assert.match(html, /data-action="audioon" id="audio-on">/);
  assert.match(html, /role="switch" aria-checked="false" data-action="audiomute" id="audio-mute"/);
  const vols = [...html.matchAll(/<input type="range" id="vol-(\w+)" min="0" max="100" step="5" value="(\d+)" data-vol="\1" aria-valuetext="\2%" style="--v:\2%"><output for="vol-\1">\2%<\/output>/g)]
    .map(m => [m[1], +m[2]]);
  assert.deepEqual(vols, [['music', 45], ['ambience', 55], ['effects', 65], ['voice', 100]]);
  assert.deepEqual([...html.matchAll(/<li class="w-vol g-has-ic"><gi (\w+) g-vol-ic>/g)].map(m => m[1]), ['music', 'ambience', 'effects'], 'the game-UI icon where one exists');
  assert.match(html, /<li class="w-vol"><label for="vol-voice">/);
  assert.match(html, /data-action="voicetest" disabled title="voiceTestDesc">/);
  assert.doesNotMatch(html, /id="audio-off"|w-audio-now/);
  assert.match(setup({ aud: null }).api.audioHTML(), /<ul class="w-vols"><\/ul>/, 'no volumes without an engine');
});

test('the settings sheet with sound on: what is playing now, the voice test and the off button; muted', () => {
  const scape = { profile: 'rain', layers: { wind: .3, rain: .7, water: .05, murmur: .2 }, events: { drips: .8, birds: 0, owl: .02 } };
  const html = setup({ aud: engine({ active: true, scape }) }).api.audioHTML();
  assert.match(html, /<p class="sheet-kicker">audioOn<\/p>/);
  assert.doesNotMatch(html, /id="audio-on"/);
  assert.match(html, /data-action="voicetest" title="voiceTestDesc">/);
  assert.match(html, /<p class="w-audio-now" role="status">[\s\S]*?<span>audioNow\(sc_profile\(pr_rain\|snd_wind, snd_rain, snd_murmur, snd_drips, snd_owl\)\)<\/span><\/p>/,
    'beds above 0.05 and events above 0, in order');
  assert.match(html, /<footer class="sheet-foot"><button type="button" class="btn btn-block w-audio-off" data-action="audiooff" id="audio-off">[\s\S]*?audioDisable<\/button><\/footer><\/section>$/);
  const muted = setup({ aud: engine({ active: true, muted: true }) }).api.audioHTML();
  assert.match(muted, /<p class="sheet-kicker">audioMutedLbl<\/p>/);
  assert.match(muted, /aria-checked="true" data-action="audiomute"/);
  assert.match(muted, /data-action="voicetest" disabled/);
  assert.doesNotMatch(muted, /w-audio-now/, 'nothing to describe before the first soundscape');
});

test('the animation setting shows the current choice and why the map is still', () => {
  const read = o => {
    const html = setup(o).api.audioHTML();
    return [[...html.matchAll(/id="mo-(\w+)" aria-pressed="true"/g)].map(m => m[1]), html.match(/<p class="w-motion-now" role="status">(\w+)<\/p>/)[1]];
  };
  assert.deepEqual(read({}), [['auto'], 'motionNowRun']);
  assert.deepEqual(read({ devReduce: true }), [['auto'], 'motionNowDev']);
  assert.deepEqual(read({ motion: 'on', devReduce: true }), [['rich'], 'motionNowRun']);
  assert.deepEqual(read({ calm: true }), [['calm'], 'motionNowCalm']);
  assert.deepEqual([...setup().api.audioHTML().matchAll(/data-action="motionmode" data-v="(\w+)" id="mo-\1"/g)].map(m => m[1]), ['auto', 'rich', 'calm']);
});

test('choosing Rich, Calm or Automatic saves it, redraws and says so; Rich also lifts Lite detail to Rich', () => {
  const s = setup();
  s.W.detail = 'lite';
  s.actions.motionmode({ dataset: { v: 'rich' } });
  assert.deepEqual([s.P.S.calm, s.P.S.motion, s.W.detail, s.W.dirty], [false, 'on', 'rich', true]);
  assert.deepEqual(stored, [[MOTION_KEY, 'on'], [DETAIL_KEY, 'rich']]);
  assert.deepEqual(htmlClass, [['pod-motion', true]]);
  assert.deepEqual(s.log, ['rerender', 'refocus #pod-overlay #mo-rich', 'toast motionLbl: mo_rich']);
  stored.length = 0; htmlClass.length = 0;
  s.actions.motionmode({ dataset: { v: 'calm' } });
  assert.deepEqual([s.P.S.calm, s.P.S.motion, s.W.detail], [true, 'auto', 'rich']);
  assert.deepEqual([stored, htmlClass], [[[MOTION_KEY, 'calm']], [['pod-motion', false]]]);
  stored.length = 0;
  s.actions.motionmode({ dataset: { v: 'auto' } });
  assert.deepEqual([s.P.S.calm, s.P.S.motion], [false, 'auto']);
  assert.deepEqual(stored, [[MOTION_KEY, 'auto']]);
  stored.length = 0;
  s.actions.motionmode({ dataset: { v: 'rich' } });
  assert.deepEqual(stored, [[MOTION_KEY, 'on']], 'Rich detail is left alone');
});

test("the core's Calm switch and the map note's button save the animation setting once the core has changed it", () => {
  const s = setup();
  const [calmClick] = s.on('click');
  calmClick({ target: clicked('calm') });
  assert.deepEqual(stored, [], 'saved after the core has handled the click');
  s.P.S.calm = true;
  flush();
  assert.deepEqual(stored, [[MOTION_KEY, 'calm']]);
  calmClick({ target: clicked('motionon') });
  s.P.S.calm = false; s.P.S.motion = 'on';
  flush();
  calmClick({ target: clicked('calm') });
  s.P.S.motion = 'auto';
  flush();
  assert.deepEqual(stored, [[MOTION_KEY, 'calm'], [MOTION_KEY, 'on'], [MOTION_KEY, 'auto']]);
  calmClick({ target: clicked('tab') });
  calmClick({ target: {} });
  assert.equal(timers.length, 0);
  setup({ noCore: true }).on('click')[0]({ target: clicked('calm') });
  assert.equal(timers.length, 0, 'before the first render');
});

test('sound on, off and mute and the voice test, from the settings sheet', async () => {
  const s = setup();
  s.actions.audio({ id: 'sound-btn' });
  assert.deepEqual(s.log, ['overlay audio sound-btn']);
  s.log.length = 0;
  s.P.S.overlay = { type: 'audio' };
  s.actions.audioon();
  assert.deepEqual(s.aud.calls.map(c => c[0]), ['activate', 'setScape'], 'started and given its soundscape inside the click');
  await new Promise(r => setImmediate(r));
  assert.deepEqual(s.aud.calls.map(c => c[0]), ['activate', 'setScape', 'setScape']);
  assert.deepEqual(s.log, ['rerender', 'refocus #pod-overlay #audio-mute']);
  s.log.length = 0;
  s.actions.audiomute();
  s.actions.audiomute();
  s.actions.voicetest();
  s.actions.audiooff();
  assert.deepEqual(s.aud.calls.slice(3), [['setMuted', true], ['setMuted', false], ['voiceTest'], ['deactivate']]);
  assert.deepEqual(s.log, ['rerender', 'refocus #pod-overlay #audio-mute', 'rerender', 'refocus #pod-overlay #audio-mute', 'rerender', 'refocus #pod-overlay #audio-on']);
  const closed = setup();
  closed.actions.audioon();
  await new Promise(r => setImmediate(r));
  assert.deepEqual(closed.log, [], 'no redraw when the sheet was closed meanwhile');
  const none = setup({ aud: null });
  for (const a of ['audioon', 'audiooff', 'audiomute', 'voicetest']) none.actions[a]();
  none.actions.audio({ id: 'x' });
  assert.deepEqual(none.log, ['overlay audio x'], 'without an engine only the sheet opens');
});

test('a volume slider sets its channel and updates its own readout', () => {
  const s = setup();
  const [onInput] = s.on('input');
  const out = { textContent: '' }, attrs = {}, props = {};
  const slider = {
    dataset: { vol: 'music' }, value: '30', setAttribute: (k, v) => { attrs[k] = v; }, style: { setProperty: (k, v) => { props[k] = v; } },
    parentNode: { querySelector: sel => (sel === 'output' ? out : null) }
  };
  onInput({ target: slider });
  assert.deepEqual(s.aud.calls, [['setVolume', 'music', .3]]);
  assert.deepEqual([attrs, props, out.textContent], [{ 'aria-valuetext': '30%' }, { '--v': '30%' }, '30%']);
  onInput({ target: { dataset: {} } });
  onInput({ target: {} });
  assert.equal(s.aud.calls.length, 1);
  assert.doesNotThrow(() => setup({ aud: null }).on('input')[0]({ target: slider }));
});

test('answer and lesson sounds come from the lesson state before and after the click; other buttons tap', () => {
  const s = setup({ aud: engine({ active: true }), lesson: { fb: null, att: 0, i: 0, done: false } });
  const [, onClick] = s.on('click');
  const play = (change, target = clicked('check')) => {
    onClick({ type: 'click', target });
    change(s.P.S.lesson);                       // what the core's own click handler does meanwhile
    flush();
    return s.sounds.splice(0);
  };
  assert.deepEqual(play(L => { L.fb = { k: 'retry' }; L.att = 1; }), [['sfx.answer.retry']]);
  assert.deepEqual(play(L => { L.fb = { k: 'reveal' }; L.att = 2; }), [['sfx.answer.reveal']]);
  assert.deepEqual(play(L => { L.i = 1; L.fb = null; L.att = 0; }, clicked('next')), [['sfx.ui.tap']], 'moving on is a plain tap');
  assert.deepEqual(play(L => { L.fb = { k: 'correct' }; L.att = 1; }), [['sfx.answer.correct']]);
  assert.deepEqual(play(() => {}), [['sfx.ui.tap']], 'the same feedback again is only a tap');
  assert.deepEqual(play(L => { L.done = true; L.result = { tier: 'gold' }; }), [['sfx.xp'], ['sfx.achievement', { at: .35 }]]);
  assert.deepEqual(play(() => {}), [['sfx.ui.tap']], 'a finished lesson rings once');
  const plain = setup({ aud: engine({ active: true }), lesson: { fb: null, att: 0, i: 4, done: false } });
  plain.on('click')[1]({ type: 'click', target: clicked('check') });
  plain.P.S.lesson.done = true; plain.P.S.lesson.result = {};
  flush();
  assert.deepEqual(plain.sounds, [['sfx.xp']], 'no achievement without a medal');
});

test('no tap for the sound buttons themselves, disabled buttons or anything that is not a button', () => {
  const tap = (target, o = {}) => { const s = setup({ aud: engine({ active: true }), ...o }); s.on('click')[1]({ type: 'click', target }); flush(); return s.sounds; };
  assert.deepEqual(tap(clicked('tab')), [['sfx.ui.tap']]);
  for (const a of ['spot', 'react', 'audioon', 'audiooff', 'audiomute', 'voicetest', 'cineplay']) assert.deepEqual(tap(clicked(a)), [], a);
  assert.deepEqual(tap(clicked('tab', { disabled: true })), [], 'disabled');
  assert.deepEqual(tap(clicked('tab', { button: false })), [], 'not a button, link or switch');
  assert.deepEqual(tap({}), [], 'no element at all');
});

test('sound off: nothing is observed; a returning learner who had sound on gets it back on the first gesture, unless the page is hidden', () => {
  const off = setup();
  off.on('click')[1]({ type: 'click', target: clicked('tab') });
  assert.deepEqual([off.aud.calls, timers.length], [[], 0]);
  const back = setup({ aud: engine({ optedIn: true }) });
  back.on('click')[1]({ type: 'click', target: clicked('tab') });
  flush();
  assert.deepEqual([back.aud.calls, back.sounds], [[['activate']], [['sfx.ui.tap']]]);
  document.hidden = true;
  try {
    const hidden = setup({ aud: engine({ optedIn: true }) });
    hidden.on('click')[1]({ type: 'click', target: clicked('tab') });
    assert.deepEqual([hidden.aud.calls, timers.length], [[], 0]);
  } finally { document.hidden = false; }
  assert.doesNotThrow(() => setup({ aud: null }).on('click')[1]({ type: 'click', target: clicked('tab') }));
  assert.equal(timers.length, 0);
});

test('Enter in the typed answer plays the answer sound; other keys and fields do nothing', () => {
  const s = setup({ aud: engine({ active: true }), lesson: { fb: null, att: 0, i: 0, done: false } });
  const [onKey] = s.on('keydown');
  const input = { id: 'type-in', closest: () => null };
  onKey({ type: 'keydown', key: 'Enter', target: input });
  s.P.S.lesson.fb = { k: 'correct' }; s.P.S.lesson.att = 1;
  flush();
  onKey({ type: 'keydown', key: 'Enter', target: input });
  flush();
  assert.deepEqual(s.sounds, [['sfx.answer.correct']], 'Enter without a new answer is silent: keys never tap');
  onKey({ type: 'keydown', key: 'a', target: input });
  onKey({ type: 'keydown', key: 'Enter', target: { id: 'other' } });
  assert.equal(timers.length, 0);
});

test('every label the gear and the settings sheet show exists in Hungarian and Romanian', () => {
  asked.clear();
  const scape = { profile: 'night', layers: { wind: .3, cold: .2, rain: .1, water: .3, murmur: .2, fire: .1 }, events: { crickets: 1, owl: .1 } };
  for (const o of [{ aud: null }, {}, { aud: engine({ active: true, scape }) }, { aud: engine({ active: true, muted: true }) },
    { calm: true }, { motion: 'on' }, { devReduce: true }]) {
    const s = setup(o);
    s.api.soundBtn(); s.api.audioHTML();
  }
  for (const v of ['auto', 'rich', 'calm']) setup().actions.motionmode({ dataset: { v } });
  asked.delete('close');                        // the close button's label comes from the shared core's own strings
  assert.ok(asked.size >= 40, 'labels collected: ' + asked.size);
  for (const lang of ['hu', 'ro']) assert.deepEqual([...asked].filter(k => typeof STR[lang][k] !== 'string' || !STR[lang][k]), [], lang);
});
