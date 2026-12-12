/**
 * Loads the prototype's classic scripts into an isolated Node VM context (no browser, no DOM) so the pure modules
 * under app/, config/ and i18n/ can be unit-tested with `node --test`. Only use it for scripts that do not touch the
 * DOM when they load.
 */
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Absolute path of the prototype folder (prototype/). */
export const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'prototype');

/** Reads a prototype file as UTF-8 text (path relative to the prototype folder). */
export const source = rel => fs.readFileSync(path.join(APP, rel), 'utf8');

/**
 * Runs the given scripts in order in one fresh context and returns that context's PODBOOK namespace.
 * @param {string[]} files paths relative to the prototype folder, in index.html order
 * @param {object} [globals] extra globals for the context, such as stand-ins for PODGUI, DRAGON or AVATAR that a
 *   module reads when it draws (never when it loads)
 */
export function loadModules(files, globals = {}) {
  const ctx = { console, ...globals };
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const rel of files) vm.runInContext(source(rel), ctx, { filename: rel });
  return ctx.PODBOOK;
}

/**
 * Copies a value made inside the VM into this realm. Arrays and objects created by the scripts have the VM's own
 * prototypes, so assert.deepStrictEqual would reject them against literals; compare plain(value) instead.
 * Identity checks (===) must use the original value.
 */
export const plain = value => JSON.parse(JSON.stringify(value));

/** Every PODBOOK module in index.html order (namespace first). */
export const ALL_MODULES = [
  'app/namespace.js', 'i18n/strings.js', 'config/world-map.js', 'config/treasures.js',
  'config/art-palette.js', 'config/evolution.js', 'config/storage.js', 'ui/icons.js',
  'art/draw-kit.js', 'art/scene-kit.js', 'art/landmarks.js', 'art/inhabitants.js', 'art/atmosphere.js',
  'features/treasure.js', 'features/checkpoints.js', 'features/nameplates.js', 'features/avatar-studio.js',
  'features/companion-growth.js', 'features/bridge-cinematic.js', 'features/marker.js', 'features/audio-settings.js',
  'ui/hud.js', 'ui/progress-cards.js', 'ui/world-select.js',
  'roleplay/rp-kernel.js', 'roleplay/rp-rig.js', 'roleplay/rp-scene.js', 'roleplay/rp-director.js', 'roleplay/rp-store.js',
  'roleplay/rp-ui-text.js', 'roleplay/rp-ui.js'
];

/** The roleplay layers in index.html order (namespace first), without the engine, art and scenario files. */
export const RP_LAYERS = ['app/namespace.js', ...ALL_MODULES.filter(f => f.startsWith('roleplay/'))];

/** Every roleplay script index.html loads (layers, engine, art, every scenario), in that order, namespace first. The
 *  engine registers two listeners when it loads (Escape, page visibility); RP_GLOBALS() accepts them. */
export const RP_ALL = ['app/namespace.js', ...[...source('index.html').matchAll(/<script src="(roleplay\/[^"]+)"><\/script>/g)].map(m => m[1])];
export const RP_GLOBALS = () => ({ addEventListener: () => {}, document: { addEventListener: () => {} } });
