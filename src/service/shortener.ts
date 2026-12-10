import crypto from 'crypto';

const BASE62_ALPHABET =
  '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const BASE62_RADIX = 62n;
// Largest multiple of 62 <= 256 (62 * 4 = 248) to prevent modulo bias
const MAX_UNBIASED_BYTE = 248;

export function encodeBase62(n: bigint | number): string {
  let num = typeof n === 'number' ? BigInt(n) : n;
  if (num < 0n) {
    throw new Error('Cannot encode negative number');
  }
  if (num === 0n) {
    return BASE62_ALPHABET[0];
  }

  let result = '';
  while (num > 0n) {
    const rem = Number(num % BASE62_RADIX);
    result = BASE62_ALPHABET[rem] + result;
    num = num / BASE62_RADIX;
  }
  return result;
}

export function decodeBase62(s: string): bigint {
  if (!s) {
    throw new Error('Empty base62 string');
  }

  let result = 0n;
  for (let i = 0; i < s.length; i++) {
    const idx = BASE62_ALPHABET.indexOf(s[i]);
    if (idx < 0) {
      throw new Error(`Invalid base62 character "${s[i]}"`);
    }
    result = result * BASE62_RADIX + BigInt(idx);
  }
  return result;
}

export function generateRandomCode(length: number): string {
  if (length <= 0) {
    throw new Error('Short code length must be positive');
  }

  let out = '';
  while (out.length < length) {
    const buf = crypto.randomBytes(length * 2);
    for (let i = 0; i < buf.length && out.length < length; i++) {
      const b = buf[i];
      if (b >= MAX_UNBIASED_BYTE) {
        continue;
      }
      out += BASE62_ALPHABET[b % 62];
    }
  }
  return out;
}
