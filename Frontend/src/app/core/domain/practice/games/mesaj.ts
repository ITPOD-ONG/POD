import { shuffled, step } from '../types';
import type { MesajRound, PracticeContext, Step } from '../types';

// Mesager în familie (source: 08-mesaj.js). Two messages in the target language, the second correcting the first; the
// learner chooses what to pass on in the familiar language. Choices keep their ids when shuffled; a wrong one is
// explained by what it lost (the plan before the correction, or another place) and cannot be chosen again.

export type MesajState = Readonly<{
  order: readonly string[];
  wrong: readonly string[];
  done: boolean;
}>;
export type MesajAction = Readonly<{ type: 'choose'; id: string }>;

export function startMesaj(round: MesajRound, context: PracticeContext): MesajState {
  const ids = round.text[context.langs.target].choices.map((choice) => choice.id);
  return { order: shuffled(ids, context.random), wrong: [], done: false };
}

export function actMesaj(
  round: MesajRound,
  state: MesajState,
  action: MesajAction,
  context: Pick<PracticeContext, 'langs'>,
): Step<MesajState> {
  const text = round.text[context.langs.target];
  const choice = text.choices.find((item) => item.id === action.id);
  if (state.done || !choice || state.wrong.includes(choice.id)) return step(state, 'none');
  if (choice.id === text.answerId) return step({ ...state, done: true }, 'solved', 'meaning');
  return step(
    { ...state, wrong: [...state.wrong, choice.id] },
    'mistake',
    choice.note === 'first-plan' || choice.note === 'first-hour' ? choice.note : 'other-place',
  );
}
