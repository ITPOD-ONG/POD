/**
 * The prototype's audio engine (audio.js), the parts that run without Web Audio: the soundscape resolver (map
 * situation → ambience beds, sparse events, muffle, music mood and the production ambient profile id), the saved
 * settings (key, format, validation), the subscribers, the opt-in, the page-visibility switch and the interior
 * (restaurant) isolation state. Sound itself needs a browser: tests/prototype/regression/roleplay-audio.plan.cjs measures it.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { source, plain, loadModules } from './load.mjs';

const KEY = 'pod.audio-settings.v1', OPTIN = 'pod.design-lab.audio-optin.v1';
const DEFAULTS = { muted: false, volumes: { music: .45, ambience: .55, effects: .65, voice: 1 } };
const PROFILES = ['day_spring', 'day_summer', 'day_autumn', 'day_winter', 'night', 'rain', 'snow', 'shelter'];

/** Loads audio.js in a fresh context: no AudioContext, a stand-in localStorage holding `saved`, page listeners kept. */
function loadAudio({ saved = {}, hidden = false, denied = false } = {}) {
  const store = new Map(Object.entries(saved)), writes = [], page = {};
  const localStorage = {
    getItem: k => { if (denied) throw new Error('storage denied'); return store.has(k) ? store.get(k) : null; },
    setItem: (k, v) => { writes.push(k); store.set(k, String(v)); },
    removeItem: k => { writes.push('-' + k); store.delete(k); }
  };
  const document = { hidden, addEventListener: (t, fn) => { page[t] = fn; } };
  const ctx = { console, localStorage, document, addEventListener: (t, fn) => { page[t] = fn; } };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(source('engines/audio.js'), ctx, { filename: 'engines/audio.js' });
  return { A: ctx.PODAUDIO, store, writes, page, document };
}
const { A } = loadAudio();
const sc = c => plain(A.soundscape(c));

test('a sunny summer day in the village: the river and the village murmur, birds, taps and the odd bell', () => {
  const day = {
    profile: 'day_summer', phase: 'day', season: 'summer', condition: 'sunny', region: 'village',
    layers: { wind: 0, cold: 0, rain: 0, water: .6, murmur: .55, fire: 0 },
    events: { birds: .35, rooster: 0, crickets: 0, owl: 0, bells: .006, thunder: 0, leaves: 0, drips: 0, taps: .05, crackle: 0 },
    muffle: false, mood: 'day'
  };
  assert.deepEqual(sc({ phase: 'day', season: 'summer', condition: 'sunny', region: 'village' }), day);
  assert.deepEqual(sc({}), day, 'missing fields mean a sunny summer day in the village');
  const storm = { phase: 'night', season: 'winter', condition: 'storm', region: 'camp' };
  assert.deepEqual(sc(storm), sc(storm), 'the same situation always gives the same answer');
});

test('every situation resolves to a production ambient profile, with bed levels between 0 and 1', () => {
  let n = 0;
  for (const phase of ['dawn', 'day', 'dusk', 'night']) for (const season of ['spring', 'summer', 'autumn', 'winter'])
    for (const condition of ['sunny', 'cloudy', 'rain', 'storm', 'snow', 'wind', 'fog']) for (const region of ['village', 'fields', 'river', 'town', 'camp']) {
      const s = sc({ phase, season, condition, region }), at = JSON.stringify({ phase, season, condition, region });
      n++;
      assert.equal(s.profile, condition === 'storm' ? 'shelter' : condition === 'snow' ? 'snow' : condition === 'rain' ? 'rain' : phase === 'night' ? 'night' : 'day_' + season, at);
      assert.deepEqual(Object.keys(s.layers), ['wind', 'cold', 'rain', 'water', 'murmur', 'fire'], at);
      assert.deepEqual(Object.keys(s.events), ['birds', 'rooster', 'crickets', 'owl', 'bells', 'thunder', 'leaves', 'drips', 'taps', 'crackle'], at);
      assert.ok(Object.values(s.layers).every(v => v >= 0 && v <= 1), at + ' ' + JSON.stringify(s.layers));
      assert.ok(Object.values(s.events).every(v => v >= 0), at + ' ' + JSON.stringify(s.events));
      assert.equal(s.mood, phase === 'night' || phase === 'dusk' ? 'night' : 'day', at);
      assert.equal(s.muffle, condition === 'snow' || condition === 'fog', at);
    }
  assert.equal(n, 560);
});

test('weather is applied last: rain brings drips and silences the night, a storm is heard from shelter, snow muffles', () => {
  const rain = sc({ phase: 'night', season: 'summer', condition: 'rain' });
  assert.deepEqual([rain.layers.rain, rain.events.drips, rain.events.crickets, rain.events.owl], [.7, .8, 0, 0]);
  const storm = sc({ phase: 'night', season: 'summer', condition: 'storm', region: 'town' });
  assert.deepEqual([storm.layers.rain, storm.layers.wind, storm.layers.cold, storm.layers.murmur, storm.layers.fire, storm.events.thunder, storm.events.bells],
    [.9, .7, 0, 0, 0, .035, 0]);
  const snow = sc({ phase: 'day', season: 'winter', condition: 'snow' });
  assert.deepEqual([snow.layers.wind, snow.layers.cold, snow.events.crickets], [0, .45, 0]);
  const wind = sc({ phase: 'day', season: 'winter', condition: 'wind' });
  assert.deepEqual([wind.layers.wind, wind.layers.cold], [0, .75], 'winter wind is heard as the cold wind');
});

test('regions: louder water by the river, a camp fire at the camp, bells in town and, from dusk, the camp fire above it', () => {
  assert.equal(sc({ phase: 'day', region: 'river' }).layers.water, 1);
  const camp = sc({ phase: 'day', region: 'camp' });
  assert.deepEqual([camp.layers.fire, camp.events.crackle, camp.layers.murmur], [.7, .9, 0]);
  assert.equal(sc({ phase: 'day', region: 'town' }).events.bells, .006 * 2.5);
  assert.deepEqual(['day', 'dusk', 'night'].map(phase => sc({ phase, region: 'town' }).layers.fire), [0, .12, .12]);
  assert.deepEqual(['dusk', 'night'].map(phase => sc({ phase, region: 'village' }).layers.fire), [0, 0]);
});

test('every sound and profile the settings sheet can name has a Hungarian and a Romanian label', () => {
  const STR = loadModules(['app/namespace.js', 'i18n/strings.js']).require('i18n/strings');
  const s = sc({});
  const keys = [...Object.keys(s.layers), ...Object.keys(s.events)].map(k => 'snd_' + k).concat(PROFILES.map(p => 'pr_' + p));
  for (const lang of ['hu', 'ro']) assert.deepEqual(keys.filter(k => typeof STR[lang][k] !== 'string' || !STR[lang][k]), [], lang);
});

test('saved settings: key, format and validation; anything unreadable falls back to the defaults', () => {
  assert.equal(A.SETTINGS_KEY, KEY);
  assert.deepEqual(plain(A.DEFAULT_SETTINGS), DEFAULTS);
  assert.ok(Object.isFrozen(A.DEFAULT_SETTINGS) && Object.isFrozen(A.DEFAULT_SETTINGS.volumes));
  assert.deepEqual(plain(A.CHANNELS), ['music', 'ambience', 'effects', 'voice']);
  assert.deepEqual(plain(A.getSettings()), DEFAULTS);
  const saved = JSON.stringify({ version: 1, muted: true, volumes: { music: 0, ambience: .3, effects: 2, voice: 'loud' } });
  assert.deepEqual(plain(loadAudio({ saved: { [KEY]: saved } }).A.getSettings()), { muted: true, volumes: { music: 0, ambience: .3, effects: .65, voice: 1 } },
    'valid volumes are kept, invalid ones use the default');
  for (const raw of [JSON.stringify({ version: 2, muted: true }), '{not json', 'null', JSON.stringify({ version: 1, muted: 'yes' })])
    assert.deepEqual(plain(loadAudio({ saved: { [KEY]: raw } }).A.getSettings()), DEFAULTS, raw);
  assert.deepEqual(plain(loadAudio({ saved: { [KEY]: saved }, denied: true }).A.getSettings()), DEFAULTS, 'storage refused');
});

test('a change saves the whole settings in the same format and tells the subscribers; invalid or unchanged values do nothing', () => {
  const { A: B, store, writes } = loadAudio();
  const heard = [];
  const off = B.subscribe(() => heard.push(B.getSettings().muted));
  B.subscribe(() => { throw new Error('a broken listener'); });
  B.setVolume('music', .2);
  assert.deepEqual(JSON.parse(store.get(KEY)), { version: 1, muted: false, volumes: { music: .2, ambience: .55, effects: .65, voice: 1 } });
  B.setMuted(true);
  assert.deepEqual(JSON.parse(store.get(KEY)), { version: 1, muted: true, volumes: { music: .2, ambience: .55, effects: .65, voice: 1 } });
  assert.deepEqual([heard, writes], [[false, true], [KEY, KEY]], 'a throwing listener does not stop the others');
  B.setVolume('music', .2); B.setVolume('drums', .5); B.setVolume('voice', 1.5); B.setVolume('voice', -.1); B.setVolume('voice', '1'); B.setMuted(true);
  assert.deepEqual([heard.length, writes.length], [2, 2]);
  const copy = B.getSettings();
  copy.muted = false; copy.volumes.music = 1;
  assert.deepEqual(plain(B.getSettings()), { muted: true, volumes: { music: .2, ambience: .55, effects: .65, voice: 1 } }, 'getSettings() hands out a copy');
  off();
  B.setMuted(false);
  assert.deepEqual([heard.length, JSON.parse(store.get(KEY)).muted], [2, false], 'an unsubscribed listener hears nothing');
});

test('the opt-in is remembered once sound starts and forgotten when it is turned off; without Web Audio sound stays off', async () => {
  assert.equal(loadAudio({ saved: { [OPTIN]: '1' } }).A.optedIn, true);
  assert.equal(loadAudio().A.optedIn, false);
  assert.equal(loadAudio({ saved: { [OPTIN]: '1' }, denied: true }).A.optedIn, false);
  const { A: C, store, writes } = loadAudio({ saved: { [OPTIN]: '1' } });
  assert.equal(await C.activate(), false, 'this test context has no Web Audio');
  assert.deepEqual([C.active, writes], [false, []]);
  const heard = [];
  C.subscribe(() => heard.push(1));
  C.deactivate();
  assert.deepEqual([C.active, C.optedIn, store.has(OPTIN), writes, heard.length], [false, false, false, ['-' + OPTIN], 1]);
  assert.equal(C.play('effects', 'sfx.ui.tap'), false, 'nothing plays while sound is off');
});

test('a hidden page is silent: hiding, leaving and returning switch the engine', async () => {
  const { A: D, page, document } = loadAudio();
  assert.equal(D.stats().visible, true);
  page.pagehide();
  assert.equal(D.stats().visible, false);
  page.pageshow();
  assert.equal(D.stats().visible, true);
  document.hidden = true;
  page.visibilitychange();
  assert.equal(D.stats().visible, false);
  assert.equal(await D.activate(), false, 'a hidden page never starts sound');
  document.hidden = false;
  page.visibilitychange();
  assert.equal(D.stats().visible, true);
  const hidden = loadAudio({ hidden: true });
  assert.deepEqual([hidden.A.stats().visible, await hidden.A.activate(), hidden.writes], [false, false, []]);
});

test('restaurant isolation: inside an interior the outdoor scape is only remembered; leaving brings the latest one back', () => {
  const { A: E } = loadAudio();
  const day = E.soundscape({ phase: 'day' }), night = E.soundscape({ phase: 'night' });
  E.setScape(day);
  assert.deepEqual([E.env, E.scape.profile, E.stats().profile], ['world', 'day_summer', 'day_summer']);
  assert.equal(E.enterScene('rp:test', 'restaurant'), true);
  assert.deepEqual([E.env, E.stats().profile, E.scape.profile], ['rp:test', 'restaurant', 'day_summer'],
    'the interior plays; the settings sheet still describes the outdoors');
  E.setScape(night);
  assert.deepEqual([E.stats().profile, E.scape.profile, E.stats().worldProfile], ['restaurant', 'night', 'night'], 'a map change inside is only remembered');
  assert.equal(E.enterScene('rp:test', 'restaurant'), true, 'entering the active scene again keeps it');
  assert.deepEqual([E.enterScene('rp:other', 'cellar'), E.enterScene('', 'restaurant')], [false, false], 'unknown interior, no scene id');
  assert.equal(E.exitScene('rp:other'), false, 'only the active scene can be left');
  assert.equal(E.exitScene('rp:test'), true);
  assert.deepEqual([E.env, E.stats().profile, E.scape.profile], ['world', 'night', 'night']);
  assert.equal(E.exitScene('rp:test'), false, 'already outside');
  E.enterScene('rp:test', 'restaurant');
  assert.deepEqual([E.exitScene(), E.env], [true, 'world'], 'leaving without an id leaves the active scene');
});
