/*
 * POD Design Lab · Opus prototype · drawing helpers shared by the map illustrations (pure string builders).
 * Moved verbatim from book.js in Phase 7 (Batch C). No DOM, no state.
 *
 * Module: PODBOOK.define('art/draw-kit', { rd, gStops })
 */
(function () {
  'use strict';

  /** Rounds to one decimal. SVG coordinates go through it so the markup stays short and identical between renders. */
  const rd = n => Math.round(n * 10) / 10;
  /** SVG gradient stops from [offset, colour, opacity?] triples. */
  const gStops = stops => stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('');

  PODBOOK.define('art/draw-kit', { rd, gStops });
})();
