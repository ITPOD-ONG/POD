/**
 * Export allowlist for the Opus prototype: the only files a standalone export may contain.
 *
 * Paths are relative to the `design/` folder and keep the Design Lab layout, so the exported runtime files
 * are byte-identical to their sources and need no path rewriting. Add a file here in the same change that
 * adds it to index.html; the export tool fails if index.html (or a stylesheet) references a file that is
 * not listed, or if a listed file does not exist.
 *
 * Never list: documentation (ART_BIBLE.md, docs/), tests/, tools/, review screenshots, the plush build
 * page (shared/plush/build.html, bake.js, build.sh), other Design Lab variants or anything from /reference.
 */
export default {
  /** The page the export opens. The root index.html of the export redirects here. */
  entry: 'mockups/concept-a-book-dragon-opus/index.html',

  files: [
    // ---- application shell (load order is defined by index.html)
    'mockups/concept-a-book-dragon-opus/index.html',

    // ---- styles
    'mockups/concept-a-book-dragon-opus/book.css',
    'mockups/concept-a-book-dragon-opus/plus.css',
    'mockups/concept-a-book-dragon-opus/dragon.css',
    'mockups/concept-a-book-dragon-opus/opus.css',
    'mockups/concept-a-book-dragon-opus/game-ui.css',
    'mockups/concept-a-book-dragon-opus/roleplay/rp.css',

    // ---- prototype modules (window.PODBOOK, Phase 7)
    'mockups/concept-a-book-dragon-opus/app/namespace.js',
    'mockups/concept-a-book-dragon-opus/i18n/strings.js',
    'mockups/concept-a-book-dragon-opus/config/world-map.js',
    'mockups/concept-a-book-dragon-opus/config/treasures.js',
    'mockups/concept-a-book-dragon-opus/config/art-palette.js',
    'mockups/concept-a-book-dragon-opus/config/evolution.js',
    'mockups/concept-a-book-dragon-opus/config/storage.js',
    'mockups/concept-a-book-dragon-opus/ui/icons.js',
    'mockups/concept-a-book-dragon-opus/art/draw-kit.js',
    'mockups/concept-a-book-dragon-opus/art/scene-kit.js',
    'mockups/concept-a-book-dragon-opus/art/landmarks.js',
    'mockups/concept-a-book-dragon-opus/art/inhabitants.js',
    'mockups/concept-a-book-dragon-opus/art/atmosphere.js',
    'mockups/concept-a-book-dragon-opus/features/treasure.js',
    'mockups/concept-a-book-dragon-opus/features/checkpoints.js',
    'mockups/concept-a-book-dragon-opus/features/nameplates.js',
    'mockups/concept-a-book-dragon-opus/features/avatar-studio.js',
    'mockups/concept-a-book-dragon-opus/features/companion-growth.js',
    'mockups/concept-a-book-dragon-opus/features/bridge-cinematic.js',
    'mockups/concept-a-book-dragon-opus/features/marker.js',
    'mockups/concept-a-book-dragon-opus/features/audio-settings.js',
    'mockups/concept-a-book-dragon-opus/ui/hud.js',
    'mockups/concept-a-book-dragon-opus/ui/progress-cards.js',
    'mockups/concept-a-book-dragon-opus/ui/world-select.js',

    // ---- scripts
    'mockups/concept-a-book-dragon-opus/dragon.js',
    'mockups/concept-a-book-dragon-opus/life.js',
    'mockups/concept-a-book-dragon-opus/life-plus.js',
    'mockups/concept-a-book-dragon-opus/audio.js',
    'mockups/concept-a-book-dragon-opus/plus-art.js',
    'mockups/concept-a-book-dragon-opus/game-ui.js',
    'mockups/concept-a-book-dragon-opus/roleplay/rp-kernel.js',
    'mockups/concept-a-book-dragon-opus/roleplay/rp-rig.js',
    'mockups/concept-a-book-dragon-opus/roleplay/rp-scene.js',
    'mockups/concept-a-book-dragon-opus/roleplay/rp-director.js',
    'mockups/concept-a-book-dragon-opus/roleplay/rp-store.js',
    'mockups/concept-a-book-dragon-opus/roleplay/rp-ui-text.js',
    'mockups/concept-a-book-dragon-opus/roleplay/rp-ui.js',
    'mockups/concept-a-book-dragon-opus/roleplay/rp-engine.js',
    'mockups/concept-a-book-dragon-opus/roleplay/rp-art.js',
    'mockups/concept-a-book-dragon-opus/roleplay/scenario-mama-manu.js',
    'mockups/concept-a-book-dragon-opus/book.js',

    // ---- bundled typeface (SIL Open Font License: the licence travels with the font)
    'mockups/concept-a-book-dragon-opus/fonts/Baloo2-Variable.ttf',
    'mockups/concept-a-book-dragon-opus/fonts/OFL-Baloo2.txt',

    // ---- shared Design Lab runtime (also used by earlier variants; never edited by Opus work)
    'mockups/shared/core.css',
    'mockups/shared/talk.css',
    'mockups/shared/podi.js',
    'mockups/shared/avatar.js',
    'mockups/shared/weather.js',
    'mockups/shared/talk.js',
    'mockups/shared/core.js',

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
    { dir: 'mockups/shared/plush', ext: ['.webp'] }
  ]
};
