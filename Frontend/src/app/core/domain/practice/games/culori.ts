import { MIX_IDS, PAINT_IDS, shuffled, step } from '../types';
import type { CuloriRound, MixId, PaintId, PracticeContext, PracticeLexicon, Step } from '../types';

// Atelierul de culori (source: 06-culori.js). Two stages: mix two paints into the asked colour (an unordered pair, a
// pot cannot be used twice), then choose the word that completes the sentence. A wrong word that names the right
// colour in the wrong form is reported as an agreement mistake, apart from a wrong colour.

export type CuloriState = Readonly<{
  stage: 'mix' | 'word';
  picked: readonly PaintId[];
  /** What the last wrong pair made. */
  made: MixId | null;
  order: readonly string[];
  wrong: readonly string[];
  done: boolean;
}>;
export type CuloriAction =
  | Readonly<{ type: 'pour'; paint: PaintId }>
  | Readonly<{ type: 'clear' }>
  | Readonly<{ type: 'choose'; id: string }>;

export function mixOf(a: PaintId, b: PaintId, mixes: PracticeLexicon['mixes']): MixId | null {
  return (
    MIX_IDS.find((mix) => {
      const [x, y] = mixes[mix];
      return (x === a && y === b) || (x === b && y === a);
    }) ?? null
  );
}

export function startCulori(round: CuloriRound, context: PracticeContext): CuloriState {
  const ids = round.text[context.langs.target].choices.map((choice) => choice.id);
  return {
    stage: 'mix',
    picked: [],
    made: null,
    order: shuffled(ids, context.random),
    wrong: [],
    done: false,
  };
}

export function actCulori(
  round: CuloriRound,
  state: CuloriState,
  action: CuloriAction,
  context: Pick<PracticeContext, 'langs' | 'lexicon'>,
): Step<CuloriState> {
  if (state.done) return step(state, 'none');
  switch (action.type) {
    case 'pour': {
      if (state.stage !== 'mix' || !PAINT_IDS.includes(action.paint)) return step(state, 'none');
      if (state.picked.includes(action.paint)) return step(state, 'none', 'same');
      const picked = [...state.picked, action.paint];
      const [a, b] = picked;
      if (a === undefined || b === undefined) return step({ ...state, picked, made: null }, 'none');
      const made = mixOf(a, b, context.lexicon.mixes);
      if (made !== round.goal) return step({ ...state, picked: [], made }, 'mistake', 'mix');
      return step({ ...state, stage: 'word', picked, made: null }, 'progress', 'mixed');
    }
    case 'clear':
      return state.stage === 'mix'
        ? step({ ...state, picked: [], made: null }, 'none')
        : step(state, 'none');
    case 'choose': {
      const text = round.text[context.langs.target];
      const choice = text.choices.find((item) => item.id === action.id);
      if (state.stage !== 'word' || !choice || state.wrong.includes(choice.id)) {
        return step(state, 'none');
      }
      if (choice.id === text.answerId) return step({ ...state, done: true }, 'solved', 'word');
      return step(
        { ...state, wrong: [...state.wrong, choice.id] },
        'mistake',
        choice.note === 'agreement' ? 'agreement' : 'colour',
      );
    }
  }
}
