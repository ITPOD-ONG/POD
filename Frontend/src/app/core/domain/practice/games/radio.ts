import { PRODUCT_IDS, shuffled, step } from '../types';
import type { PracticeContext, ProductId, RadioRound, Step } from '../types';

// Radio Podi (source: 07-radio.js). The learner picks the pictures in the order of the word list. A picture stays in
// place after use (a word can come again), a wrong pick does not move the cursor and a right one moves it by one.
// Until approved recordings exist the list is read, not heard: `shown` is the transcript, free to open and close.

export const RADIO_PICTURES = 4;

export type RadioState = Readonly<{
  at: number;
  pictures: readonly ProductId[];
  shown: boolean;
  wrong: ProductId | null;
  done: boolean;
}>;
export type RadioAction =
  Readonly<{ type: 'pick'; product: ProductId }> | Readonly<{ type: 'transcript'; shown: boolean }>;

export function startRadio(round: RadioRound, context: PracticeContext): RadioState {
  const used = [...new Set(round.items)];
  const others = shuffled(
    PRODUCT_IDS.filter((id) => !used.includes(id)),
    context.random,
  );
  const pictures = [...used, ...others].slice(0, Math.max(RADIO_PICTURES, used.length));
  return {
    at: 0,
    pictures: shuffled(pictures, context.random),
    shown: false,
    wrong: null,
    done: false,
  };
}

export function actRadio(
  round: RadioRound,
  state: RadioState,
  action: RadioAction,
): Step<RadioState> {
  if (state.done) return step(state, 'none');
  if (action.type === 'transcript') return step({ ...state, shown: action.shown }, 'none');
  const wanted = round.items[state.at];
  if (wanted === undefined || !state.pictures.includes(action.product)) return step(state, 'none');
  if (action.product !== wanted)
    return step({ ...state, wrong: action.product }, 'mistake', 'order');
  const at = state.at + 1;
  const done = at === round.items.length;
  return step({ ...state, at, wrong: null, done }, done ? 'solved' : 'progress', 'order');
}
