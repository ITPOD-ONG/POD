// The interface languages. Kept free of zod so the router can check a locale without loading the validators.

/** The languages the interface is written in (D-042): Hungarian, Romanian and English, in the order they are offered. */
export const LOCALES = ['hu', 'ro', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

export const isLocale = (value: unknown): value is Locale =>
  typeof value === 'string' && (LOCALES as readonly string[]).includes(value);

/** Each interface language under its own name, for the places that offer the choice. */
export const LOCALE_NAMES: Readonly<Record<Locale, string>> = {
  hu: 'Magyar',
  ro: 'Română',
  en: 'English',
};

/**
 * The languages the learning content is written in: what is taught and what it is explained in. English is an
 * interface language only (D-042): there is no English course, and nothing authored is translated into English.
 */
export const CONTENT_LOCALES = ['hu', 'ro'] as const;
export type ContentLocale = (typeof CONTENT_LOCALES)[number];

export const isContentLocale = (value: unknown): value is ContentLocale =>
  typeof value === 'string' && (CONTENT_LOCALES as readonly string[]).includes(value);

/**
 * The language authored content is read in under an interface language. Hungarian and Romanian readers get their own
 * text, as before. An English interface changes no content: the one world teaches Romanian from Hungarian, so its
 * explanations stay in Hungarian, the language its learners already know.
 */
export const contentLocale = (locale: Locale): ContentLocale => (locale === 'en' ? 'hu' : locale);

/** The other content language: the one beside the one being read. */
export const otherContentLocale = (locale: Locale): ContentLocale =>
  contentLocale(locale) === 'hu' ? 'ro' : 'hu';

/**
 * The languages of the sign-in and registration pages, and of an account (D-039), in the order the language menu
 * lists them. The same three as the interface's.
 */
export const ACCOUNT_LOCALES = ['en', 'ro', 'hu'] as const;
export type AccountLocale = (typeof ACCOUNT_LOCALES)[number];

export const isAccountLocale = (value: unknown): value is AccountLocale =>
  typeof value === 'string' && (ACCOUNT_LOCALES as readonly string[]).includes(value);
