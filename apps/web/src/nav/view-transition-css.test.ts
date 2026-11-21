// ui-final-polish task 1.7 (R8.2): view-transition.css has a prefers-reduced-motion: reduce block that turns the
// view-transition animations off (design C8). Expected RED until task 3.6 (the file does not exist yet).
// **Validates: Requirements 8.2**
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

const CSS = readFileSync(fileURLToPath(new URL('./view-transition.css', import.meta.url)), 'utf8');

/** The text inside the braces of the first `@media` block whose query matches, found by counting braces. */
function mediaBlock(css: string, query: RegExp): string | null {
  const head = new RegExp(`@media[^{]*${query.source}[^{]*\\{`).exec(css);
  if (head === null) return null;
  let depth = 1;
  let i = head.index + head[0].length;
  const start = i;
  while (i < css.length && depth > 0) {
    if (css[i] === '{') depth += 1;
    if (css[i] === '}') depth -= 1;
    i += 1;
  }
  return depth === 0 ? css.slice(start, i - 1) : null;
}

test('ui-final-polish R8.2: the CSS has a prefers-reduced-motion: reduce block', () => {
  expect(mediaBlock(CSS, /prefers-reduced-motion:\s*reduce/)).not.toBeNull();
});

test('ui-final-polish R8.2: inside that block the view-transition pseudo-elements get animation: none', () => {
  const block = mediaBlock(CSS, /prefers-reduced-motion:\s*reduce/) ?? '';
  expect(block).toMatch(/::view-transition/);
  expect(block).toMatch(/animation:\s*none/);
});

test('ui-final-polish R8.1: outside the reduced-motion block the transition is short (150ms)', () => {
  expect(CSS).toMatch(/animation-duration:\s*150ms/);
});

test('ui-final-polish R4.1: the file uses no raw colour', () => {
  expect(CSS).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
});
