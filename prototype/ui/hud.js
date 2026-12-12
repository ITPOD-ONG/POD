/*
 * POD Design Lab · Opus prototype · header and dock (HUD): the two resource meters (bridge planks, XP), the HU/RO
 * toggle, the "jump to my lesson" button, and the navigation dock and side rail with their illustrated icons.
 * Moved from book.js in Phase 7 (Batch C); markup is unchanged. Everything here wraps the shared core's own markup
 * (p.nav(), p.langToggle(), p.jumpBtn()), so ids, actions, labels and destinations stay the core's.
 *
 *   TABS                 dock order; the slime selection in book.js (uiMotion) uses it too
 *   uic(key)             a 32-grid UI icon: the Game UI library icon when PODGUI is loaded, else the inline fallback (UIC)
 *   create({ core, W }) → { chipsHtml, jumpHtml, navHtml, langHtml }     each takes the core handle p
 *     chipsHtml(p)       bridge-plank and XP meters (header and side rail)
 *     jumpHtml(p)        the "jump to my lesson" button with the illustrated arrow
 *     navHtml(p)         dock / side-rail items: icons, Podi's portrait for the talk tab, the learner's face for profile
 *     langHtml(p)        HU/RO toggle with the knob the slime animation carries
 *
 * Styles: .a-top, .a-chips, .g-meter, .a-bottom, .a-sidenav, .nav-*, .w-lang in book.css, opus.css and game-ui.css.
 *
 * Module: PODBOOK.define('ui/hud', { TABS, uic, create })
 */
(function () {
  'use strict';

  const { PLANKS } = PODBOOK.require('config/world-map');
  const { rd } = PODBOOK.require('art/draw-kit');

  /* ---------- cozy header + dock (Phase 4.4): light cream–mint glass, the POD picture-book icon family and a yellow
   * slime selection. Wraps the shared nav / chip / lang / jump markup — ids, actions, labels and destinations are unchanged. */
  const TABS = ['learn', 'practice', 'talk', 'opps', 'profile'];
  /** POD UI icons: tiny picture-book stickers on a 32 grid — flat lit + shade fills, one top-left light, small colour
   *  accents and a soft contour in each object's own deep tone (teal for paper and routes, bark for wood, honey for gold).
   *  Inline and id-free, so the same icon can appear in the dock and the desktop rail at once. */
  const UIC = {
    // Learning: a folded adventure map — a hill and a pond, a dashed teal route, three golden checkpoints
    learn: '<path d="M4 8 11.5 6l9 2.5L28 6v18.5L20.5 27l-9-2.5L4 26.5Z" fill="#FFF7E2" stroke="#0F5853" stroke-width="2.6" stroke-linejoin="round" paint-order="stroke"/>' +
      '<path d="M4 21.2c3.2-3.4 7.6-3.6 11-1.1 2 1.5 3.6 2 5.5 1.7V27l-9-2.5L4 26.5Z" fill="#9BD49B"/>' +
      '<path d="M21.8 18.4c1.4-1.7 4.3-1.9 5.6-.5.6 1.6-1.4 3.2-3.7 3.1-1.6 0-2.5-.9-1.9-2.6Z" fill="#9EDBDA"/>' +
      '<path d="M7 22.6c2.4-3.6 5.8-3 8.4-6.6 2.3-3.2 5.4-1.6 8.9-4.8" fill="none" stroke="#127370" stroke-width="1.7" stroke-linecap="round" stroke-dasharray="2.2 2.1"/>' +
      '<path d="M11.5 6l9 2.5V27l-9-2.5Z" fill="#7A5A1E" opacity=".13"/><path d="M5.8 9.6l4-1.1" stroke="#fff" stroke-width="1.3" stroke-linecap="round"/>' +
      '<g fill="#FFC83D" stroke="#8A5A12" stroke-width="1.1"><circle cx="7" cy="22.6" r="2"/><circle cx="15.4" cy="16" r="2"/><circle cx="24.3" cy="11.2" r="2.6"/></g>' +
      '<g fill="#FFF6D0"><circle cx="6.4" cy="22" r=".7"/><circle cx="14.8" cy="15.4" r=".7"/><circle cx="23.5" cy="10.4" r=".9"/></g>',
    // Practice: an open notebook — lines on the left page, a looping practice path closed by a sparkle, a peach ribbon
    practice: '<path d="M18.4 23.6v6.2l1.6-1.4 1.6 1.4v-6.2Z" fill="#F28C6E" stroke="#9C4A33" stroke-width="1.6" stroke-linejoin="round" paint-order="stroke"/>' +
      '<path d="M3.2 9.6c4.6-1.8 9.2-1.2 12.8 1 3.6-2.2 8.2-2.8 12.8-1l.8 15.8c-4.8-1.4-9.7-.9-13.6 1.5-3.9-2.4-8.8-2.9-13.6-1.5Z" fill="#1E8C84" stroke="#0E4F4B" stroke-width="2.6" stroke-linejoin="round" paint-order="stroke"/>' +
      '<path d="M3.2 9.6c4.6-1.8 9.2-1.2 12.8 1v14c-3.6-2-8.1-2.5-12.4-1.2Z" fill="#FFFBF1"/><path d="M16 10.6c3.6-2.2 8.2-2.8 12.8-1l-.4 13.8c-4.3-1.3-8.8-.8-12.4 1.2Z" fill="#F2E4C6"/>' +
      '<path d="M16 10.6v14" stroke="#C9B07A" stroke-width=".9"/>' +
      '<path d="M6.4 12.8c2.2-.7 4.5-.5 6.9.5M6.4 15.8c2.2-.7 4.5-.5 6.9.5M6.4 18.8c1.6-.5 3.3-.4 4.8.2" fill="none" stroke="#86C9BF" stroke-width="1.3" stroke-linecap="round"/>' +
      '<path d="M25 14.5a3.4 3.4 0 1 1-5.6 0" fill="none" stroke="#127370" stroke-width="1.8" stroke-linecap="round"/>' +
      '<path d="M22.2 9.9q.4 2 2.3 2.4-1.9.4-2.3 2.4-.4-2-2.3-2.4 1.9-.4 2.3-2.4Z" fill="#FFC83D" stroke="#9A6210" stroke-width=".7" stroke-linejoin="round"/>',
    // Opportunities: a wooden signpost on a grassy tuft — a honey board and a mint board pointing to different paths
    opps: '<ellipse cx="16" cy="27.4" rx="7.4" ry="2.4" fill="#9BD49B" stroke="#2F6B45" stroke-width="1.8" paint-order="stroke"/>' +
      '<rect x="14.3" y="5.8" width="3.6" height="22" rx="1.6" fill="#C98E55" stroke="#5E3A1E" stroke-width="2.2" paint-order="stroke"/><rect x="16.4" y="6.8" width="1.2" height="20" rx=".6" fill="#9E6A3B"/>' +
      '<path d="M8 8.8h15.2l4.3 3.5-4.3 3.5H8a1.6 1.6 0 0 1-1.6-1.6v-3.8A1.6 1.6 0 0 1 8 8.8Z" fill="#FFC83D" stroke="#8A5A12" stroke-width="2.4" stroke-linejoin="round" paint-order="stroke"/>' +
      '<path d="M6.4 13.2h20l-3.2 2.6H8a1.6 1.6 0 0 1-1.6-1.6Z" fill="#F0AA32"/><path d="M8.8 10.6h11" stroke="#FFF1BE" stroke-width="1.2" stroke-linecap="round"/>' +
      '<path d="M24 17.6H8.8l-4.3 3.5 4.3 3.5H24a1.6 1.6 0 0 0 1.6-1.6v-3.8a1.6 1.6 0 0 0-1.6-1.6Z" fill="#86DCC6" stroke="#0E5A55" stroke-width="2.4" stroke-linejoin="round" paint-order="stroke"/>' +
      '<path d="M5.6 22h20v1a1.6 1.6 0 0 1-1.6 1.6H8.8Z" fill="#52BBA5"/><path d="M11 19.4h11.4" stroke="#E6FFF8" stroke-width="1.2" stroke-linecap="round"/>' +
      '<circle cx="16.1" cy="5" r="2.1" fill="#FFC83D" stroke="#8A5A12" stroke-width="1.8" paint-order="stroke"/><circle cx="15.4" cy="4.4" r=".7" fill="#FFF6D0"/>' +
      '<circle cx="16.1" cy="12.3" r=".9" fill="#7A4A12"/><circle cx="16.1" cy="21.1" r=".9" fill="#0B4642"/>',
    // Bridge progress: a little arched plank bridge on soft teal posts over a ripple
    bridge: '<path d="M3 27c2.2-1.2 4.4-1.2 6.6 0s4.4 1.2 6.6 0 4.4-1.2 6.6 0 4.4 1.2 6.6 0" fill="none" stroke="#7CCFD0" stroke-width="1.7" stroke-linecap="round"/>' +
      '<path d="M4.2 17.4Q16 3.8 27.8 17.4" fill="none" stroke="#127370" stroke-width="1.9" stroke-linecap="round"/>' +
      '<path d="M9.8 12.5v4.2M16 10.6v4.6M22.2 12.5v4.2" stroke="#127370" stroke-width="1.6" stroke-linecap="round"/>' +
      '<path d="M2.4 21.6Q16 7.6 29.6 21.6v2.8Q16 12.4 2.4 24.4Z" fill="#C98E55" stroke="#5E3A1E" stroke-width="2.2" stroke-linejoin="round" paint-order="stroke"/>' +
      '<path d="M2.4 23.2Q16 10.6 29.6 23.2v1.2Q16 12.4 2.4 24.4Z" fill="#9E6A3B"/>' +
      '<path d="M7.8 17.1v3.4M11.9 15.2v3.7M16 14.6v3.8M20.1 15.2v3.7M24.2 17.1v3.4" stroke="#7A4E2A" stroke-width=".9"/>' +
      '<path d="M5.4 19.6Q16 11.2 26.6 19.6" fill="none" stroke="#F2C48E" stroke-width="1" stroke-linecap="round"/>' +
      '<g fill="#1E8C84" stroke="#0E4F4B" stroke-width="1.9" paint-order="stroke"><rect x="1.4" y="15.6" width="4.2" height="10.6" rx="2.1"/><rect x="26.4" y="15.6" width="4.2" height="10.6" rx="2.1"/></g>' +
      '<path d="M4.3 17.2v7.6M29.3 17.2v7.6" stroke="#127370" stroke-width="1.2" stroke-linecap="round"/>' +
      '<g fill="#9AE6D2" stroke="#0E4F4B" stroke-width="1.5" paint-order="stroke"><circle cx="3.5" cy="15.4" r="1.9"/><circle cx="28.5" cy="15.4" r="1.9"/></g>',
    // XP: a soft, rounded honey star with a lit face and a warm lower shade
    xp: '<path d="M16 5.6 19.1 12.7l7.4.9-5.5 5 1.5 7.3L16 22.3l-6.5 3.6 1.5-7.3-5.5-5 7.4-.9Z" fill="#9A6210" stroke="#9A6210" stroke-width="4.4" stroke-linejoin="round"/>' +
      '<path d="M16 5.6 19.1 12.7l7.4.9-5.5 5 1.5 7.3L16 22.3l-6.5 3.6 1.5-7.3-5.5-5 7.4-.9Z" fill="#FFCB45" stroke="#FFCB45" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M26.5 13.6 21 18.6l1.5 7.3L16 22.3l-6.5 3.6 1.1-5.3c5.6 1.4 11.4-1.2 15.9-7Z" fill="#F2A92E" stroke="#F2A92E" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M10.8 14.3c1-.7 2.2-1 3.3-.9" fill="none" stroke="#FFF6D2" stroke-width="1.7" stroke-linecap="round"/><circle cx="16" cy="10.6" r="1.1" fill="#FFF6D2"/>',
    // Direction: a chubby two-tone arrow (the CTA flips it vertically for "up", so the light stays top-left)
    arrow: '<path d="M13 5h6a1.8 1.8 0 0 1 1.8 1.8V15h3.6c1.5 0 2.2 1.8 1.2 2.8l-8.3 8.6a1.8 1.8 0 0 1-2.6 0l-8.3-8.6c-1-1-.3-2.8 1.2-2.8h3.6V6.8A1.8 1.8 0 0 1 13 5Z" fill="#1A8A82" stroke="#0E4F4B" stroke-width="1.6" stroke-linejoin="round" paint-order="stroke"/>' +
      '<path d="M16 5h3a1.8 1.8 0 0 1 1.8 1.8V15h3.6c1.5 0 2.2 1.8 1.2 2.8l-8.3 8.6A1.8 1.8 0 0 1 16 27Z" fill="#0F625D"/><path d="M13.6 7.6v6.2" stroke="#8FE3D0" stroke-width="1.6" stroke-linecap="round"/>'
  };
  const GUIC = { learn: 'map', practice: 'book', opps: 'signpost', bridge: 'bridge', xp: 'star', arrow: 'arrow' };
  const uic = k => window.PODGUI ? PODGUI.icon(GUIC[k] || k, 'uic uic-' + k) : `<svg class="uic uic-${k}" viewBox="0 0 32 32" aria-hidden="true" focusable="false">${UIC[k]}</svg>`;
  const swapIc = (html, art) => html.replace(/<svg class="ic[\s\S]*?<\/svg>/, art);

  /**
   * @param {object} deps
   * @param {() => object} deps.core  returns the core handle P (meter reads P.esc)
   * @param {object} deps.W           the prototype's world state (bridge, avatar, style)
   */
  function create({ core, W }) {
    /** HUD counters (Phase 6.1): game resource meters — a big illustrated icon overlapping a recessed bar with a
     *  textured fill and an outlined number. Bridge: built / required planks, the fill made of wooden planks. XP: the
     *  total, the striped honey fill showing today's progress toward the daily goal. Existing values only; the `.chip-*`
     *  classes and the first <b> stay, so the count-up and gain animation (uiMotion / gain) work unchanged. */
    const meter = (cls, ic, pct, num, of, sr, mod) => { const P = core(); return `<span class="chip ${cls} g-meter ${mod}" title="${P.esc(sr)}"><span class="g-meter-ic">${ic}</span>` +
      `<span class="g-meter-bar" aria-hidden="true"><i class="g-meter-fill" style="width:${rd(Math.max(0, Math.min(100, pct)))}%"></i>` +
      `<span class="g-meter-txt"><b>${num}</b>${of ? `<i class="chip-of">/${of}</i>` : ''}</span></span><span class="sr-only">${P.esc(sr)}</span></span>`; };
    const chipsHtml = p => { const S = p.S, built = W.bridge.built, g = Math.min(S.today, S.goal);
      return meter('chip-streak chip-bridge', uic('bridge'), built / PLANKS * 100, built, PLANKS, p.t('planks', built, PLANKS), 'g-planks') +
        meter('chip-xp', uic('xp'), S.goal ? g / S.goal * 100 : 0, S.xp, 0, `${p.t('xpTotal', S.xp)} · ${p.t('goal')}: ${p.t('goalVal', g, S.goal)}`, 'g-honey'); };
    const jumpHtml = p => swapIc(p.jumpBtn(), `<span class="jump-arrow" aria-hidden="true">${uic('arrow')}</span>`);
    /** Dock / rail items: the illustrated icons, Podi's own portrait (current evolution stage) and the learner's own face. */
    function navHtml(p) {
      const st = DRAGON.current(), i = Math.max(0, TABS.indexOf(p.S.tab));
      const podi = `<span class="nav-podi ds-${st}" aria-hidden="true">${DRAGON.render({ stage: st, size: st <= 2 ? 24 : 34, tight: st <= 2, anim: 'still' })}</span>`;
      const face = `<span class="nav-face" aria-hidden="true">${AVATAR.render(W.avatar, { style: W.style, size: 30, bust: true, anim: 'still' })}</span>`;
      const art = { learn: uic('learn'), practice: uic('practice'), opps: uic('opps'), profile: face };
      const html = `<span class="nav-sockets" aria-hidden="true">${'<i></i>'.repeat(TABS.length)}</span><span class="nav-slime" aria-hidden="true" style="--i:${i}"></span>` +
        p.nav().replace(/(<button[^>]*?data-v="(\w+)"[^>]*>)(<svg class="ic[\s\S]*?<\/svg>)/g, (m, open, k, svg) => open + (art[k] || svg))
          .replace(/(<button[^>]*nav-talk[^>]*>)<svg class="ic[\s\S]*?<\/svg>/, '$1' + podi);
      // Phase 5: the Podi dock button opens the roleplay hub ("Beszélgetés Podival"); the scripted dialogues stay reachable from it.
      return window.PODRP ? html.replace(/(<button[^>]*nav-talk[^>]*?)data-action="talk"([^>]*?)aria-label="[^"]*"/, (m, a, b) => `${a}data-action="rphub"${b}aria-label="${p.esc(PODRP.txl(p.S.lang, 'hubTitle'))}"`) : html;
    }
    /** HU/RO: the selected-language knob is its own element so the slime can carry it between the two options. */
    const langHtml = p => p.langToggle('w-lang').replace(/^(<div[^>]*>)/, `$1<span class="lang-knob" aria-hidden="true" style="--i:${p.S.lang === 'ro' ? 1 : 0}"></span>`);

    return { chipsHtml, jumpHtml, navHtml, langHtml };
  }

  PODBOOK.define('ui/hud', { TABS, uic, create });
})();
