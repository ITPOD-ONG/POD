import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

// Password hashing with scrypt from Node's own crypto module (no dependency). A stored hash carries its parameters,
// "scrypt$<log2 N>$<r>$<p>$<salt>$<key>", so the cost can be raised later without invalidating older hashes.

/** N = 2^17, r = 8, p = 1: the OWASP recommendation for scrypt (about 128 MB and a tenth of a second per hash). */
export const DEFAULT_PASSWORD_COST = 17;
const BLOCK_SIZE = 8;
const PARALLELISM = 1;
const SALT_BYTES = 16;
const KEY_BYTES = 64;
const MAX_COST = 20;

function derive(
  password: string,
  salt: Buffer,
  cost: number,
  blockSize: number,
  parallelism: number,
  length: number,
): Promise<Buffer> {
  const N = 2 ** cost;
  return new Promise((resolve, reject) => {
    scrypt(
      // The same password typed on two keyboards must give the same bytes.
      password.normalize('NFKC'),
      salt,
      length,
      { N, r: blockSize, p: parallelism, maxmem: 256 * N * blockSize },
      (error, key) => {
        if (error) reject(error);
        else resolve(key);
      },
    );
  });
}

export class PasswordService {
  readonly #cost: number;
  #decoy: Promise<string> | undefined;

  /** `cost` is log2 of scrypt's N; tests pass a small one. */
  constructor(cost = DEFAULT_PASSWORD_COST) {
    this.#cost = cost;
  }

  async hash(password: string): Promise<string> {
    const salt = randomBytes(SALT_BYTES);
    const key = await derive(password, salt, this.#cost, BLOCK_SIZE, PARALLELISM, KEY_BYTES);
    return [
      'scrypt',
      this.#cost,
      BLOCK_SIZE,
      PARALLELISM,
      salt.toString('base64url'),
      key.toString('base64url'),
    ].join('$');
  }

  /** Whether `password` matches `stored`. A malformed hash matches nothing. */
  async verify(password: string, stored: string): Promise<boolean> {
    const [scheme, cost, blockSize, parallelism, salt, key] = stored.split('$');
    if (scheme !== 'scrypt' || !salt || !key) return false;
    const n = Number(cost),
      r = Number(blockSize),
      p = Number(parallelism);
    if (!Number.isInteger(n) || n < 1 || n > MAX_COST) return false;
    if (!Number.isInteger(r) || r < 1 || r > 32 || !Number.isInteger(p) || p < 1 || p > 16)
      return false;
    const expected = Buffer.from(key, 'base64url');
    if (expected.length === 0) return false;
    const actual = await derive(password, Buffer.from(salt, 'base64url'), n, r, p, expected.length);
    return timingSafeEqual(actual, expected);
  }

  /**
   * Spends the time of a real check when there is no account to check against, so the response time does not tell
   * whether an email address is registered. Always false.
   */
  async verifyDecoy(password: string): Promise<false> {
    this.#decoy ??= this.hash('decoy-password-that-matches-no-account');
    await this.verify(password, await this.#decoy);
    return false;
  }
}
