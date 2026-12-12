/*
 * POD Design Lab · Opus prototype · roleplay engine (Phase 5 "Beszélgetés Podival" / "Conversații cu Podi") · roleplay progress in the browser.
 * Its own versioned key (also listed in config/storage.js). Map progress, XP and the bridge are never read or written
 * here. A missing, corrupt or foreign value falls back to the defaults; private mode (no storage) is silently ignored.
 *
 *   STORE_KEY     the localStorage key
 *   load()        { v: 1, done: { <scenario id>: { n, at } }, brand: null | "concept" | "neutral", tr: boolean }
 *   save(state)   write it back
 * rp-engine.js publishes them as PODRP.store = { key, load, save, reset } (the Design Lab reset uses it).
 * Moved verbatim from roleplay/rp-engine.js in Phase 7 (Batch E). New are only this wrapper and its comments.
 *
 * Module: PODBOOK.define('roleplay/store', { STORE_KEY, load, save })
 */
(function () {
  'use strict';

  const STORE_KEY = 'pod.design-lab.book-dragon.roleplay.v1';

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      const out = { v: 1, done: {}, brand: null, tr: false };
      if (!raw || raw.v !== 1 || typeof raw !== 'object') return out;
      if (raw.done && typeof raw.done === 'object') Object.entries(raw.done).forEach(([k, v]) => {
        if (/^[a-z0-9-]{1,40}$/.test(k) && v && Number.isInteger(v.n) && v.n > 0 && v.n < 1e5) out.done[k] = { n: v.n, at: /^\d{4}-\d{2}-\d{2}$/.test(v.at) ? v.at : '' };
      });
      if (raw.brand === 'concept' || raw.brand === 'neutral') out.brand = raw.brand;
      out.tr = raw.tr === true;
      return out;
    } catch (e) { return { v: 1, done: {}, brand: null, tr: false }; }
  }
  function save(d) { try { localStorage.setItem(STORE_KEY, JSON.stringify(d)); } catch (e) { /* private mode */ } }

  PODBOOK.define('roleplay/store', { STORE_KEY, load, save });
})();
