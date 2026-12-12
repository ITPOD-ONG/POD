/*
 * POD Design Lab · Opus prototype · module namespace (Phase 7).
 *
 * window.PODBOOK is the single global for the modules split out of book.js. Each module is a classic script, because
 * the prototype has to keep working from file:// with no build step, and native ES modules do not load from file://.
 * Each module registers exactly one value:
 *
 *   PODBOOK.define('config/world-map', { ... });        // in config/world-map.js
 *   const MAP = PODBOOK.require('config/world-map');    // in the script that needs it
 *
 * require() throws with the module's name when the file is missing or loads too late. A wrong <script> order in
 * index.html therefore fails at startup with a clear message instead of rendering a half-broken page.
 * Load this file before every other PODBOOK module.
 */
(function () {
  'use strict';
  if (window.PODBOOK) return;
  const modules = Object.create(null);

  window.PODBOOK = Object.freeze({
    /** Registers a module value under a unique name and returns it. */
    define(name, value) {
      if (name in modules) throw new Error(`PODBOOK: "${name}" is defined twice. Check index.html for a duplicate <script>.`);
      modules[name] = value;
      return value;
    },
    /** Returns a registered module value. Throws if that module is not loaded yet. */
    require(name) {
      if (!(name in modules)) throw new Error(`PODBOOK: "${name}" is not loaded. Add its <script> to index.html before the script that needs it.`);
      return modules[name];
    },
    /** Registered module names in load order (for debugging and tests). */
    list: () => Object.keys(modules)
  });
})();
