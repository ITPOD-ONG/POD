import { describe, expect, it } from 'vitest';
import { zodFieldErrors } from '../src/utils/zodErrors.ts';
import {
  LoginSchema,
  normalizePhone,
  passwordProblem,
  RegisterSchema,
} from '../src/validators/auth.validator.ts';
import { hasVersionMarker, ProgressParamsSchema } from '../src/validators/progress.validator.ts';

const valid = {
  firstName: 'Ágnes',
  lastName: 'Kovács',
  email: 'agnes@pod.test',
  password: 'Long enough!',
};

function pathsOf(schema: typeof RegisterSchema | typeof LoginSchema, value: unknown): string[] {
  const result = schema.safeParse(value);
  return result.success ? [] : zodFieldErrors(result.error).map(({ path }) => path);
}

describe('RegisterSchema', () => {
  it('normalizes the names, the email and the phone number, and defaults the language to English', () => {
    expect(
      RegisterSchema.parse({
        firstName: '  Ágnes   Mária ',
        lastName: ' Kovács',
        email: '  Agnes@POD.Test ',
        password: '  Spaces stay!  ',
        phone: '0740 123 456',
      }),
    ).toEqual({
      firstName: 'Ágnes Mária',
      lastName: 'Kovács',
      email: 'agnes@pod.test',
      password: '  Spaces stay!  ',
      phone: '+40740123456',
      locale: 'en',
    });
  });

  it('accepts English, Hungarian and Romanian as the language of an account', () => {
    for (const locale of ['en', 'hu', 'ro'])
      expect(RegisterSchema.parse({ ...valid, locale }).locale).toBe(locale);
  });

  it('accepts a missing, null or empty phone number as none', () => {
    for (const phone of [undefined, null, '', '   '])
      expect(RegisterSchema.parse({ ...valid, phone }).phone).toBeNull();
  });

  it('names each invalid field', () => {
    expect(pathsOf(RegisterSchema, {})).toEqual(['firstName', 'lastName', 'email', 'password']);
    expect(pathsOf(RegisterSchema, { ...valid, firstName: '   ' })).toEqual(['firstName']);
    expect(pathsOf(RegisterSchema, { ...valid, lastName: '' })).toEqual(['lastName']);
    expect(pathsOf(RegisterSchema, { ...valid, firstName: 'x'.repeat(61) })).toEqual(['firstName']);
    expect(pathsOf(RegisterSchema, { ...valid, lastName: 'x'.repeat(61) })).toEqual(['lastName']);
    expect(pathsOf(RegisterSchema, { ...valid, email: 'not-an-email' })).toEqual(['email']);
    expect(pathsOf(RegisterSchema, { ...valid, email: `${'a'.repeat(250)}@pod.test` })).toEqual([
      'email',
    ]);
    // One error for the password, however many of its rules it breaks.
    expect(pathsOf(RegisterSchema, { ...valid, password: 'short' })).toEqual(['password']);
    expect(pathsOf(RegisterSchema, { ...valid, password: 'x'.repeat(129) })).toEqual(['password']);
    expect(pathsOf(RegisterSchema, { ...valid, password: 'no uppercase here!' })).toEqual([
      'password',
    ]);
    expect(pathsOf(RegisterSchema, { ...valid, password: 'No special character' })).toEqual([
      'password',
    ]);
    expect(pathsOf(RegisterSchema, { ...valid, phone: '12345' })).toEqual(['phone']);
    expect(pathsOf(RegisterSchema, { ...valid, phone: 'call me' })).toEqual(['phone']);
    expect(pathsOf(RegisterSchema, { ...valid, locale: 'de' })).toEqual(['locale']);
  });

  it('drops fields it does not know (an account cannot name its own id or role)', () => {
    expect(RegisterSchema.parse({ ...valid, id: 'x', role: 'admin' })).not.toHaveProperty('role');
  });
});

describe('passwordProblem', () => {
  it('asks for 8 characters, then an uppercase letter, then a special character', () => {
    expect(passwordProblem('Ab!')).toBe('must be at least 8 characters');
    expect(passwordProblem('abcdefg!')).toBe('must contain an uppercase letter');
    expect(passwordProblem('Abcdefgh')).toBe('must contain a special character');
    expect(passwordProblem(`A!${'x'.repeat(127)}`)).toBe('must be at most 128 characters');
  });

  it('accepts uppercase letters of any alphabet and any punctuation or symbol', () => {
    for (const password of ['Abcdefg!', 'Árvíztűrő-1', 'Știu_parola', 'parolaȚ#12', 'Őszibarack?'])
      expect(passwordProblem(password), password).toBeNull();
  });

  it('does not count a digit or a space as a special character', () => {
    expect(passwordProblem('Abcdefg1')).toBe('must contain a special character');
    expect(passwordProblem('Abc defgh')).toBe('must contain a special character');
  });
});

describe('normalizePhone', () => {
  it('writes numbers in international form', () => {
    expect(normalizePhone('+40 (740) 123-456')).toBe('+40740123456');
    expect(normalizePhone('0040740123456')).toBe('+40740123456');
    expect(normalizePhone('0740.123.456')).toBe('+40740123456');
    expect(normalizePhone('+36 30 123 4567')).toBe('+36301234567');
  });
});

describe('LoginSchema', () => {
  it('normalizes the email and accepts any non-empty password', () => {
    expect(LoginSchema.parse({ email: ' Agnes@Pod.Test', password: 'x' })).toEqual({
      email: 'agnes@pod.test',
      password: 'x',
    });
  });

  it('rejects a missing email or password', () => {
    expect(pathsOf(LoginSchema, { email: 'agnes@pod.test', password: '' })).toEqual(['password']);
    expect(pathsOf(LoginSchema, { password: 'x' })).toEqual(['email']);
  });
});

describe('progress validation', () => {
  it('knows the three scopes only', () => {
    expect(ProgressParamsSchema.safeParse({ scope: 'map' }).success).toBe(true);
    expect(ProgressParamsSchema.safeParse({ scope: 'users' }).success).toBe(false);
  });

  it('asks each scope for its version marker', () => {
    expect(hasVersionMarker('map', { v: 1, anything: true })).toBe(true);
    expect(hasVersionMarker('map', { v: 2 })).toBe(false);
    expect(hasVersionMarker('lesson', { schemaVersion: 3 })).toBe(true);
    expect(hasVersionMarker('lesson', { v: 1 })).toBe(false);
    expect(hasVersionMarker('roleplay', { v: 1, done: {} })).toBe(true);
    expect(hasVersionMarker('roleplay', {})).toBe(false);
  });
});
