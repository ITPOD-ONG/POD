import { CAT_PLACES, shuffled, step } from '../types';
import type { CatPlace, PisicaRound, PracticeContext, Step } from '../types';

// Unde e pisica? (source: 01-pisica.js). The learner reads where the cat is and picks that scene, once per place of
// the round. Correctness is the place's id: the display order is shuffled anew for every step and never consulted.

export type PisicaState = Readonly<{
  at: number;
  /** The display order of the four scenes for each step. */
  orders: readonly (readonly CatPlace[])[];
  wrong: CatPlace | null;
  done: boolean;
}>;
export type PisicaAction = Readonly<{ type: 'pick'; place: CatPlace }>;

export function startPisica(round: PisicaRound, context: PracticeContext): PisicaState {
  return {
    at: 0,
    orders: round.places.map(() => shuffled(CAT_PLACES, context.random)),
    wrong: null,
    done: false,
  };
}

export function actPisica(
  round: PisicaRound,
  state: PisicaState,
  action: PisicaAction,
): Step<PisicaState> {
  const wanted = round.places[state.at];
  if (state.done || wanted === undefined || !CAT_PLACES.includes(action.place)) {
    return step(state, 'none');
  }
  if (action.place !== wanted) return step({ ...state, wrong: action.place }, 'mistake', 'place');
  const at = state.at + 1;
  const done = at >= round.places.length;
  return step({ ...state, at, wrong: null, done }, done ? 'solved' : 'progress', 'place');
}
