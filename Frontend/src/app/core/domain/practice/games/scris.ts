import { evaluateText } from '../../evaluation';
import { shuffled, step } from '../types';
import type { PracticeContext, PracticeLang, ScrisRound, Step, WordPair } from '../types';

// Codul secret (source: 09-scris.js). The learner sees a word in the familiar language and writes it in the target
// language. Answers are judged by POD's own rule (D-028, evaluateText): case, surrounding spaces and a closing full
// stop or exclamation mark are ignored; an answer without its diacritics is NOT accepted and gets a hint instead.
// The supplied prototype was more lenient (it ignored diacritics and most punctuation); docs/PRACTICE.md lists the
// difference. An empty answer is never judged.

export type ScrisState = Readonly<{
  order: readonly string[];
  at: number;
  /** Wrong attempts at the current word. */
  attempts: number;
  /** The last judgement of the current word. */
  last: 'none' | 'wrong' | 'diacritics';
  revealed: boolean;
  done: boolean;
}>;
export type ScrisAction = Readonly<{ type: 'submit'; text: string }> | Readonly<{ type: 'reveal' }>;

export function startScris(round: ScrisRound, context: PracticeContext): ScrisState {
  return {
    order: shuffled(
      round.pairs.map((pair) => pair.id),
      context.random,
    ),
    at: 0,
    attempts: 0,
    last: 'none',
    revealed: false,
    done: false,
  };
}

export function scrisPair(round: ScrisRound, state: ScrisState): WordPair | null {
  const id = state.order[Math.min(state.at, state.order.length - 1)];
  return round.pairs.find((pair) => pair.id === id) ?? null;
}

export function actScris(
  round: ScrisRound,
  state: ScrisState,
  action: ScrisAction,
  context: Pick<PracticeContext, 'langs'>,
): Step<ScrisState> {
  const pair = scrisPair(round, state);
  if (state.done || !pair) return step(state, 'none');
  if (action.type === 'reveal') {
    // The written form is shown only after a try: it is learning feedback, not a shortcut.
    return state.attempts > 0 ? step({ ...state, revealed: true }, 'none') : step(state, 'none');
  }
  if (action.text.trim().length === 0) return step(state, 'none', 'empty');
  const target = context.langs.target;
  const result = evaluateText(action.text, [pair[target]], undefined, target);
  if (!result.correct) {
    const last = result.spellingHint ? 'diacritics' : 'wrong';
    return step({ ...state, attempts: state.attempts + 1, last }, 'mistake', last);
  }
  const at = state.at + 1;
  const done = at === state.order.length;
  return step(
    { ...state, at, attempts: 0, last: 'none', revealed: false, done },
    done ? 'solved' : 'progress',
    'word',
  );
}

const HU_LETTERS = ['dzs', 'cs', 'dz', 'gy', 'ly', 'ny', 'sz', 'ty', 'zs'];

/** The first letter of a word as its language counts letters (Hungarian "sz", "gy", "dzs" are one letter each). */
export function firstLetter(word: string, lang: PracticeLang): string {
  const text = word.trim();
  if (lang === 'hu') {
    const lower = text.toLocaleLowerCase('hu');
    const multi = HU_LETTERS.find((letter) => lower.startsWith(letter));
    if (multi) return text.slice(0, multi.length);
  }
  return text.normalize('NFC').charAt(0);
}
