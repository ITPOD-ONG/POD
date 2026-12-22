import { shuffled, step } from '../types';
import type { FireRound, PracticeContext, Step } from '../types';

// Fire bilingve (source: 02-fire.js). Two columns of words, each shuffled on its own; the learner picks one word in
// each, in either order. A pair is identified by its id, solved pairs stay solved and are never counted twice.

export type FireSide = 'target' | 'familiar';
export type FireState = Readonly<{
  target: readonly string[];
  familiar: readonly string[];
  picked: Readonly<Record<FireSide, string | null>>;
  solved: readonly string[];
  /** The last wrong attempt, for feedback. */
  missed: Readonly<Record<FireSide, string>> | null;
  done: boolean;
}>;
export type FireAction = Readonly<{ type: 'pick'; side: FireSide; id: string }>;

export function startFire(round: FireRound, context: PracticeContext): FireState {
  const ids = round.pairs.map((pair) => pair.id);
  return {
    target: shuffled(ids, context.random),
    familiar: shuffled(ids, context.random),
    picked: { target: null, familiar: null },
    solved: [],
    missed: null,
    done: false,
  };
}

export function actFire(round: FireRound, state: FireState, action: FireAction): Step<FireState> {
  const known = round.pairs.some((pair) => pair.id === action.id);
  if (state.done || !known || state.solved.includes(action.id)) return step(state, 'none');
  const picked = {
    ...state.picked,
    [action.side]: state.picked[action.side] === action.id ? null : action.id,
  };
  const { target, familiar } = picked;
  if (target === null || familiar === null) return step({ ...state, picked, missed: null }, 'none');
  const cleared = { target: null, familiar: null };
  if (target !== familiar) {
    return step({ ...state, picked: cleared, missed: { target, familiar } }, 'mistake', 'pair');
  }
  const solved = [...state.solved, target];
  const done = solved.length === round.pairs.length;
  return step(
    { ...state, picked: cleared, solved, missed: null, done },
    done ? 'solved' : 'progress',
    'pair',
  );
}
