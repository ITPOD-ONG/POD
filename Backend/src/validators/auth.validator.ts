import { z } from 'zod';
import { USER_LOCALES } from '../types/user.ts';

// The bodies of the authentication requests. Messages are for developers and logs; the app shows its own HU/RO text.

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;
/** The longest first name, and the longest last name. */
export const NAME_MAX_LENGTH = 60;
export const EMAIL_MAX_LENGTH = 254;

/** Trimmed and lowercase, so one address is one account however it was typed. */
const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email('must be an email address').max(EMAIL_MAX_LENGTH, 'is too long'));

/** An uppercase letter of any alphabet (A, Á, Ș, Ő …). */
export const UPPERCASE = /\p{Lu}/u;
/** A special character: anything that is not a letter, a digit or a space (! ? - _ @ # …). */
export const SPECIAL = /[^\p{L}\p{N}\s]/u;

/**
 * What is wrong with a new password, or null. It is taken as typed (no trimming): at least 8 characters, at least
 * one uppercase letter and at least one special character. One problem at a time, in that order.
 */
export function passwordProblem(value: string): string | null {
  if (value.length < PASSWORD_MIN_LENGTH)
    return `must be at least ${String(PASSWORD_MIN_LENGTH)} characters`;
  if (value.length > PASSWORD_MAX_LENGTH)
    return `must be at most ${String(PASSWORD_MAX_LENGTH)} characters`;
  if (!UPPERCASE.test(value)) return 'must contain an uppercase letter';
  if (!SPECIAL.test(value)) return 'must contain a special character';
  return null;
}

const password = z.string().superRefine((value, context) => {
  const message = passwordProblem(value);
  if (message) context.addIssue({ code: 'custom', message });
});

const name = z
  .string()
  .transform((value) => value.replace(/\s+/g, ' ').trim())
  .pipe(z.string().min(1, 'is required').max(NAME_MAX_LENGTH, 'is too long'));

/**
 * A phone number in international form (+ and 7 to 15 digits), or null. Spaces, dashes, dots and brackets are
 * dropped, "00" becomes "+", and a Romanian national number (0 and nine digits) gets +40.
 */
export function normalizePhone(value: string): string | null {
  const compact = value.replace(/[\s().-]/g, '');
  if (compact === '') return null;
  const international = compact.startsWith('00')
    ? `+${compact.slice(2)}`
    : /^0[1-9][0-9]{8}$/.test(compact)
      ? `+40${compact.slice(1)}`
      : compact;
  return /^\+[1-9][0-9]{6,14}$/.test(international) ? international : value;
}

const phone = z
  .string()
  .nullish()
  .transform((value) => (value == null ? null : normalizePhone(value)))
  .pipe(
    z
      .string()
      .regex(/^\+[1-9][0-9]{6,14}$/, 'must be a phone number')
      .nullable(),
  );

export const RegisterSchema = z.object({
  firstName: name,
  lastName: name,
  email,
  password,
  phone,
  locale: z.enum(USER_LOCALES).default('en'),
});
export type RegisterInput = z.output<typeof RegisterSchema>;

export const LoginSchema = z.object({
  email,
  // Any non-empty password may be tried: the rules above apply to new passwords only.
  password: z.string().min(1, 'is required').max(PASSWORD_MAX_LENGTH, 'is too long'),
});
export type LoginInput = z.output<typeof LoginSchema>;
