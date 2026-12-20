import { describe, expect, it } from 'vitest';
import { PasswordService } from '../src/services/PasswordService.ts';
import { TEST_PASSWORD_COST } from './helpers.ts';

describe('PasswordService', () => {
  const passwords = new PasswordService(TEST_PASSWORD_COST);

  it('stores a salted hash with its parameters, never the password', async () => {
    const hash = await passwords.hash('árvíztűrő tükörfúrógép');
    expect(hash).toMatch(/^scrypt\$10\$8\$1\$[\w-]{22}\$[\w-]{86}$/);
    expect(hash).not.toContain('árvíztűrő');
  });

  it('gives a different hash each time, and verifies each of them', async () => {
    const first = await passwords.hash('same password');
    const second = await passwords.hash('same password');
    expect(first).not.toBe(second);
    expect(await passwords.verify('same password', first)).toBe(true);
    expect(await passwords.verify('same password', second)).toBe(true);
  });

  it('rejects a wrong password, including one that differs only in case', async () => {
    const hash = await passwords.hash('Correct Horse');
    expect(await passwords.verify('correct horse', hash)).toBe(false);
    expect(await passwords.verify('', hash)).toBe(false);
  });

  it('treats the same characters typed in composed and decomposed form as one password', async () => {
    const hash = await passwords.hash('pa\u0219aport\u0103');
    expect(await passwords.verify('pas\u0326aporta\u0306', hash)).toBe(true);
  });

  it('verifies a hash made with another cost', async () => {
    const cheaper = await new PasswordService(8).hash('older hash');
    expect(await passwords.verify('older hash', cheaper)).toBe(true);
  });

  it('matches nothing against a malformed hash', async () => {
    for (const stored of ['', 'plain', 'bcrypt$10$8$1$c2FsdA$a2V5', 'scrypt$99$8$1$c2FsdA$a2V5'])
      expect(await passwords.verify('anything', stored)).toBe(false);
  });

  it('the decoy check never matches', async () => {
    expect(await passwords.verifyDecoy('decoy-password-that-matches-no-account')).toBe(false);
  });
});
