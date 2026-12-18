/*
 * "Talk with Podi" rules (the prototype's shared/talk.js, its pure parts): how a typed answer is matched, which register
 * a text is read in, and the reward shown at the end. Deterministic; no network.
 */

export type Register = 'tu' | 'dv';
/** A text, or one per register. */
export type RegText = string | Readonly<{ tu: string; dv: string }>;

/** Lower case, without diacritics or punctuation, single spaces (the lenient comparison). */
export const strip = (s: string): string =>
  s
    .toLowerCase()
    .replace(/[şș]/g, 's')
    .replace(/[ţț]/g, 't')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Lower case with the Romanian letters kept (the cedilla forms as comma-below), single spaces (the exact comparison). */
export const keep = (s: string): string =>
  s
    .toLowerCase()
    .replace(/ş/g, 'ș')
    .replace(/ţ/g, 'ț')
    .normalize('NFC')
    .replace(/[^a-z0-9ăâîșț ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * A typed answer against the accepted groups of words: `lenient` when every word of a group appears, ignoring
 * diacritics; `exact` when they also appear with them; `group`, the group matched.
 */
export function matchAnswer(
  accept: readonly (readonly string[])[],
  v: string,
): Readonly<{ lenient: boolean; exact: boolean; group: readonly string[] | undefined }> {
  const group = accept.find((g) => g.every((p) => strip(v).includes(strip(p))));
  const exact = !!group && group.every((p) => keep(v).includes(keep(p)));
  return { lenient: !!group, exact, group };
}

/** A text in the register: its own form, else the polite one. */
export const pickReg = (x: RegText, reg: Register): string => (typeof x === 'string' ? x : x[reg]);

/** The reward shown at the end (synthetic, never added to the progress): 20 XP and 10 per answer right at once. */
export const talkXp = (first: number): number => 20 + first * 10;
