/*
 * What counts as a right answer (Phase 10, D-061). Pure. A choice is right by the term's id, never by its position or
 * its text. Writing follows the teaching specification and the typed-answer policy of D-028 (core/domain/
 * evaluation.ts, reused here): capitals are accepted, diacritics are required, and the cedilla letters ş ţ that many
 * keyboards still type are read as ș ț.
 */
import { evaluateText } from '../evaluation';
import type { CourseLang, ExerciseSpec, Term } from './types';

/** The letters of a text, composed (ă is one letter, never a + a mark). */
export const letters = (text: string): string[] => Array.from(text.normalize('NFC'));

export type Gapped = Readonly<{ before: string; answer: string; after: string }>;
/** The text with the letter at `at` left out; null when there is no letter there. */
export function gapped(text: string, at: number): Gapped | null {
  const all = letters(text),
    answer = all[at];
  if (answer === undefined || !/\p{L}/u.test(answer)) return null;
  return { before: all.slice(0, at).join(''), answer, after: all.slice(at + 1).join('') };
}

/** The key that fills a missing-letter exercise: exactly the letter left out, diacritic included. */
export function checkLetter(
  spec: ExerciseSpec & { kind: 'missing-letter' },
  term: Term,
  lang: CourseLang,
  letter: string,
): boolean {
  const gap = gapped(term.text[lang], spec.at);
  return !!gap && letter.normalize('NFC') === gap.answer;
}

/** More than one word: an expression such as "La revedere". */
export const isPhrase = (text: string): boolean => /\s/.test(text.trim());
/** The tiles a term is built from, capitals as written: a word's letters, a phrase's words. */
export const tilesOf = (text: string): string[] =>
  isPhrase(text) ? text.trim().split(/\s+/) : letters(text.trim());
/** Whether the tiles, in the order the learner put them, make the term. Tile for tile: a tile is what it shows. */
export const checkBuilt = (expected: string, placed: readonly string[]): boolean =>
  placed.join(isPhrase(expected) ? ' ' : '').normalize('NFC') ===
  expected.trim().replace(/\s+/g, ' ').normalize('NFC');

/** ok: right; marks: right letters with a diacritic missing or wrong (not accepted); wrong; empty: nothing typed. */
export type Written = 'ok' | 'marks' | 'wrong' | 'empty';
export function checkWritten(expected: string, typed: string, lang: CourseLang): Written {
  if (!typed.trim()) return 'empty';
  const result = evaluateText(typed, [expected], undefined, lang);
  return result.correct ? 'ok' : result.spellingHint === 'check_diacritics' ? 'marks' : 'wrong';
}

/** The letters with a diacritic that a language's on-screen keys offer. */
export const DIACRITIC_KEYS: Readonly<Record<CourseLang, readonly string[]>> = {
  ro: ['ă', 'â', 'î', 'ș', 'ț'],
  hu: ['á', 'é', 'í', 'ó', 'ö', 'ő', 'ú', 'ü', 'ű'],
};
