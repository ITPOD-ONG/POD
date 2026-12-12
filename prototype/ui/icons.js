/*
 * POD Design Lab · Opus prototype · interface icons (24 px grid, 2 px stroke). icon(key) draws the illustrated POD
 * library icon (game-ui.js, PODGUI) when it has one and the outline icon from IC otherwise. book.js adds more outline
 * icons to IC with Object.assign (the living-world section), so IC is exported as the same object.
 * Moved verbatim from book.js in Phase 7 (Batch D).
 *
 *   IC            outline icon paths by key
 *   GI            our key → POD library icon name
 *   icon(key, cls)  the SVG markup, decorative (aria-hidden); the label always comes from the surrounding text
 *   TIME_IC       time of day → icon key; WX_IC weather condition → icon key
 *
 * Module: PODBOOK.define('ui/icons', { IC, GI, icon, TIME_IC, WX_IC })
 */
(function () {
  'use strict';

  const IC = {
    speaker: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
    speakerOff: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/>',
    dawn: '<path d="M4 18h16M7 18a5 5 0 0 1 10 0M12 4v4M9.5 6.5 12 4l2.5 2.5M4.6 12.6l1.4 1M19.4 12.6l-1.4 1"/>',
    dusk: '<path d="M4 18h16M7 18a5 5 0 0 1 10 0M12 4v4M9.5 5.5 12 8l2.5-2.5M4.6 12.6l1.4 1M19.4 12.6l-1.4 1"/>',
    sparkle: '<path d="M12 3.5c.6 4.2 2.4 6 6.5 6.5-4.1.6-5.9 2.4-6.5 6.5-.6-4.1-2.4-5.9-6.5-6.5 4.1-.5 5.9-2.3 6.5-6.5ZM18.5 15.5c.3 1.6 1 2.3 2.5 2.5-1.5.3-2.2 1-2.5 2.5-.3-1.5-1-2.2-2.5-2.5 1.5-.2 2.2-.9 2.5-2.5Z"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    globe: '<path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM3.5 9h17M3.5 15h17M12 3c2.5 2.6 3.5 5.6 3.5 9s-1 6.4-3.5 9c-2.5-2.6-3.5-5.6-3.5-9s1-6.4 3.5-9Z"/>',
    chev: '<path d="m7 10 5 5 5-5"/>',
    shirt: '<path d="M8.5 4 4 6.5l1.8 4L8 9.6V20h8V9.6l2.2.9 1.8-4L15.5 4a3.5 3.5 0 0 1-7 0Z"/>',
    user: '<path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM5 20a7 7 0 0 1 14 0"/>',
    shuffle: '<path d="M4 7h3.5c4.5 0 4.5 10 9 10H20M4 17h3.5c1.6 0 2.6-1.2 3.3-2.8M13.2 9.8C14 8.2 15 7 16.5 7H20M17.5 4.5 20 7l-2.5 2.5M17.5 14.5 20 17l-2.5 2.5"/>',
    words: '<path d="M5 4.5h10.5L19 8v11.5H5ZM15 4.5V8h4M8.5 11.5h7M8.5 15h5"/>',
    dialog: '<path d="M3.5 6A2.5 2.5 0 0 1 6 3.5h8A2.5 2.5 0 0 1 16.5 6v4.5A2.5 2.5 0 0 1 14 13H9l-3.5 3v-3.2A2.5 2.5 0 0 1 3.5 10.5ZM19 9.5a2 2 0 0 1 1.5 2v4.3a2 2 0 0 1-2 2v2.7l-3-2.7h-3.2a2 2 0 0 1-1.8-1.2"/>',
    culture: '<path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 11v5.5M12 7.5v.5"/>',
    cosmetic: '<path d="M4 12h16v8.5H4ZM3 8h18v4H3ZM12 8v12.5M12 8C10.5 4 6.5 4 7.5 6.5S12 8 12 8Zm0 0c1.5-4 5.5-4 4.5-1.5S12 8 12 8Z"/>',
    lock: '<path d="M7 11V8a5 5 0 0 1 10 0v3M5.5 11h13v9h-13Z"/>',
    book: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5ZM20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5Z"/>',
    case: '<path d="M3.5 8h17v11.5h-17ZM8.5 8V5.5h7V8M3.5 13h17M11 12v2.5h2V12"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    cloud: '<path d="M7 18.5h10a4 4 0 0 0 .6-8 5.5 5.5 0 0 0-10.6-1.2A4.6 4.6 0 0 0 7 18.5Z"/>',
    rain: '<path d="M7 14.5h10a3.6 3.6 0 0 0 .5-7.2 5 5 0 0 0-9.6-1A4.2 4.2 0 0 0 7 14.5ZM8.5 17.5l-1 2.5M12.5 17.5l-1 2.5M16.5 17.5l-1 2.5"/>',
    snow: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 6l2.5-1.5M9.5 19.5 12 18l2.5 1.5"/>',
    wind: '<path d="M3 9h11a3 3 0 1 0-3-3M3 15h15a3 3 0 1 1-3 3M3 12h8"/>',
    fog: '<path d="M4 8h16M3 12h18M5 16h14M7 20h10"/>',
    storm: '<path d="M7 13.5h10a3.6 3.6 0 0 0 .5-7.2 5 5 0 0 0-9.6-1A4.2 4.2 0 0 0 7 13.5ZM12.5 13.5 10 18h4l-2.5 4"/>',
    pin: '<path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11ZM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z"/>',
    heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z"/>',
    note: '<path d="M9 18.5V6l10-2v12.5M9 18.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM19 16.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z"/>',
    zz: '<path d="M4 11h5l-5 6h5M13 4h6l-6 7h6"/>'
  };
  /* Phase 6: interface icons come from the illustrated POD library (game-ui.js); the outline set above remains only for
   * the few names it does not draw (chevron, shuffle, case, sleep). */
  const GI = { speaker: 'sound', speakerOff: 'soundOff', sun: 'sun', moon: 'moon', dawn: 'dawn', dusk: 'dusk', sparkle: 'sparkle', check: 'check',
    globe: 'globe', shirt: 'shirt', user: 'profile', words: 'words', dialog: 'dialog', culture: 'culture', cosmetic: 'cosmetic', lock: 'lockMuted',
    book: 'book', arrow: 'next', x: 'close', cloud: 'cloud', rain: 'rain', snow: 'snow', wind: 'wind', fog: 'fog', storm: 'storm', pin: 'pin', heart: 'heart', note: 'music' };
  const icon = (k, cls = '') => window.PODGUI && GI[k] ? PODGUI.icon(GI[k], ('ic ' + cls).trim())
    : `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg>`;
  const TIME_IC = { dawn: 'dawn', day: 'sun', dusk: 'dusk', night: 'moon' };
  const WX_IC = { sunny: 'sun', cloudy: 'cloud', rain: 'rain', snow: 'snow', wind: 'wind', fog: 'fog', storm: 'storm' };

  PODBOOK.define('ui/icons', { IC, GI, icon, TIME_IC, WX_IC });
})();
