// P24: listInitialJs follows the entry and its static imports only, once each (foundation R17.2).
// Expected sets are computed here by a plain "walk until nothing new" loop over generated graphs.
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../test/fc';
import { listInitialJs } from './initial-js.mjs';

interface Chunk {
  file: string;
  isEntry?: boolean;
  isDynamicEntry?: boolean;
  imports?: string[];
  dynamicImports?: string[];
  css?: string[];
}
type Manifest = Record<string, Chunk>;

/** A random chunk graph. Cycles and shared imports are allowed. Node 0 is the only entry. */
const graphArb = fc
  .integer({ min: 1, max: 9 })
  .chain((n) =>
    fc.tuple(
      fc.constant(n),
      fc.array(fc.array(fc.nat({ max: n - 1 }), { maxLength: 4 }), { minLength: n, maxLength: n }),
      fc.array(fc.array(fc.nat({ max: n - 1 }), { maxLength: 3 }), { minLength: n, maxLength: n }),
    ),
  )
  .map(([n, statics, dynamics]) => {
    const manifest: Manifest = {};
    for (let i = 0; i < n; i += 1) {
      manifest[`src/m${String(i)}.ts`] = {
        file: `assets/m${String(i)}-hash${String(i)}.js`,
        ...(i === 0 ? { isEntry: true } : {}),
        imports: (statics[i] ?? []).map((k) => `src/m${String(k)}.ts`),
        dynamicImports: (dynamics[i] ?? []).map((k) => `src/m${String(k)}.ts`),
        css: [`assets/m${String(i)}.css`],
      };
    }
    return { manifest, statics, n };
  });

describe('listInitialJs (P24)', () => {
  test('foundation R17.2: returns the entry and its static imports, each once, never dynamic ones', () => {
    fc.assert(
      fc.property(graphArb, ({ manifest, statics, n }) => {
        const reached = new Set<number>([0]);
        let grew = true;
        while (grew) {
          grew = false;
          for (const i of [...reached]) {
            for (const k of statics[i] ?? []) {
              if (!reached.has(k)) {
                reached.add(k);
                grew = true;
              }
            }
          }
        }
        const expected = [...reached].map((i) => `assets/m${String(i)}-hash${String(i)}.js`).sort();
        const got = listInitialJs(manifest);
        expect([...got].sort()).toEqual(expected);
        expect(new Set(got).size).toBe(got.length);
        expect(got.every((f) => f.endsWith('.js'))).toBe(true);
        expect(n).toBeGreaterThan(0);
      }),
      fcConfig(),
    );
  });

  test('foundation R17.2: a chunk reached only by a dynamic import is left out', () => {
    const manifest: Manifest = {
      'index.html': {
        file: 'assets/index-a.js',
        isEntry: true,
        imports: ['src/shared.ts'],
        dynamicImports: ['src/lazy.ts'],
      },
      'src/shared.ts': { file: 'assets/shared-b.js' },
      'src/lazy.ts': { file: 'assets/lazy-c.js', isDynamicEntry: true },
    };
    expect(listInitialJs(manifest).sort()).toEqual(['assets/index-a.js', 'assets/shared-b.js']);
  });

  test('foundation R17.4: a manifest with no entry gives an empty list; a broken reference throws', () => {
    expect(listInitialJs({})).toEqual([]);
    expect(listInitialJs({ 'src/a.ts': { file: 'assets/a.js' } })).toEqual([]);
    expect(() =>
      listInitialJs({
        'index.html': { file: 'assets/a.js', isEntry: true, imports: ['src/missing.ts'] },
      }),
    ).toThrow();
  });
});
