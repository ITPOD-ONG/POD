import { step } from '../types';
import type { Direction, Step, TraseuRound } from '../types';

// Pe urmele lui Podi (source: 03-traseu.js). Podi follows the dictated steps on a 4 × 4 map. A press that would leave
// the map or walk into a tree is refused as such; any other press that is not the next dictated step is refused too.
// Podi never moves on a refused press and keeps the part of the route already walked.

export const TRASEU_SIDE = 4;
export const TRASEU_CELLS = TRASEU_SIDE * TRASEU_SIDE;

export type TraseuState = Readonly<{
  at: number;
  /** How many dictated steps are done. */
  taken: number;
  /** The cells walked so far, the start included. */
  trail: readonly number[];
  blocked: 'edge' | 'tree' | 'order' | null;
  done: boolean;
}>;
export type TraseuAction = Readonly<{ type: 'move'; direction: Direction }>;

/** The neighbouring cell in a direction, or null at the edge of the map. */
export function neighbour(cell: number, direction: Direction): number | null {
  const column = cell % TRASEU_SIDE;
  switch (direction) {
    case 'up':
      return cell >= TRASEU_SIDE ? cell - TRASEU_SIDE : null;
    case 'down':
      return cell < TRASEU_CELLS - TRASEU_SIDE ? cell + TRASEU_SIDE : null;
    case 'left':
      return column > 0 ? cell - 1 : null;
    case 'right':
      return column < TRASEU_SIDE - 1 ? cell + 1 : null;
  }
}

/** Every cell of the dictated route, the start first; null when the route leaves the map or meets a tree. */
export function routeCells(
  round: Pick<TraseuRound, 'start' | 'steps' | 'trees'>,
): readonly number[] | null {
  const cells = [round.start];
  let at = round.start;
  if (!Number.isInteger(at) || at < 0 || at >= TRASEU_CELLS || round.trees.includes(at))
    return null;
  for (const direction of round.steps) {
    const next = neighbour(at, direction);
    if (next === null || round.trees.includes(next)) return null;
    cells.push(next);
    at = next;
  }
  return cells;
}

export function startTraseu(round: TraseuRound): TraseuState {
  return { at: round.start, taken: 0, trail: [round.start], blocked: null, done: false };
}

export function actTraseu(
  round: TraseuRound,
  state: TraseuState,
  action: TraseuAction,
): Step<TraseuState> {
  const wanted = round.steps[state.taken];
  if (state.done || wanted === undefined) return step(state, 'none');
  const next = neighbour(state.at, action.direction);
  const refuse = (blocked: 'edge' | 'tree' | 'order') =>
    step({ ...state, blocked }, 'mistake', blocked);
  if (next === null) return refuse('edge');
  if (round.trees.includes(next)) return refuse('tree');
  if (action.direction !== wanted) return refuse('order');
  const taken = state.taken + 1;
  const done = taken === round.steps.length;
  return step(
    { at: next, taken, trail: [...state.trail, next], blocked: null, done },
    done ? 'solved' : 'progress',
    'step',
  );
}
