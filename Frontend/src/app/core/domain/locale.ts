// The two interface languages. Kept free of zod so the router can check a locale without loading the validators.

export const LOCALES = ['hu', 'ro'] as const;
export type Locale = (typeof LOCALES)[number];

export const isLocale = (value: unknown): value is Locale =>
  typeof value === 'string' && (LOCALES as readonly string[]).includes(value);

/**
 * The languages of the sign-in and registration pages, and of an account (D-039): English as well, in the order the
 * language menu lists them. The learning pages themselves are in Hungarian and Romanian only.
 */
export const ACCOUNT_LOCALES = ['en', 'ro', 'hu'] as const;
export type AccountLocale = (typeof ACCOUNT_LOCALES)[number];

export const isAccountLocale = (value: unknown): value is AccountLocale =>
  typeof value === 'string' && (ACCOUNT_LOCALES as readonly string[]).includes(value);
