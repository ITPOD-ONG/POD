/*
 * The standard plan of a two-term lesson (Phase 10, D-061): the seven stages of the teaching specification
 * ("POD 02 · Exerciții", lesson 1), with twenty baseline answers, the two pairs included. A chapter whose lessons
 * teach two terms each (Greetings) builds every lesson with it; a lesson with another shape lists its own steps.
 *
 *   1  card A → hear A, choose the picture → card B → hear B, choose the picture          2 answers
 *   2  read, choose the picture: A, B, A                                                  3
 *   3  match both pairs                                                                   2
 *   4  picture, choose the word: B, A, A, B                                               4
 *   5  missing letter: three words                                                        3
 *   6  hear, choose the picture: B, A                                                     2
 *   7  final check, no help: picture → word A, B; hear → picture B, A                     4
 *   8  reinforcement, outside the baseline: write both words; say them and listen back    0
 */
import type { ChoiceKind, ExerciseSpec } from './types';

/**
 * The varied plan of a two-term lesson (Phase 10.1): the same twenty baseline answers, two from each of ten kinds of
 * exercise, in six stages. The lesson that uses it is `varied`: inside a stage the order is drawn for every session
 * (session.ts), so the stages are what is fixed here: what must come before what.
 *
 *   1  card A, card B                                                                      0 answers
 *   2  recognising: hear → picture, read → picture, picture → word, each for A and B       6
 *   3  guided: match both pairs; does the expression fit the situation? ×2; a missing
 *      letter in A and in B                                                                6
 *   4  building A and B from letter tiles; saying A and B (required, never scored)         2
 *   5  on one's own: writing A and B; what is said in this situation? A and B              4
 *   6  a story of two situations, one answer each                                          2
 *
 * A lesson that follows others can bring their terms back (`recall`, `offers`): a few questions about them come
 * first, before the cards, as a stage of their own that is never scored (the stages above are then 2 to 7), and an
 * earlier term can be offered beside the lesson's two in its own questions. The twenty answers stay the lesson's.
 */
/** A kind of question that offers terms to choose from. */
export type OfferKind = ChoiceKind | 'dialogue';
/** A question about a term of an earlier lesson: its kind, and the terms offered (the term among them). */
export type Recall = Readonly<{ kind: OfferKind; term: string; options: readonly string[] }>;
export type VariedPlan = Readonly<{
  /** The letter left out of A and of B. */
  missing: readonly [Omit<MissingLetter, 'term'>, Omit<MissingLetter, 'term'>];
  /**
   * The two "does it fit?" questions: which term's word is said, in a situation of which term (0 = A, 1 = B). Chosen
   * by the content, because only it knows which wrong pairing is wrong beyond doubt.
   */
  fits: readonly [Readonly<{ says: 0 | 1; scene: 0 | 1 }>, Readonly<{ says: 0 | 1; scene: 0 | 1 }>];
  /** Letters offered beside the word's own when A and B are built from tiles. */
  extra?: readonly [readonly string[], readonly string[]];
  /** The illustrations the closing story is told with: A's situation, then B's. */
  story?: readonly [string, string];
  /** Earlier lessons' terms, asked once each before the cards. Never scored. */
  recall?: readonly Recall[];
  /**
   * The terms offered in the question of this kind about A, and in the one about B, where they are not simply A
   * and B (null: A and B). The content chooses them, because only it knows which word is wrong beyond doubt.
   */
  offers?: Readonly<
    Partial<Record<OfferKind, readonly [readonly string[] | null, readonly string[] | null]>>
  >;
}>;

export function variedTwoTermPlan(a: string, b: string, plan: VariedPlan): ExerciseSpec[] {
  const of = (i: 0 | 1): string => (i === 0 ? a : b),
    both = [a, b] as const,
    each = (make: (term: string, i: 0 | 1) => ExerciseSpec): ExerciseSpec[] => [
      make(a, 0),
      make(b, 1),
    ],
    recall = plan.recall ?? [],
    // the stages after the questions about earlier terms, when there are any
    at = (stage: number): number => stage + (recall.length ? 1 : 0),
    offered = (kind: OfferKind, i: 0 | 1): { options?: readonly string[] } => {
      const options = plan.offers?.[kind]?.[i];
      return options ? { options } : {};
    };
  return [
    ...recall.map((r): ExerciseSpec => ({
      kind: r.kind,
      stage: 1,
      term: r.term,
      options: r.options,
    })),
    ...each((term) => ({ kind: 'intro', stage: at(1), term })),
    ...each((term, i) => ({
      kind: 'listen-image',
      stage: at(2),
      baseline: true,
      term,
      ...offered('listen-image', i),
    })),
    ...each((term, i) => ({
      kind: 'read-image',
      stage: at(2),
      baseline: true,
      term,
      ...offered('read-image', i),
    })),
    ...each((term, i) => ({
      kind: 'image-word',
      stage: at(2),
      baseline: true,
      term,
      ...offered('image-word', i),
    })),
    { kind: 'match', stage: at(3), baseline: true, terms: both },
    ...plan.fits.map((fit): ExerciseSpec => ({
      kind: 'fits',
      stage: at(3),
      baseline: true,
      term: of(fit.says),
      scene: of(fit.scene),
    })),
    ...each((term, i) => ({
      kind: 'missing-letter',
      stage: at(3),
      baseline: true,
      term,
      at: plan.missing[i].at,
      letters: plan.missing[i].letters,
    })),
    ...each((term, i) => ({
      kind: 'build-word',
      stage: at(4),
      baseline: true,
      term,
      ...(plan.extra?.[i].length ? { extra: plan.extra[i] } : {}),
    })),
    ...each((term) => ({ kind: 'pronounce', stage: at(4), term })),
    ...each((term) => ({ kind: 'write-word', stage: at(5), baseline: true, term })),
    ...each((term, i) => ({
      kind: 'dialogue',
      stage: at(5),
      baseline: true,
      term,
      ...offered('dialogue', i),
    })),
    {
      kind: 'story',
      stage: at(6),
      baseline: true,
      terms: both,
      ...(plan.story ? { art: plan.story } : {}),
    },
  ];
}

/** A missing-letter exercise of the plan: which term (0 = the first, 1 = the second), which letter, which keys. */
export type MissingLetter = Readonly<{ term: 0 | 1; at: number; letters: readonly string[] }>;

export const TWO_TERM_BASELINE = 20;

export function twoTermPlan(
  a: string,
  b: string,
  missing: readonly [MissingLetter, MissingLetter, MissingLetter],
): ExerciseSpec[] {
  const of = (i: 0 | 1): string => (i === 0 ? a : b);
  const q = (
    kind: 'listen-image' | 'read-image' | 'image-word',
    stage: number,
    term: string,
  ): ExerciseSpec => ({ kind, stage, baseline: true, term });
  return [
    { kind: 'intro', stage: 1, term: a },
    q('listen-image', 1, a),
    { kind: 'intro', stage: 1, term: b },
    q('listen-image', 1, b),
    q('read-image', 2, a),
    q('read-image', 2, b),
    q('read-image', 2, a),
    { kind: 'match', stage: 3, baseline: true, terms: [a, b] },
    q('image-word', 4, b),
    q('image-word', 4, a),
    q('image-word', 4, a),
    q('image-word', 4, b),
    ...missing.map((m): ExerciseSpec => ({
      kind: 'missing-letter',
      stage: 5,
      baseline: true,
      term: of(m.term),
      at: m.at,
      letters: m.letters,
    })),
    q('listen-image', 6, b),
    q('listen-image', 6, a),
    q('image-word', 7, a),
    q('image-word', 7, b),
    q('listen-image', 7, b),
    q('listen-image', 7, a),
    { kind: 'write-word', stage: 8, term: a },
    { kind: 'write-word', stage: 8, term: b },
    { kind: 'pronounce', stage: 8, term: a },
    { kind: 'pronounce', stage: 8, term: b },
  ];
}
