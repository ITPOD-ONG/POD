/**
 * Header and dock (ui/hud.js): the meters, the HU/RO knob, the jump arrow and the dock icons wrap the shared core's
 * markup without changing its ids, actions or labels.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadModules, plain, ALL_MODULES } from './load.mjs';

/** Stand-ins for the browser globals the dock draws with (shared/dragon.js, shared/avatar.js). */
const GLOBALS = {
  DRAGON: { current: () => 3, render: o => `<svg data-dragon="${o.stage}" data-size="${o.size}"></svg>` },
  AVATAR: { render: (a, o) => `<svg data-face="${o.size}"></svg>` }
};
const ic = k => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M${k.length} 0"/></svg>`;
/** The parts of the core handle the HUD uses, with the same markup as shared/core.js. */
function fakeCore(S) {
  const t = (k, ...a) => (a.length ? `${k}(${a.join(',')})` : k);
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  return {
    S, t, esc,
    langToggle: (cls = '') => `<div class="seg ${cls}" role="group" aria-label="${esc(t('langLabel'))}">` +
      ['hu', 'ro'].map(l => `<button type="button" data-action="lang" data-v="${l}" aria-pressed="${S.lang === l}" lang="${l}">${l.toUpperCase()}</button>`).join('') + `</div>`,
    nav: (cls = '') => ['learn', 'practice', 'talk', 'opps', 'profile'].map(k => k === 'talk'
      ? `<button type="button" class="nav-item nav-talk ${cls}" data-action="talk" aria-haspopup="dialog" aria-label="${esc(t('talkLabel'))}">${ic(k)}<span>${t(k)}</span></button>`
      : `<button type="button" class="nav-item ${cls}${S.tab === k ? ' is-on' : ''}" data-action="tab" data-v="${k}"${S.tab === k ? ' aria-current="page"' : ''}>${ic(k)}<span>${t(k)}</span></button>`).join(''),
    jumpBtn: (cls = '') => `<button type="button" class="jump ${cls}" data-action="jump">${ic('down')}<span>${t('jump')}</span></button>`
  };
}
function setup({ globals = {}, S = {}, W = {} } = {}) {
  const NS = loadModules(ALL_MODULES, { ...GLOBALS, ...globals });
  const p = fakeCore({ tab: 'learn', lang: 'hu', today: 2, goal: 4, xp: 120, ...S });
  const world = { bridge: { built: 6 }, avatar: {}, style: 'flat', ...W };
  return { HUD: NS.require('ui/hud'), UI: NS.require('ui/hud').create({ core: () => p, W: world }), p };
}

test('the dock order matches the shared core navigation', () => {
  assert.deepEqual(plain(setup().HUD.TABS), ['learn', 'practice', 'talk', 'opps', 'profile']);
});

test('UI icons come from the Game UI library when it is loaded, with the inline drawings as the fallback', () => {
  const { HUD } = setup();
  for (const k of ['learn', 'practice', 'opps', 'bridge', 'xp', 'arrow']) {
    assert.match(HUD.uic(k), new RegExp(`^<svg class="uic uic-${k}" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><(path|ellipse|rect|circle|g)[ >][\\s\\S]*</svg>$`), k);
  }
  const lib = setup({ globals: { PODGUI: { icon: (k, cls) => `[${k}|${cls}]` } } }).HUD;
  assert.equal(lib.uic('learn'), '[map|uic uic-learn]');
  assert.equal(lib.uic('xp'), '[star|uic uic-xp]');
  assert.equal(lib.uic('sun'), '[sun|uic uic-sun]', 'keys without a mapping go to the library unchanged');
});

test('the meters show planks built of twelve and the XP total, with today\'s goal as the honey fill', () => {
  const { UI, p } = setup();
  const html = UI.chipsHtml(p);
  assert.match(html, /<span class="chip chip-streak chip-bridge g-meter g-planks" title="planks\(6,12\)">/);
  assert.match(html, /<i class="g-meter-fill" style="width:50%"><\/i><span class="g-meter-txt"><b>6<\/b><i class="chip-of">\/12<\/i>/);
  assert.match(html, /<span class="chip chip-xp g-meter g-honey" title="xpTotal\(120\) · goal: goalVal\(2,4\)">/);
  assert.match(html, /<b>120<\/b><\/span>/, 'XP has no "of" part');
  assert.equal((html.match(/<span class="sr-only">/g) || []).length, 2, 'each meter has a screen-reader text');
});

test('meter fills stay between 0 and 100 %', () => {
  const full = setup({ S: { today: 9, goal: 4 }, W: { bridge: { built: 12 } } });
  assert.equal((full.UI.chipsHtml(full.p).match(/style="width:100%"/g) || []).length, 2);
  const none = setup({ S: { today: 0, goal: 0 } });
  assert.match(none.UI.chipsHtml(none.p), /chip-xp[\s\S]*style="width:0%"/);
});

test('the HU/RO toggle gets a knob on the selected language; the core buttons stay as they are', () => {
  const hu = setup(), ro = setup({ S: { lang: 'ro' } });
  const a = hu.UI.langHtml(hu.p);
  assert.ok(a.startsWith('<div class="seg w-lang" role="group" aria-label="langLabel"><span class="lang-knob" aria-hidden="true" style="--i:0"></span><button'));
  assert.match(ro.UI.langHtml(ro.p), /<span class="lang-knob" aria-hidden="true" style="--i:1"><\/span>/);
  assert.equal(a.replace(/<span class="lang-knob"[^>]*><\/span>/, ''), hu.p.langToggle('w-lang'));
});

test('the jump button keeps its action and label and gets the illustrated arrow', () => {
  const { UI, p } = setup();
  const html = UI.jumpHtml(p);
  assert.match(html, /^<button type="button" class="jump " data-action="jump"><span class="jump-arrow" aria-hidden="true"><svg class="uic uic-arrow"/);
  assert.match(html, /<\/svg><\/span><span>jump<\/span><\/button>$/);
  assert.doesNotMatch(html, /class="ic"/);
});

test('the dock swaps in the illustrated icons, Podi for the talk tab and the learner for profile', () => {
  const { UI, p } = setup();
  const html = UI.navHtml(p);
  assert.ok(html.startsWith('<span class="nav-sockets" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><span class="nav-slime" aria-hidden="true" style="--i:0"></span>'));
  assert.doesNotMatch(html, /class="ic"/, 'every core icon is replaced');
  assert.match(html, /data-v="learn" aria-current="page"><svg class="uic uic-learn"/);
  assert.match(html, /data-action="talk" aria-haspopup="dialog" aria-label="talkLabel"><span class="nav-podi ds-3" aria-hidden="true"><svg data-dragon="3" data-size="34">/);
  assert.match(html, /data-v="profile"><span class="nav-face" aria-hidden="true"><svg data-face="30">/);
});

test('with the roleplay loaded, the Podi tab opens the roleplay hub with its own label', () => {
  const { UI, p } = setup({ globals: { PODRP: { txl: (lang, k) => `${k}@${lang}` } } });
  const html = UI.navHtml(p);
  assert.match(html, /class="nav-item nav-talk " data-action="rphub" aria-haspopup="dialog" aria-label="hubTitle@hu">/);
  assert.doesNotMatch(html, /data-action="talk"/);
});
