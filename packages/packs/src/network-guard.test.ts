import { describe, expect, test } from 'vitest';

describe('network guard (packs project)', () => {
  test('foundation R2.3: fetch fails with GATE-NET', async () => {
    await expect(fetch('http://127.0.0.1:9/')).rejects.toThrow('GATE-NET');
  });
});
