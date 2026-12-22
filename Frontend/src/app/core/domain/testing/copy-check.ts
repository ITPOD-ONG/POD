import { ACCOUNT_LOCALES, type AccountLocale } from '../locale';

/** Spec-only: every text of a translation table as [path, text], nested tables and lists flattened. */
export function flatten(table: unknown, path = ''): readonly (readonly [string, string])[] {
  if (typeof table === 'string') return [[path, table]];
  if (table === null || typeof table !== 'object') return [];
  return Object.entries(table).flatMap(([key, value]) =>
    flatten(value, path ? `${path}.${key}` : key),
  );
}

const placeholders = (text: string): string =>
  [...new Set(text.match(/\{\d\}/g) ?? [])].sort().join('');

/**
 * Spec-only: what is wrong with a table of interface text in the three languages; nothing when it is complete.
 * Every language must have the same texts, none empty, with the same placeholders; and a text of more than one
 * word may not be the same in two languages unless `shared` names it (a proper name, a format), which is how a
 * string left in another language is caught.
 */
export function copyProblems(
  table: Readonly<Record<AccountLocale, unknown>>,
  shared: readonly string[] = [],
): readonly string[] {
  const flat: Readonly<Record<AccountLocale, ReadonlyMap<string, string>>> = {
    hu: new Map(flatten(table.hu)),
    ro: new Map(flatten(table.ro)),
    en: new Map(flatten(table.en)),
  };
  const problems: string[] = [];
  for (const locale of ACCOUNT_LOCALES) {
    for (const [key, text] of flat.hu) {
      const mine = flat[locale].get(key);
      if (mine === undefined) problems.push(`${locale}: ${key} is missing`);
      else if (!mine.trim()) problems.push(`${locale}: ${key} is empty`);
      else if (placeholders(mine) !== placeholders(text))
        problems.push(`${locale}: ${key} has other placeholders`);
    }
    for (const key of flat[locale].keys())
      if (!flat.hu.has(key)) problems.push(`${locale}: ${key} is not in the Hungarian table`);
  }
  const pairs = [
    ['en', 'hu'],
    ['en', 'ro'],
    ['hu', 'ro'],
  ] as const;
  for (const [a, b] of pairs)
    for (const [key, text] of flat[a])
      if (text === flat[b].get(key) && /\p{L}{2,}\s+\p{L}{2,}/u.test(text) && !shared.includes(key))
        problems.push(`${key} is the same in ${a} and ${b}: ${text}`);
  return problems;
}
