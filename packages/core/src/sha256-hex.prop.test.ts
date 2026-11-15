// P1: SHA-256 matches the standard. node:crypto is a test oracle only (never imported by core source).
import { createHash } from 'node:crypto';
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { sha256Hex } from './sha256-hex';

const oracle = (input: string | Uint8Array): string =>
  createHash('sha256')
    .update(typeof input === 'string' ? Buffer.from(input, 'utf8') : input)
    .digest('hex');

describe('sha256Hex', () => {
  test('foundation R7.2: NIST vector, empty message', () => {
    expect(sha256Hex('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    expect(sha256Hex(new Uint8Array())).toBe(
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    );
  });

  test('foundation R7.2: NIST vector, "abc"', () => {
    expect(sha256Hex('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });

  test('foundation R7.2: NIST vector, 448-bit message', () => {
    expect(sha256Hex('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq')).toBe(
      '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1',
    );
  });

  test('foundation R7.2: NIST vector, one million "a"', () => {
    expect(sha256Hex('a'.repeat(1_000_000))).toBe(
      'cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0',
    );
  });

  test('foundation R7.2: for any byte array, equals the node:crypto digest', () => {
    fc.assert(
      fc.property(fc.uint8Array({ maxLength: 4096 }), (bytes) => {
        expect(sha256Hex(bytes)).toBe(oracle(bytes));
      }),
      fcConfig(),
    );
  });

  test('foundation R7.1: for any string, hashes its UTF-8 bytes like node:crypto', () => {
    fc.assert(
      fc.property(fc.string({ unit: 'binary', maxLength: 512 }), (text) => {
        expect(sha256Hex(text)).toBe(oracle(text));
      }),
      fcConfig(),
    );
  });

  test('foundation R7.1: output is always 64 lowercase hex characters', () => {
    fc.assert(
      fc.property(fc.oneof(fc.string(), fc.uint8Array()), (input) => {
        expect(sha256Hex(input)).toMatch(/^[0-9a-f]{64}$/);
      }),
      fcConfig(),
    );
  });
});
