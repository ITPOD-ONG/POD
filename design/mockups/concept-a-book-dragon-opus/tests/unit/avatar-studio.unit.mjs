/**
 * The avatar studio overlay (features/avatar-studio.js): a modal dialog with four tabs, each with its own option
 * groups; items that come from treasures stay locked until found; Podi wears the outfit the learner chose, or the one
 * the situation suggests.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadModules, ALL_MODULES } from './load.mjs';

const AVATAR = {
  OPTIONS: { skin: ['#1', '#2'], hair: ['short', 'long'], hairC: ['#a', '#b'], top: ['tee', 'hoodie'], topC: ['#c'], bottom: ['jeans'], bottomC: ['#d'],
    hat: ['none', 'cap', 'crown'], eyes: ['none', 'glasses'], extra: ['none', 'scarf'] },
  UNLOCKABLE: { crown: true },
  render: (a, o) => `<i class="av" data-bust="${!!o.bust}" data-size="${o.size}"></i>`
};
const NS = loadModules(ALL_MODULES, { AVATAR });
const count = (s, re) => (s.match(re) || []).length;

function studio(over = {}, outfit = 'none') {
  const W = { avatar: { skin: 0, hair: 'short', top: 'tee', hat: 'none' }, name: 'Bence', style: 'book', owned: new Set(), studioTab: 'look', age: 'teen', job: 'none', ...over };
  const P = { S: { outfit }, t: (k, ...a) => (a.length ? `${k}(${a.join(',')})` : k), esc: s => String(s), icon: k => `<i class="ic-${k}"></i>`,
    podi: o => `<i class="podi" data-acc="${o.acc.join(',')}"></i>` };
  return { W, ...NS.require('features/avatar-studio').create({ core: () => P, W, outfitReason: () => ['explorer'], timeNow: () => 'day' }) };
}

test('the studio is a modal dialog with four tabs; the open tab is pressed', () => {
  const html = studio().studioHTML();
  assert.match(html, /^<section class="pod-lesson w-studio" role="dialog" aria-modal="true" aria-labelledby="studio-title">/);
  assert.equal(count(html, /data-action="stab"/g), 4);
  assert.match(html, /data-action="stab" data-v="look" aria-pressed="true"/);
  assert.match(html, /<input id="w-name" maxlength="16"[^>]* value="Bence">/);
});

test('each tab shows its own option groups', () => {
  const legends = tab => [...studio({ studioTab: tab }).studioHTML().matchAll(/<legend>([^<]+)<\/legend>/g)].map(m => m[1]);
  assert.deepEqual(legends('look'), ['o_skin', 'o_hair', 'o_hairC']);
  assert.deepEqual(legends('clothes'), ['o_top', 'o_topC', 'o_bottom', 'o_bottomC']);
  assert.deepEqual(legends('extras'), ['o_hat', 'o_eyes', 'o_extra']);
  assert.deepEqual(legends('about'), ['ageLbl', 'jobLbl']);
  assert.match(studio({ studioTab: 'about' }).studioHTML(), /<section class="w-rules"><h3>rulesTitle<\/h3>/);
});

test('items that come from treasures stay locked until found', () => {
  const crown = html => html.match(/<button type="button" class="w-opt[^"]*" data-action="av" data-k="hat" data-v="crown"[^>]*>/)[0];
  const locked = studio({ studioTab: 'extras' });
  assert.match(crown(locked.studioHTML()), /class="w-opt is-locked".*aria-disabled="true"/);
  locked.W.owned.add('crown');
  assert.doesNotMatch(crown(locked.studioHTML()), /is-locked|aria-disabled/);
});

test('Podi wears the outfit the learner chose, or the one the situation suggests', () => {
  assert.match(studio().studioHTML(), /<span class="w-studio-podi"><i class="podi" data-acc="explorer">/);
  assert.match(studio({}, 'student').studioHTML(), /<span class="w-studio-podi"><i class="podi" data-acc="student">/);
});

test('tryOn previews one change as a bust', () => {
  assert.equal(studio().tryOn({ hat: 'cap' }), '<i class="av" data-bust="true" data-size="52"></i>');
});
