import net from 'node:net';
import { describe, expect, test } from 'vitest';

// Node has no XMLHttpRequest type; the guard installs one, so reach it through a narrow cast.
const g = globalThis as unknown as { XMLHttpRequest: new () => unknown };

describe('network guard (core project)', () => {
  test('foundation R2.3: fetch fails with GATE-NET', async () => {
    await expect(fetch('http://127.0.0.1:9/')).rejects.toThrow('GATE-NET');
  });

  test('foundation R2.3: XMLHttpRequest fails with GATE-NET', () => {
    expect(() => new g.XMLHttpRequest()).toThrow('GATE-NET');
  });

  test('foundation R2.3: WebSocket fails with GATE-NET', () => {
    expect(() => new WebSocket('ws://127.0.0.1:9/')).toThrow('GATE-NET');
  });

  test('foundation R2.3: socket connect fails with GATE-NET', () => {
    expect(() => net.connect(9, '127.0.0.1')).toThrow('GATE-NET');
  });
});
