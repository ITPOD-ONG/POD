import { PRODUCT_IDS, shuffled, step } from '../types';
import type {
  PiataRound,
  PracticeContext,
  PracticeLang,
  PracticeLexicon,
  ProductId,
  Step,
} from '../types';

// Piața de sâmbătă (source: 04-piata.js). The learner fills a basket from the shopping list. The basket's size does
// not depend on the answer, so too many items can be put in and are refused at the check; the check compares exact
// quantities whatever the order, and a wrong basket is kept as it is.

export const PIATA_CAPACITY = 8;
/** The products on the stall: the six that have a plural form in the supplied data. */
export const PIATA_STALL = PRODUCT_IDS.slice(0, 6);

export type PiataState = Readonly<{
  stall: readonly ProductId[];
  basket: readonly ProductId[];
  done: boolean;
}>;
export type PiataAction =
  | Readonly<{ type: 'add'; product: ProductId }>
  | Readonly<{ type: 'remove'; index: number }>
  | Readonly<{ type: 'check' }>;

export function startPiata(_round: PiataRound, context: PracticeContext): PiataState {
  return { stall: shuffled(PIATA_STALL, context.random), basket: [], done: false };
}

const counts = (items: readonly ProductId[]): string =>
  PRODUCT_IDS.map((id) => items.filter((item) => item === id).length).join(',');

export function actPiata(
  round: PiataRound,
  state: PiataState,
  action: PiataAction,
): Step<PiataState> {
  if (state.done) return step(state, 'none');
  switch (action.type) {
    case 'add':
      if (!PIATA_STALL.includes(action.product)) return step(state, 'none');
      if (state.basket.length >= PIATA_CAPACITY) return step(state, 'none', 'full');
      return step({ ...state, basket: [...state.basket, action.product] }, 'none');
    case 'remove':
      if (!Number.isInteger(action.index) || state.basket[action.index] === undefined) {
        return step(state, 'none');
      }
      return step(
        { ...state, basket: state.basket.filter((_, index) => index !== action.index) },
        'none',
      );
    case 'check':
      if (state.basket.length === 0) return step(state, 'none', 'empty');
      if (counts(state.basket) !== counts(round.items)) return step(state, 'mistake', 'count');
      return step({ ...state, done: true }, 'solved', 'count');
  }
}

/** The shopping list as a sentence, with the supplied numerals and plural forms (source: 11-generator.js shopping()). */
export function shoppingText(
  items: readonly ProductId[],
  lang: PracticeLang,
  lexicon: PracticeLexicon,
): string {
  const chunks = [...new Set(items)].map((id) => {
    const count = items.filter((item) => item === id).length;
    const product = lexicon.products[id];
    if (lang === 'hu') return `${lexicon.numerals.hu[count - 1] ?? String(count)} ${product.hu}`;
    if (count === 1) return `${product.roOne} ${product.ro}`;
    const many = product.roMany ?? product.ro;
    if (count === 2) return `${product.roTwo} ${many}`;
    return `${lexicon.numerals.ro[count - 3] ?? String(count)} ${many}`;
  });
  const last = chunks.pop() ?? '';
  const line = chunks.length > 0 ? `${chunks.join(', ')}${lexicon.and[lang]}${last}` : last;
  return `${line.charAt(0).toLocaleUpperCase(lang)}${line.slice(1)}.`;
}
