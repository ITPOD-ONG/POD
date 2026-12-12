/*
 * POD Design Lab · Opus prototype · browser storage keys (localStorage) and what each one holds.
 * Added in Phase 7 (Batch B) as the one place that lists every key; values are unchanged. Learning progress is NOT
 * stored: every reload starts from the URL seed (see docs/PHASE7_AUDIT.md, section 4).
 *
 * Keys owned by book.js are read from here. The audio and roleplay engines keep their own constants so they stay
 * self-contained; tests/unit/config.unit.mjs fails if those drift from the values listed here.
 * Never rename a key without a migration: renaming silently resets the setting for every learner.
 *
 * Module: PODBOOK.define('config/storage', { DETAIL_KEY, MOTION_KEY, AUDIO_SETTINGS_KEY, AUDIO_OPTIN_KEY, ROLEPLAY_KEY })
 */
(function () {
  'use strict';

  /** Quality setting (Design Lab): rich (default) or lite: fewer decorative extras and loops for weaker devices. */
  const DETAIL_KEY = 'pod.design-lab.book-dragon.detail';
  const MOTION_KEY = 'pod.book-dragon.motion';   // 'auto' | 'on' (Rich) | 'calm' — core.js reads 'on'; this file restores 'calm'
  /** Audio settings, owned by audio.js (PODAUDIO.SETTINGS_KEY): JSON { version: 1, muted: boolean, volumes: {…} }. */
  const AUDIO_SETTINGS_KEY = 'pod.audio-settings.v1';
  /** Prototype only, owned by audio.js: '1' once the learner turned sound on, so it can resume after a reload. */
  const AUDIO_OPTIN_KEY = 'pod.design-lab.audio-optin.v1';
  /** Roleplay completion, owned by roleplay/rp-store.js (published as PODRP.store.key):
   *  JSON { v: 1, done: { <scenarioId>: { n: times completed, at: date "YYYY-MM-DD" } }, brand, tr }. */
  const ROLEPLAY_KEY = 'pod.design-lab.book-dragon.roleplay.v1';

  PODBOOK.define('config/storage', { DETAIL_KEY, MOTION_KEY, AUDIO_SETTINGS_KEY, AUDIO_OPTIN_KEY, ROLEPLAY_KEY });
})();
