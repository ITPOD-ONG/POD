import { ApiError } from '../../../core/services/api.service';
import { authCopy, type AuthCopy } from '../auth.i18n';
import {
  confirmError,
  emailError,
  fieldErrors,
  loginPasswordError,
  nameError,
  newPasswordError,
  phoneError,
  serverErrors,
} from './auth-form';

describe('sign-in and registration rules', () => {
  it('needs a first and a last name of at most 60 characters each, diacritics welcome', () => {
    expect(nameError('', 'firstName')).toBe('firstNameRequired');
    expect(nameError('   ', 'lastName')).toBe('lastNameRequired');
    expect(nameError('Zsófia Őzike', 'firstName')).toBeNull();
    expect(nameError('Ștefănescu-Őry', 'lastName')).toBeNull();
    expect(nameError('x'.repeat(60), 'firstName')).toBeNull();
    expect(nameError('x'.repeat(61), 'firstName')).toBe('firstNameTooLong');
    expect(nameError('x'.repeat(61), 'lastName')).toBe('lastNameTooLong');
  });

  it('needs an email address', () => {
    expect(emailError('  ')).toBe('emailRequired');
    expect(emailError('agnes')).toBe('emailInvalid');
    expect(emailError(' Agnes@POD.test ')).toBeNull();
  });

  it('needs 8 characters, an uppercase letter and a special character in a new password', () => {
    expect(newPasswordError('')).toBe('passwordRequired');
    expect(newPasswordError('Ab!4567')).toBe('passwordTooShort');
    expect(newPasswordError('abcdefg!')).toBe('passwordNoUppercase');
    expect(newPasswordError('Abcdefg1')).toBe('passwordNoSpecial');
    expect(newPasswordError(`A!${'x'.repeat(127)}`)).toBe('passwordTooLong');
    for (const password of ['Abcdefg!', 'Árvíz-12', 'parolaȘ#1', '  Spaces stay!  '])
      expect(newPasswordError(password), password).toBeNull();
  });

  it('accepts any password to sign in: the rules are for new passwords', () => {
    expect(loginPasswordError('')).toBe('passwordRequired');
    expect(loginPasswordError('x')).toBeNull();
  });

  it('wants the password typed a second time, the same', () => {
    expect(confirmError('Abcdefg!', '')).toBe('confirmRequired');
    expect(confirmError('Abcdefg!', 'abcdefg!')).toBe('confirmMismatch');
    expect(confirmError('Abcdefg!', 'Abcdefg! ')).toBe('confirmMismatch');
    expect(confirmError('Abcdefg!', 'Abcdefg!')).toBeNull();
  });

  it('accepts no phone number or a valid one', () => {
    expect(phoneError('')).toBeNull();
    expect(phoneError('0740 123 456')).toBeNull();
    expect(phoneError('12')).toBe('phoneInvalid');
  });

  it('keeps only the fields that have an error', () => {
    expect(fieldErrors({ firstName: null, email: 'emailInvalid', phone: null })).toEqual({
      email: 'emailInvalid',
    });
  });

  it('turns a failed request into messages for the fields or for the form', () => {
    expect(serverErrors(new ApiError(401, 'x'))).toEqual({
      fields: {},
      form: 'invalidCredentials',
    });
    expect(serverErrors(new ApiError(409, 'x'))).toEqual({
      fields: { email: 'emailTaken' },
      form: null,
    });
    expect(serverErrors(new ApiError(429, 'x'))).toEqual({ fields: {}, form: 'tooMany' });
    expect(serverErrors(new ApiError(0, 'x'))).toEqual({ fields: {}, form: 'unreachable' });
    expect(serverErrors(new ApiError(500, 'x'))).toEqual({ fields: {}, form: 'generic' });
    expect(serverErrors(new Error('bug'))).toEqual({ fields: {}, form: 'generic' });
    expect(
      serverErrors(
        new ApiError(400, 'Validation failed', [
          { path: 'body.firstName', message: 'm' },
          { path: 'body.email', message: 'm' },
          { path: 'body.password', message: 'm' },
          { path: 'body.unknown', message: 'm' },
        ]),
      ),
    ).toEqual({
      fields: {
        firstName: 'firstNameRequired',
        email: 'emailInvalid',
        password: 'passwordTooShort',
      },
      form: null,
    });
    // A validation failure that names no known field is still told.
    expect(serverErrors(new ApiError(400, 'Validation failed'))).toEqual({
      fields: {},
      form: 'generic',
    });
  });
});

describe('sign-in and registration text', () => {
  const keys = (copy: AuthCopy) => Object.keys(copy).sort();

  it('has every text in English, Romanian and Hungarian', () => {
    expect(keys(authCopy.ro)).toEqual(keys(authCopy.en));
    expect(keys(authCopy.hu)).toEqual(keys(authCopy.en));
    for (const copy of [authCopy.en, authCopy.hu, authCopy.ro])
      for (const [key, text] of Object.entries(copy)) expect(text.trim(), key).not.toBe('');
  });

  it('writes Romanian with comma-below ș and ț, never the cedilla forms', () => {
    const romanian = Object.values(authCopy.ro).join(' ');
    expect(romanian).not.toMatch(/[şţŞŢ]/);
    expect(romanian).toMatch(/[șț]/);
  });

  it('writes Hungarian with its long vowels', () => {
    expect(Object.values(authCopy.hu).join(' ')).toMatch(/[őű]/);
  });
});
