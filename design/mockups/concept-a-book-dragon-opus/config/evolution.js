/*
 * POD Design Lab · Opus prototype · Podi's growth thresholds (dragon companion).
 * Moved verbatim from book.js in Phase 7 (Batch B).
 *
 * Module: PODBOOK.define('config/evolution', { DSTAGE_AT, FIRST_AT, MOVE })
 */
(function () {
  'use strict';

  /**
   * Lessons done (0–9) → growth stage. Quick early rewards, then longer anticipation before the payoff:
   *   egg 0 · cracked + head 1 · legs 2 · hatchling 3–4 · young dragon 5–6 · winged 7–9.
   * The winged form arrives after the bridge test and its cinematic, so the last two journeys are ridden.
   * Decorative only: never reads or writes XP, rewards or unlocks; it only follows the lesson count.
   */
  /* DSTAGE_AT[lessonsDone] is the growth stage. FIRST_AT[stage] is the lesson count at which a stage first appears:
   * it drives "grows after N more lessons" and the Design Lab stage preview. Keep both tables in agreement. */
  const DSTAGE_AT = [0, 1, 2, 3, 3, 4, 4, 5, 5, 5], FIRST_AT = [0, 1, 2, 3, 5, 7];
  /** Map marker pose per stage (CSS class mv-<name> on the learner + Podi pair), stage 0 egg … 5 winged. */
  const MOVE = ['hands', 'arms', 'carry', 'hop', 'stride', 'ride'];

  PODBOOK.define('config/evolution', { DSTAGE_AT, FIRST_AT, MOVE });
})();
