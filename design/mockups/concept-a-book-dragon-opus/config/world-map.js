/*
 * POD Design Lab · Opus prototype · world map layout of "Română de la 0" (map units).
 * Moved verbatim from book.js in Phase 7 (Batch B). Coordinates are map units in the world SVG: the viewBox is
 * 0 0 MW MH, x grows to the east and y to the south, so the village is at the bottom and the camp at the top.
 * Moving a checkpoint or landmark here moves its art, hit area and nameplate together; the nameplate placer
 * (features/nameplates.js) re-measures automatically. Run the equivalence suite afterwards to see what changed.
 *
 * Module: PODBOOK.define('config/world-map', { WORLDS, MW, MH, N, ROUTE, RIDX, REGIONS, regionAt, PLANKS, landmarks… })
 */
(function () {
  'use strict';

  /** World selection screen. Only "ro0" is playable in the prototype; the other two are shown as coming soon. */
  const WORLDS = [
    { id: 'ro0', name: 'Română de la 0', live: true },
    { id: 'school', name: 'Școală', live: false },
    { id: 'job', name: 'Job', live: false }
  ];

  /** Map size in map units. */
  const MW = 400, MH = 1400;
  /** Checkpoint centres [x, y] in the order of the shared core LESSONS: l1–l6, the level test p1 (river), l7, l8. */
  const N = [[112, 1290], [280, 1192], [300, 1060], [150, 968], [92, 846], [256, 744], [168, 612], [286, 368], [126, 262]];
  /** The road: start, checkpoints 1–7, two river-crossing points, checkpoints 8–9, the camp. */
  const ROUTE = [[56, 1396], ...N.slice(0, 7), [200, 566], [200, 444], N[7], N[8], [232, 168]];
  /** Where each checkpoint sits on the road: ROUTE[RIDX[i]] is N[i]. */
  const RIDX = [1, 2, 3, 4, 5, 6, 7, 10, 11];
  /** Regions are horizontal bands y0 ≤ y < y1 holding the checkpoint indices in `nodes`. "camp" is a future region. */
  const REGIONS = [
    { id: 'village', y0: 1040, y1: 1400, nodes: [0, 1, 2] },
    { id: 'fields', y0: 660, y1: 1040, nodes: [3, 4, 5] },
    { id: 'river', y0: 440, y1: 660, nodes: [6] },
    { id: 'town', y0: 200, y1: 440, nodes: [7, 8] },
    { id: 'camp', y0: 0, y1: 200, nodes: [], future: true }
  ];
  /** The region a map y coordinate falls in (the village for anything outside the bands). */
  const regionAt = y => REGIONS.find(r => y >= r.y0 && y < r.y1) || REGIONS[0];
  /** Bridge planks: one per streak day and finished lesson (at most 11); the level test lays the 12th, the keystone. */
  const PLANKS = 12;

  /* Landmarks (map coordinates). Houses are [x, y, …] ground-line points (the third value is not read by the
   * current renderer; town houses carry a fourth value, 1 = shop awning). Single landmarks are [x, y].
   * FIELDS are [x, y, width, height, rotation°, colour]; LAMPS are [x, y] (the first five are in town). */
  const V_HOUSES = [[34, 1338, 0], [74, 1362, 6], [318, 1318, -5], [356, 1346, 3], [330, 1384, 0], [212, 1396, 2]];
  const T_HOUSES = [[36, 420, 4, 1], [82, 434, -3, 0], [28, 370, 0, 0], [350, 424, 2, 1], [380, 394, -6, 0], [372, 330, 0, 1]];
  const WELL = [200, 1328], BAKERY = [340, 1262], MILL = [338, 812], HIVES = [40, 918], CROW = [326, 904], BOAT = [322, 512], SIGN = [62, 596];
  const TOWER = [44, 300], FOUNTAIN = [346, 232], STALLS = [358, 286];
  const FIELDS = [[8, 1076, 118, 150, -4, '#E2EAC0'], [236, 1238, 156, 112, 3, '#D6E4A6'], [186, 862, 196, 104, -3, '#E8E3CB'], [0, 690, 150, 116, 4, '#D6E4A6'], [262, 598, 138, 112, -2, '#E2EAC0'], [180, 1110, 70, 60, 6, '#C9DB86'], [236, 120, 160, 110, 2, '#E8E3CB'], [0, 40, 150, 120, -4, '#D6E4A6']];
  const LAMPS = [[224, 424], [262, 398], [238, 336], [178, 304], [150, 246], [96, 1316], [254, 1236], [180, 1300]];
  /* Art landmarks drawn by book.js that the nameplate solver also keeps clear: the carved welcome gate and the stork
   * nest are one [x, y] point each; haystacks and poplars are lists of [x, y] points (ground line). */
  const GATE = [56, 1394];
  const NEST = [150, 1352];
  const HAY = [[30, 742], [66, 772], [112, 738]];
  const POPLARS = [[22, 470], [114, 468], [290, 470], [372, 472], [18, 590], [300, 586], [352, 590], [386, 580]];

  PODBOOK.define('config/world-map', {
    WORLDS, MW, MH, N, ROUTE, RIDX, REGIONS, regionAt, PLANKS,
    V_HOUSES, T_HOUSES, WELL, BAKERY, MILL, HIVES, CROW, BOAT, SIGN, TOWER, FOUNTAIN, STALLS, FIELDS, LAMPS,
    GATE, NEST, HAY, POPLARS
  });
})();
