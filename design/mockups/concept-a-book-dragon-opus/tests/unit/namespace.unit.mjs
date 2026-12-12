import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadModules, source, plain, ALL_MODULES } from './load.mjs';

test('define returns the value and require gives back the same object', () => {
  const NS = loadModules(['app/namespace.js']);
  const value = { a: 1 };
  assert.equal(NS.define('x/one', value), value);
  assert.equal(NS.require('x/one'), value);
  assert.deepEqual(plain(NS.list()), ['x/one']);
});

test('defining a name twice fails and names the module', () => {
  const NS = loadModules(['app/namespace.js']);
  NS.define('x/dup', 1);
  assert.throws(() => NS.define('x/dup', 2), /"x\/dup" is defined twice/);
});

test('requiring a module that is not loaded fails and names the module', () => {
  const NS = loadModules(['app/namespace.js']);
  assert.throws(() => NS.require('config/missing'), /"config\/missing" is not loaded/);
});

test('the namespace object cannot be replaced or extended', () => {
  const NS = loadModules(['app/namespace.js']);
  assert.ok(Object.isFrozen(NS));
});

test('every module loads in index.html order and registers exactly the expected names', () => {
  const NS = loadModules(ALL_MODULES);
  assert.deepEqual(plain(NS.list()), ['i18n/strings', 'config/world-map', 'config/treasures', 'config/art-palette', 'config/evolution', 'config/storage',
    'ui/icons', 'art/draw-kit', 'art/scene-kit', 'art/landmarks', 'art/inhabitants', 'art/atmosphere',
    'features/treasure', 'features/checkpoints', 'features/nameplates', 'features/avatar-studio',
    'features/companion-growth', 'features/bridge-cinematic', 'features/marker', 'features/audio-settings',
    'ui/hud', 'ui/progress-cards', 'ui/world-select',
    'roleplay/kernel', 'roleplay/rig', 'roleplay/scene', 'roleplay/director', 'roleplay/store', 'roleplay/ui-text', 'roleplay/ui']);
});

test('index.html loads every PODBOOK module, namespace first and before book.js', () => {
  const html = source('index.html');
  const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
  assert.equal(scripts[0], 'app/namespace.js');
  const book = scripts.indexOf('book.js');
  for (const file of ALL_MODULES) {
    const at = scripts.indexOf(file);
    assert.ok(at >= 0, `${file} is missing from index.html`);
    assert.ok(at < book, `${file} must load before book.js`);
  }
  assert.ok(scripts.indexOf('config/world-map.js') < scripts.indexOf('config/treasures.js'), 'treasures needs world-map');
  // ALL_MODULES is the order the previous test loads without a require error, so index.html must keep that order.
  assert.deepEqual(scripts.filter(s => ALL_MODULES.includes(s)), ALL_MODULES, 'index.html loads the modules in ALL_MODULES order');
});
