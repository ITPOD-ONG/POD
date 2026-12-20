import { cleanEmail, cleanName, isEmail, normalizePhone, parseUser, passwordProblem } from './user';

describe('account rules', () => {
  it('reads an account from an API payload and nothing else', () => {
    const user = {
      id: 'u1',
      firstName: 'Șerban',
      lastName: 'Ți',
      email: 's@pod.test',
      phone: null,
      locale: 'ro',
    };
    // An account's language may be English, Romanian or Hungarian.
    for (const locale of ['en', 'ro', 'hu'])
      expect(parseUser({ ...user, locale })?.locale).toBe(locale);
    expect(parseUser(user)).toEqual(user);
    expect(parseUser({ ...user, phone: '+40740123456', extra: true })).toEqual({
      ...user,
      phone: '+40740123456',
    });
    for (const broken of [
      null,
      'user',
      {},
      { ...user, id: '' },
      { ...user, firstName: 5 },
      { ...user, lastName: '' },
      { ...user, phone: undefined },
      { ...user, locale: 'de' },
    ])
      expect(parseUser(broken)).toBeUndefined();
  });

  it('asks a new password for 8 characters, an uppercase letter and a special character', () => {
    expect(passwordProblem('Ab!')).toBe('tooShort');
    expect(passwordProblem('abcdefg!')).toBe('noUppercase');
    expect(passwordProblem('Abcdefgh')).toBe('noSpecial');
    // A digit or a space is not a special character.
    expect(passwordProblem('Abcdefg1')).toBe('noSpecial');
    expect(passwordProblem('Abc defgh')).toBe('noSpecial');
    expect(passwordProblem(`A!${'x'.repeat(127)}`)).toBe('tooLong');
    // Uppercase letters of any alphabet, any punctuation or symbol.
    for (const password of ['Abcdefg!', 'Árvíztűrő-1', 'Știu_parola', 'parolaȚ#12', 'Őszibarack?'])
      expect(passwordProblem(password), password).toBeNull();
  });

  it('stores a name with single spaces and an email in lowercase', () => {
    expect(cleanName('  Kovács   Ágnes ')).toBe('Kovács Ágnes');
    expect(cleanEmail('  Agnes@POD.Test ')).toBe('agnes@pod.test');
  });

  it('knows an email address when it sees one', () => {
    for (const email of ['a@b.ro', 'kovacs.agnes+pod@example.co.uk'])
      expect(isEmail(email)).toBe(true);
    for (const email of ['', 'a', 'a@b', 'a b@c.ro', '@b.ro', 'a@@b.ro', `${'a'.repeat(250)}@b.ro`])
      expect(isEmail(email)).toBe(false);
  });

  it('writes a phone number in international form', () => {
    expect(normalizePhone('')).toBe('');
    expect(normalizePhone('   ')).toBe('');
    expect(normalizePhone('+40 (740) 123-456')).toBe('+40740123456');
    expect(normalizePhone('0040 740 123 456')).toBe('+40740123456');
    expect(normalizePhone('0740.123.456')).toBe('+40740123456');
    expect(normalizePhone('+36 30 123 4567')).toBe('+36301234567');
  });

  it('refuses what is not a phone number', () => {
    for (const value of ['12345', 'call me', '+0740123456', '+40 740', '0740 123 4567 89'])
      expect(normalizePhone(value)).toBeNull();
  });
});
