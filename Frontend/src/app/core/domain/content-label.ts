import type { AccountLocale, Locale } from './locale';

/*
 * The names that lead to learning content (a lesson's, a chapter's, a treasure's title) are interface text: they are
 * shown in the interface's language (D-047). The content they name stays in the languages it teaches.
 *
 * The lessons' titles come from the API in Hungarian and Romanian only (Backend mapLessons.validator.ts: a strict
 * { ro, hu } object). Until that contract carries English, the English titles live here, found by the Hungarian title.
 * A title this table does not know is shown in Romanian, the language being learned, and marked as Romanian: an
 * English interface never falls back to Hungarian.
 */

/** A title in the two content languages, with its own English where the content has one. */
export type ContentTitle = Readonly<{ hu: string; ro: string; en?: string }>;

/** What to show for a title, and the `lang` to mark it with when that is not the interface's language. */
export type ContentLabel = Readonly<{ text: string; lang: Locale | null }>;

/** The English titles of the lessons the API serves (content/map-lessons.json), by their Hungarian title. */
export const LESSON_TITLES_EN: Readonly<Record<string, string>> = {
  Köszönések: 'Greetings',
  Számok: 'Numbers',
  Család: 'Family',
  Színek: 'Colors',
  Tárgyak: 'Objects',
  Ételek: 'Food',
  Szintfelmérő: 'Level check',
  Állatok: 'Animals',
  'A ház': 'The house',
};

export function contentLabel(title: ContentTitle, locale: AccountLocale): ContentLabel {
  if (locale !== 'en') return { text: title[locale], lang: null };
  const english = title.en ?? LESSON_TITLES_EN[title.hu];
  return english ? { text: english, lang: null } : { text: title.ro, lang: 'ro' };
}

/** The title alone, for a label that cannot carry a `lang` (an aria-label, a sentence it is part of). */
export const labelText = (title: ContentTitle, locale: AccountLocale): string =>
  contentLabel(title, locale).text;
