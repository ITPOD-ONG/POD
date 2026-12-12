/**
 * Export allowlist for the Opus prototype: the only files a standalone export may contain.
 *
 * Paths are relative to the prototype folder (`prototype/`). The export keeps that layout, so the exported runtime
 * files are byte-identical to their sources and need no path rewriting. Add a file here in the same change that
 * adds it to index.html; the export tool fails if index.html (or a stylesheet) references a file that is
 * not listed, or if a listed file does not exist.
 *
 * Never list: documentation (README.md, docs/, shared/WEATHER.md), contracts/, tests/, tools/, review screenshots,
 * the plush build page (shared/plush/build.html, bake.js, build.sh, README.md), archived Design Lab variants or anything
 * from /reference.
 */
export default {
  /** The page the export opens: the prototype's own index.html, at the root of the export. */
  entry: 'index.html',

  files: [
    // ---- application shell (load order is defined by index.html)
    'index.html',

    // ---- styles
    'styles/book.css',
    'styles/plus.css',
    'styles/dragon.css',
    'styles/opus.css',
    'styles/game-ui.css',
    'roleplay/rp.css',

    // ---- prototype modules (window.PODBOOK, Phase 7)
    'app/namespace.js',
    'i18n/strings.js',
    'config/world-map.js',
    'config/treasures.js',
    'config/art-palette.js',
    'config/evolution.js',
    'config/storage.js',
    'ui/icons.js',
    'art/draw-kit.js',
    'art/scene-kit.js',
    'art/landmarks.js',
    'art/inhabitants.js',
    'art/atmosphere.js',
    'features/treasure.js',
    'features/checkpoints.js',
    'features/nameplates.js',
    'features/avatar-studio.js',
    'features/companion-growth.js',
    'features/bridge-cinematic.js',
    'features/marker.js',
    'features/audio-settings.js',
    'ui/hud.js',
    'ui/progress-cards.js',
    'ui/world-select.js',

    // ---- scripts
    'engines/dragon.js',
    'engines/life.js',
    'engines/life-plus.js',
    'engines/audio.js',
    'engines/plus-art.js',
    'engines/game-ui.js',
    'roleplay/rp-kernel.js',
    'roleplay/rp-rig.js',
    'roleplay/rp-scene.js',
    'roleplay/rp-director.js',
    'roleplay/rp-store.js',
    'roleplay/rp-ui-text.js',
    'roleplay/rp-ui.js',
    'roleplay/rp-engine.js',
    'roleplay/rp-art.js',
    'roleplay/scenario-mama-manu.js',
    'book.js',

    // ---- bundled typeface (SIL Open Font License: the licence travels with the font)
    'assets/fonts/Baloo2-Variable.ttf',
    'assets/fonts/OFL-Baloo2.txt',

    // ---- shared runtime (the former Design Lab core, moved unchanged; treat it as frozen)
    'shared/core.css',
    'shared/talk.css',
    'shared/podi.js',
    'shared/avatar.js',
    'shared/weather.js',
    'shared/talk.js',
    'shared/core.js',

    // ---- owner-supplied brand files
    'assets/brand/pod_logo.png',
    'assets/brand/pod_logo_icon.svg'
  ],

  /**
   * Folders whose files are resolved at runtime from script URLs (podi.js and avatar.js build
   * `<image href=".../plush/<name>.webp">`), so they cannot be found by scanning index.html.
   * Only the listed extensions are copied.
   */
  assetDirs: [
    { dir: 'shared/plush', ext: ['.webp'] }
  ]
};
