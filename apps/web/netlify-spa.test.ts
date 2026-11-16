// judge-board R1.7: the Netlify config answers any path that is not a file with /index.html (status 200), so a
// reload on /judge works. The rule must not be forced, so real files such as /sw.js and /icons/* still win.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

const TOML = readFileSync(fileURLToPath(new URL('../../netlify.toml', import.meta.url)), 'utf8');

/** Each [[redirects]] table as its own text block (comments removed). */
function redirectBlocks(text: string): string[] {
  const clean = text.replace(/^\s*#.*$/gm, '');
  return clean
    .split(/^\s*\[\[redirects\]\]\s*$/m)
    .slice(1)
    .map((part) => part.split(/^\s*\[/m)[0] ?? '');
}

function value(block: string, key: string): string | null {
  const match = new RegExp(`^\\s*${key}\\s*=\\s*(.+?)\\s*$`, 'm').exec(block);
  const raw = match === null ? null : (match[1] ?? null);
  return raw === null ? null : raw.replace(/^["']|["']$/g, '');
}

test('judge-board R1.7: netlify.toml has a [[redirects]] table', () => {
  expect(redirectBlocks(TOML).length).toBeGreaterThan(0);
});

test('judge-board R1.7: one redirect sends "/*" to "/index.html" with status 200', () => {
  const found = redirectBlocks(TOML).filter(
    (b) => value(b, 'from') === '/*' && value(b, 'to') === '/index.html',
  );
  expect(found).toHaveLength(1);
  expect(value(found[0] ?? '', 'status')).toBe('200');
});

test('judge-board R1.7: the fallback redirect is not forced', () => {
  const found = redirectBlocks(TOML).filter((b) => value(b, 'from') === '/*');
  expect(found.length).toBeGreaterThan(0);
  for (const block of found) {
    const force = value(block, 'force');
    expect(force === null || force === 'false').toBe(true);
  }
});
