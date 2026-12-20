import {
  cleanEmail,
  cleanName,
  isEmail,
  NAME_MAX_LENGTH,
  normalizePhone,
  passwordProblem,
} from '../../../core/domain/user';
import { ApiError } from '../../../core/services/api.service';
import type { AuthErrorKey } from '../auth.i18n';

// The rules of the sign-in and registration forms, as pure functions: a value in, the message to show (or null) out.

export type AuthField = 'firstName' | 'lastName' | 'email' | 'password' | 'confirm' | 'phone';
export type FieldErrors = Readonly<Partial<Record<AuthField, AuthErrorKey>>>;

/** A first or a last name: needed, at most 60 characters. */
export function nameError(value: string, which: 'firstName' | 'lastName'): AuthErrorKey | null {
  const name = cleanName(value);
  if (name === '') return `${which}Required`;
  return name.length > NAME_MAX_LENGTH ? `${which}TooLong` : null;
}

export function emailError(value: string): AuthErrorKey | null {
  const email = cleanEmail(value);
  if (email === '') return 'emailRequired';
  return isEmail(email) ? null : 'emailInvalid';
}

const PASSWORD_ERRORS = {
  tooShort: 'passwordTooShort',
  tooLong: 'passwordTooLong',
  noUppercase: 'passwordNoUppercase',
  noSpecial: 'passwordNoSpecial',
} as const;

/** A new password: 8 to 128 characters, with an uppercase letter and a special character. */
export function newPasswordError(value: string): AuthErrorKey | null {
  if (value === '') return 'passwordRequired';
  const problem = passwordProblem(value);
  return problem ? PASSWORD_ERRORS[problem] : null;
}

/** The password typed a second time: the same as the first. */
export function confirmError(password: string, confirm: string): AuthErrorKey | null {
  if (confirm === '') return 'confirmRequired';
  return confirm === password ? null : 'confirmMismatch';
}

/** The password of an existing account: only that there is one. */
export const loginPasswordError = (value: string): AuthErrorKey | null =>
  value === '' ? 'passwordRequired' : null;

/** Optional; when given it must be a phone number. */
export const phoneError = (value: string): AuthErrorKey | null =>
  normalizePhone(value) === null ? 'phoneInvalid' : null;

/** Drops the fields without an error. */
export function fieldErrors(
  errors: Readonly<Partial<Record<AuthField, AuthErrorKey | null>>>,
): FieldErrors {
  return Object.fromEntries(Object.entries(errors).filter(([, error]) => error));
}

const SERVER_FIELD_ERRORS: Readonly<Record<string, readonly [AuthField, AuthErrorKey]>> = {
  'body.firstName': ['firstName', 'firstNameRequired'],
  'body.lastName': ['lastName', 'lastNameRequired'],
  'body.email': ['email', 'emailInvalid'],
  'body.password': ['password', 'passwordTooShort'],
  'body.phone': ['phone', 'phoneInvalid'],
};

/** What a failed request means for the form: errors under fields, or one message for the whole form. */
export function serverErrors(error: unknown): { fields: FieldErrors; form: AuthErrorKey | null } {
  if (!(error instanceof ApiError)) return { fields: {}, form: 'generic' };
  switch (error.status) {
    case 0:
      return { fields: {}, form: 'unreachable' };
    case 401:
      return { fields: {}, form: 'invalidCredentials' };
    case 409:
      return { fields: { email: 'emailTaken' }, form: null };
    case 429:
      return { fields: {}, form: 'tooMany' };
    case 400: {
      const fields = Object.fromEntries(
        error.errors.flatMap(({ path }) => {
          const known = SERVER_FIELD_ERRORS[path];
          return known ? [known] : [];
        }),
      ) as FieldErrors;
      return Object.keys(fields).length ? { fields, form: null } : { fields: {}, form: 'generic' };
    }
    default:
      return { fields: {}, form: 'generic' };
  }
}
