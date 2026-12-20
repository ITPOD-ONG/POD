import { isAccountLocale, type AccountLocale } from './locale';

// The signed-in account as the API returns it, and the rules its fields follow. The API applies the same rules
// (Backend/src/validators/auth.validator.ts); checking them here first spares the learner a round trip.
// Free of zod, like locale.ts: the session is checked before every page, so this stays in the first download.

/** The longest first name, and the longest last name. */
export const NAME_MAX_LENGTH = 60;
export const EMAIL_MAX_LENGTH = 254;
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

export type User = Readonly<{
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  locale: AccountLocale;
}>;

const filled = (value: unknown): value is string => typeof value === 'string' && value !== '';

/** The account in an API payload, or undefined when the payload is not an account. */
export function parseUser(value: unknown): User | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const { id, firstName, lastName, email, phone, locale } = value as Record<string, unknown>;
  if (!filled(id) || !filled(firstName) || !filled(lastName) || !filled(email)) return undefined;
  if (phone !== null && typeof phone !== 'string') return undefined;
  if (!isAccountLocale(locale)) return undefined;
  return { id, firstName, lastName, email, phone, locale };
}

/** What a new password lacks, first problem first; null when it passes. */
export type PasswordProblem = 'tooShort' | 'tooLong' | 'noUppercase' | 'noSpecial';

/** An uppercase letter of any alphabet (A, Á, Ș, Ő …). */
const UPPERCASE = /\p{Lu}/u;
/** A special character: anything that is not a letter, a digit or a space (! ? - _ @ # …). */
const SPECIAL = /[^\p{L}\p{N}\s]/u;

/**
 * The rules of a new password: at least 8 characters, at least one uppercase letter and at least one special
 * character (and at most 128 characters). It is taken as typed, spaces included.
 */
export function passwordProblem(value: string): PasswordProblem | null {
  if (value.length < PASSWORD_MIN_LENGTH) return 'tooShort';
  if (value.length > PASSWORD_MAX_LENGTH) return 'tooLong';
  if (!UPPERCASE.test(value)) return 'noUppercase';
  if (!SPECIAL.test(value)) return 'noSpecial';
  return null;
}

/** A name as it is stored: single spaces, none at the ends. */
export const cleanName = (value: string): string => value.replace(/\s+/g, ' ').trim();

/** An email address as it is stored: trimmed and lowercase. */
export const cleanEmail = (value: string): string => value.trim().toLowerCase();

// One @, something before it, a dot in the domain, no spaces. The server has the last word.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const isEmail = (value: string): boolean =>
  value.length <= EMAIL_MAX_LENGTH && EMAIL.test(value);

/**
 * A phone number in international form (+ and 7 to 15 digits), '' for an empty field, or null when it is not a
 * phone number. Spaces, dashes, dots and brackets are dropped, "00" becomes "+", and a Romanian national number
 * (0 and nine digits) gets +40.
 */
export function normalizePhone(value: string): string | null {
  const compact = value.replace(/[\s().-]/g, '');
  if (compact === '') return '';
  const international = compact.startsWith('00')
    ? `+${compact.slice(2)}`
    : /^0[1-9][0-9]{8}$/.test(compact)
      ? `+40${compact.slice(1)}`
      : compact;
  return /^\+[1-9][0-9]{6,14}$/.test(international) ? international : null;
}
