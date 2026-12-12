/**
 * The picture-book drawing kit (art/scene-kit.js). The full map drawing is compared pixel by pixel by the equivalence
 * suite; these tests pin the rules a content editor can break: when the ground counts as snowy, which ground colours
 * a region gets per season, and that drawings are deterministic (no randomness between renders).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadModules, ALL_MODULES } from './load.mjs';

const NS = loadModules(ALL_MODULES);
const { RP } = NS.require('config/art-palette');
const wx = (condition, season = 'summer', tempC = 18) => ({ condition, season, tempC });
const kitFor = (over = {}) => NS.require('art/scene-kit').create({ W: { wx: wx('sunny'), ...over } });

test('create() returns the whole kit', () => {
  assert.deepEqual(Object.keys(kitFor()).sort(),
    ['SEASON_G', 'SKINS', 'TOPS', 'bld', 'duck', 'folk', 'groundC', 'hen', 'roofFor', 'shadowAt', 'sheep', 'snowCap', 'snowOn', 'snowy', 'stork'].sort());
});

test('snow cover: falling snow, or a cold winter that is not raining', () => {
  const cases = [[null, false], [wx('snow', 'spring', 2), true], [wx('sunny', 'winter', 0), true], [wx('cloudy', 'winter', 4), true],
    [wx('rain', 'winter', 0), false], [wx('storm', 'winter', -2), false], [wx('sunny', 'winter', 6), false], [wx('sunny', 'summer', 20), false]];
  for (const [w, want] of cases) assert.equal(kitFor({ wx: w }).snowy(), want, JSON.stringify(w));
});

test('ground colours: region palette in summer, seasonal palette otherwise, snow palette under snow', () => {
  assert.equal(kitFor().groundC('village', 0), RP.village.g);
  assert.equal(kitFor().groundC('village', 1), RP.village.gs);
  const snow = kitFor({ wx: wx('snow', 'winter', -3) });
  assert.equal(snow.groundC('village', 0), snow.SEASON_G.snow.village[0]);
  const autumn = kitFor({ wx: wx('sunny', 'autumn', 12) });
  assert.equal(autumn.groundC('fields', 1), autumn.SEASON_G.autumn.fields[1]);
});

test('buildings and villagers are deterministic, and snow changes the roofs', () => {
  const summer = kitFor(), winter = kitFor({ wx: wx('snow', 'winter', -3) });
  const house = k => k.bld(100, 200, { w: 30, h: 15, d: 14, r: 10 });
  assert.equal(house(summer), house(summer));
  assert.notEqual(house(summer), house(winter));
  assert.equal(summer.folk(50, 60, {}), summer.folk(50, 60, {}));
});

test('the kit reads the weather when it draws, not when it is created', () => {
  const W = { wx: wx('sunny') }, kit = NS.require('art/scene-kit').create({ W });
  assert.equal(kit.snowy(), false);
  W.wx = wx('snow', 'winter', -3);
  assert.equal(kit.snowy(), true);
});
