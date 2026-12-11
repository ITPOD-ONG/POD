/**
 * Lesson nameplates (features/nameplates.js): the authored first guess, how the shared map markup is dressed, and the
 * plaque and badge art. The placement solver measures the live layout, so the equivalence suite covers it instead.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadModules, plain, ALL_MODULES } from './load.mjs';

const NS = loadModules(ALL_MODULES);
const { N } = NS.require('config/world-map');
const { STAR_D } = NS.require('art/draw-kit');
const { PLATE_AT, dressMap, PL, badgeD, plateSVG, create } = NS.require('features/nameplates');

/** A checkpoint button as the shared core draws it (shared/core.js, map nodes). */
const node = (id, num, cls = 'cp-locked') => `<button type="button" class="cp ${cls}" id="node-${id}" data-action="open" data-id="${id}">` +
  `<span class="cp-label"><span class="cp-num">${num}</span><span class="cp-name">Name</span></span></button>`;
const HEX = /^#[0-9A-F]{6}$/;

test('every checkpoint has an authored first guess, in lesson order, on a known side', () => {
  assert.deepEqual(plain(Object.keys(PLATE_AT)), ['l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'p1', 'l7', 'l8']);
  assert.equal(Object.keys(PLATE_AT).length, N.length, 'one first guess per map checkpoint');
  Object.entries(PLATE_AT).forEach(([id, [side, dx, dy]]) => {
    assert.ok(['r', 'l', 't', 'b'].includes(side), `${id}: unknown side ${side}`);
    assert.ok(Number.isFinite(dx) && Number.isFinite(dy), `${id}: offsets must be numbers`);
  });
});

test('dressMap adds the first guess to each checkpoint button and drops the leading zero of its number', () => {
  assert.equal(dressMap(node('l6', '06', 'cp-current')),
    '<button type="button" class="cp cp-current" id="node-l6" data-pl="l" style="--pdx:0px;--pdy:8px" data-action="open" data-id="l6">' +
    '<span class="cp-label"><span class="cp-num">6</span><span class="cp-name">Name</span></span></button>');
  assert.match(dressMap(node('p1', 'Teszt', 'cp-locked cp-podium')), /id="node-p1" data-pl="b" style="--pdx:32px;--pdy:-4px" data-action="open"/);
});

test('dressMap keeps ids, actions and text; unknown checkpoints start on the right; other markup is untouched', () => {
  const out = dressMap(node('x9', '10'));
  assert.match(out, /class="cp cp-locked" id="node-x9" data-pl="r" style="--pdx:0px;--pdy:0px" data-action="open" data-id="x9">/);
  assert.match(out, /<span class="cp-num">10<\/span>/, 'two-digit numbers keep both digits');
  const other = '<button type="button" class="w-spot" id="spot-bakery" data-action="spot"><span>07</span></button>';
  assert.equal(dressMap(other), other);
});

test('plaque colours: three states, each with a badge kind and four badge tones', () => {
  assert.deepEqual(plain(Object.keys(PL)), ['done', 'current', 'locked']);
  assert.deepEqual([PL.done.badge, PL.current.badge, PL.locked.badge], ['rosette', 'star', 'disc']);
  for (const st of Object.keys(PL)) {
    for (const k of ['body', 'shade', 'edge', 'hi']) assert.match(PL[st][k], HEX, `${st}.${k}`);
    assert.equal(PL[st].b.length, 4, `${st}: badge tones`);
    PL[st].b.forEach(c => assert.match(c, HEX, `${st} badge tone`));
  }
  assert.equal(PL.current.b[0], '#FFC83D', 'the current badge is the POD honey');
});

test('badge shapes: a disc of radius R, a 10-point star and a 48-point rosette, all centred on 0,0', () => {
  assert.equal(badgeD('disc', 10), 'M0 -10a10 10 0 1 1 0 20a10 10 0 1 1 0 -20Z');
  const points = d => d.slice(1, -1).split('L').map(p => p.split(' ').map(Number));
  const star = points(badgeD('star', 10)), rosette = points(badgeD('rosette', 10));
  assert.equal(star.length, 10);
  assert.equal(rosette.length, 48);
  star.forEach((p, i) => assert.ok(Math.abs(Math.hypot(...p) - (i % 2 ? 5.6 : 10.8)) < 0.15, `star point ${i}`));
  rosette.forEach((p, i) => assert.ok(Math.hypot(...p) > 9 && Math.hypot(...p) < 11, `rosette point ${i}`));
});

test('a plaque is decorative, padded for its shadow, and its clip id is unique per lesson and state', () => {
  const svg = plateSVG('l4c', 120, 40, 'current', 'r', false);
  assert.match(svg, /^<svg class="cp-plate" viewBox="-16 -16 152 72" style="left:-16px;top:-16px;width:152px;height:72px" aria-hidden="true" focusable="false">/);
  assert.match(svg, /<clipPath id="pll4cc">/);
  assert.match(plateSVG('l5d', 120, 40, 'done', 'r', false), /<clipPath id="pll5dc">/);
});

test('the badge sits at the end nearest the checkpoint (plates() centres the number on the same point)', () => {
  // A plaque on the right of its checkpoint has the badge on its left end, and the other way round.
  // The current lesson's badge is larger (radius 14 instead of 12.5).
  assert.match(plateSVG('l4c', 120, 40, 'current', 'r', false), /<g transform="translate\(20 21\)">/);
  assert.match(plateSVG('l4c', 120, 40, 'current', 'l', false), /<g transform="translate\(100 21\)">/);
  assert.match(plateSVG('l4d', 120, 40, 'done', 'r', false), /<g transform="translate\(18\.5 21\)">/);
  assert.match(plateSVG('l4l', 120, 40, 'locked', 'l', false), /<g transform="translate\(101\.5 21\)">/);
});

test('state is drawn three ways: honey star and sparkle (current), green rosette (done), stone disc (locked)', () => {
  const cur = plateSVG('l4c', 120, 40, 'current', 'r', false);
  const done = plateSVG('l4d', 120, 40, 'done', 'r', false);
  const locked = plateSVG('l4l', 120, 40, 'locked', 'r', false);
  assert.match(cur, /<path d="M112 1q\.5 2\.4[^"]*" fill="#FFC83D"\/><\/svg>$/, 'current: honey sparkle at the far end');
  assert.match(done, /<circle r="9\.3" fill="#62B245"\/>/, 'done: green rosette face');
  assert.match(locked, /<circle r="10\.5" fill="#D6D0C4"\/>/, 'locked: stone disc face');
  for (const svg of [done, locked]) assert.doesNotMatch(svg, /q\.5 2\.4 2\.8 2\.8/, 'only the current plaque sparkles');
});

test('the level test carries a star in its badge: on a honey star when current, on a rosette once passed', () => {
  const cur = plateSVG('p1c', 120, 40, 'current', 'b', true), done = plateSVG('p1d', 120, 40, 'done', 'b', true);
  assert.ok(cur.includes(`<path d="${STAR_D}" transform="scale(.7)" fill="#FFFBEA"`), 'current level test: light star');
  assert.ok(done.includes(`<path d="${STAR_D}" transform="scale(.7)" fill="#FFF3C4"`), 'passed level test: cream star');
  assert.match(done, /<circle r="9\.3" fill="#62B245"\/>/, 'passed level test: rosette badge');
});

test('plaque art is deterministic', () => {
  assert.equal(plateSVG('l2d', 96, 38, 'done', 'l', false), plateSVG('l2d', 96, 38, 'done', 'l', false));
});

test('create() hands back the browser pass without touching the page or the core', () => {
  // The VM has no document, and this core throws when read: any DOM access or core read during create() would fail.
  const NP = create({ core: () => { throw new Error('the core is only read while placing'); } });
  assert.equal(typeof NP.plates, 'function');
  assert.equal(typeof NP.start, 'function');
});
