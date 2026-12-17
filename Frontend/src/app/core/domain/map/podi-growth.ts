/*
 * Podi's growth (the prototype's config/evolution.js and features/companion-growth.js rules). Decorative only: it
 * never reads or writes XP, rewards or unlocks; it only follows the number of checkpoints cleared.
 *   egg 0 · cracked + head 1 · legs 2 · hatchling 3–4 · young dragon 5–6 · winged 7–9
 * The form the learner has seen lags the lesson count until its evolution moment has played.
 */

/** Checkpoints cleared (0–9) → growth stage. */
export const DSTAGE_AT = [0, 1, 2, 3, 3, 4, 4, 5, 5, 5] as const;
/** Growth stage → the checkpoint count at which it first appears. Keep both tables in agreement. */
export const FIRST_AT = [0, 1, 2, 3, 5, 7] as const;
/** Map marker pose per stage (CSS class mv-<name> on the learner + Podi pair). */
export const MOVE = ['hands', 'arms', 'carry', 'hop', 'stride', 'ride'] as const;

export type GrowthStage = 0 | 1 | 2 | 3 | 4 | 5;

/** Growth stage for n cleared checkpoints. */
export const stageOf = (n: number): GrowthStage =>
  DSTAGE_AT[Math.max(0, Math.min(DSTAGE_AT.length - 1, n))] ?? 0;

/** Checkpoints left until the stage after `stage` (0 at the final stage). */
export function nextIn(stage: number, n: number): number {
  const nx = FIRST_AT[stage + 1];
  return nx == null ? 0 : Math.max(1, nx - n);
}

export type Evolution = Readonly<{ from: number; to: number; preview?: boolean }>;
export type PodiGrowth = Readonly<{
  /** The form the learner has seen; null before the first sync. */
  seen: GrowthStage | null;
  /** An evolution waiting to play. */
  evo: Evolution | null;
  /** A stage jump (preview) shows the new form at once, without its evolution moment. */
  stageJump: boolean;
}>;

export const initialGrowth: PodiGrowth = { seen: null, evo: null, stageJump: false };

/** After every change: catch up at once on a jump or a step back, otherwise queue the evolution moment. */
export function syncGrowth(g: PodiGrowth, cleared: number): PodiGrowth {
  const st = stageOf(cleared);
  if (g.seen == null || g.stageJump || st < g.seen)
    return { seen: st, evo: null, stageJump: false };
  if (st > g.seen && !g.evo) return { ...g, evo: { from: g.seen, to: st } };
  return g;
}
