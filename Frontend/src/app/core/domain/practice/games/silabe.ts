import { shuffled, step } from '../types';
import type { PracticeContext, SilabeRound, Step } from '../types';

// Trenul silabelor (source: 05-silabe.js). The learner builds the pictured word from syllable tiles. Every tile is its
// own object (two tiles may carry the same syllable), a tile is used once, wagons can be taken out or swapped, and the
// check compares the syllables wagon by wagon, not the joined text.

export type SilabeTile = Readonly<{ id: string; text: string }>;
export type SilabeState = Readonly<{
  tiles: readonly SilabeTile[];
  /** One entry per wagon: the id of the tile in it. */
  rail: readonly (string | null)[];
  done: boolean;
}>;
export type SilabeAction =
  | Readonly<{ type: 'place'; tile: string }>
  | Readonly<{ type: 'remove'; wagon: number }>
  | Readonly<{ type: 'swap'; from: number; to: number }>
  | Readonly<{ type: 'check' }>;

export function startSilabe(round: SilabeRound, context: PracticeContext): SilabeState {
  const word = round.word[context.langs.target];
  // Ids are given after the shuffle, so an id says nothing about the tile's place in the word.
  const tiles = shuffled([...word.syllables, ...word.extra], context.random).map((text, index) => ({
    id: `t${String(index)}`,
    text,
  }));
  return { tiles, rail: word.syllables.map(() => null), done: false };
}

export function actSilabe(
  round: SilabeRound,
  state: SilabeState,
  action: SilabeAction,
  context: Pick<PracticeContext, 'langs'>,
): Step<SilabeState> {
  if (state.done) return step(state, 'none');
  const inRange = (wagon: number) =>
    Number.isInteger(wagon) && wagon >= 0 && wagon < state.rail.length;
  switch (action.type) {
    case 'place': {
      const free = state.rail.indexOf(null);
      const known = state.tiles.some((tile) => tile.id === action.tile);
      if (!known || state.rail.includes(action.tile) || free < 0) return step(state, 'none');
      return step(
        { ...state, rail: state.rail.map((id, index) => (index === free ? action.tile : id)) },
        'none',
      );
    }
    case 'remove':
      if (!inRange(action.wagon)) return step(state, 'none');
      return step(
        { ...state, rail: state.rail.map((id, index) => (index === action.wagon ? null : id)) },
        'none',
      );
    case 'swap': {
      if (!inRange(action.from) || !inRange(action.to)) return step(state, 'none');
      const rail = [...state.rail];
      const moved = rail[action.from] ?? null;
      rail[action.from] = rail[action.to] ?? null;
      rail[action.to] = moved;
      return step({ ...state, rail }, 'none');
    }
    case 'check': {
      if (state.rail.includes(null)) return step(state, 'none', 'incomplete');
      const built = state.rail.map((id) => state.tiles.find((tile) => tile.id === id)?.text);
      const wanted = round.word[context.langs.target].syllables;
      const right = built.length === wanted.length && built.every((text, i) => text === wanted[i]);
      return right
        ? step({ ...state, done: true }, 'solved', 'order')
        : step(state, 'mistake', 'order');
    }
  }
}
