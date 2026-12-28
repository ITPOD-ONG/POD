/**
 * Today's lesson on the map: the one checkpoint or stone a learner can go to next. The jump button goes to it and
 * watches it, and focus returns to it after the bridge cinematic.
 *
 * On the classic map this is the current checkpoint, as before. On the learning path (D-038) a chapter whose lessons
 * are under way can keep the current checkpoint's plaque (class cp-current, see map-nodes.component.ts) above its
 * current stone, so the class alone finds the chapter first; aria-current tells the two apart.
 *
 * What only frames the picture still looks for .cp-current, as the Phase 8 prototype did, so the map opens and moves
 * exactly as its references show: the first scroll, the scroll after a walk and the arrival pop.
 */
export const TODAY_NODE = '.cp-current[aria-current="step"]';

/**
 * The map's frame: the map card, which fills the screen on the Learn tab and scrolls the map inside itself, so the
 * page stays where it is (D-055, styles/learn.css).
 */
export const MAP_FRAME = '.w-mapcard';
