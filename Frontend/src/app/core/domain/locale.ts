// The app's languages. Kept free of zod so the router can check a locale without loading the validators.

/** The two languages of the learning content (lessons, conversations, treasures) and of the /hu and /ro pages. */
export const LOCALES = ['hu', 'ro'] as const;
export type Locale = (typeof LOCALES)[number];

export const isLocale = (value: unknown): value is Locale =>
  typeof value === 'string' && (LOCALES as readonly string[]).includes(value);

/**
 * The languages of the interface (the sign-in pages, the map) and of an account: English as well, in the order the
 * language menu lists them.
 */
export const ACCOUNT_LOCALES = ['en', 'ro', 'hu'] as const;
export type AccountLocale = (typeof ACCOUNT_LOCALES)[number];

export const isAccountLocale = (value: unknown): value is AccountLocale =>
  typeof value === 'string' && (ACCOUNT_LOCALES as readonly string[]).includes(value);

/** Each language's own name, as the language menu shows it whatever the page's language. */
export const LANGUAGE_NAMES: Readonly<Record<AccountLocale, string>> = {
  en: 'English',
  ro: 'Română',
  hu: 'Magyar',
};

/**
 * The language the learning content is shown in. The content exists in Hungarian and Romanian only, and its learners
 * are Hungarian speakers: with the English interface it stays in Hungarian.
 */
export const contentLocale = (locale: AccountLocale): Locale => (locale === 'en' ? 'hu' : locale);

/** The `lang` of content inside the interface: null (no attribute) while the page itself is in that language. */
export const contentLangAttr = (locale: AccountLocale): Locale | null =>
  locale === 'en' ? contentLocale(locale) : null;

/** The content's other language, shown under a title. */
export const otherLocale = (locale: AccountLocale): Locale =>
  contentLocale(locale) === 'hu' ? 'ro' : 'hu';
