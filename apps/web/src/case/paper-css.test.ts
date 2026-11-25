// ui-final-polish R6.1, R6.3, R6.4 (task 1.6): the rules in paper.css, read as text.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

const HERE = dirname(fileURLToPath(import.meta.url));
const CSS = readFileSync(join(HERE, 'paper.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

/** The text between the braces that follow the opening brace at `open`. */
function blockAt(text: string, open: number): string {
  let depth = 0;
  for (let i = open; i < text.length; i += 1) {
    if (text[i] === '{') depth += 1;
    if (text[i] === '}') {
      depth -= 1;
      if (depth === 0) return text.slice(open + 1, i);
    }
  }
  return text.slice(open + 1);
}

function printBlock(): string {
  const at = CSS.search(/@media\s+print\s*\{/);
  return at < 0 ? '' : blockAt(CSS, CSS.indexOf('{', at));
}

/** Declarations of every top-level rule whose selector list names `selector` exactly (not inside @media). */
function ruleBodies(text: string, selector: string): string[] {
  const bodies: string[] = [];
  const re = /([^{}]+)\{/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const names = (m[1] ?? '').split(',').map((s) => s.trim());
    if (names.includes(selector)) bodies.push(blockAt(text, m.index + m[0].length - 1));
  }
  return bodies;
}

const WITHOUT_PRINT = CSS.replace(printBlock(), '');

test('ui-final-polish R6.1: paper.css has a .paper rule', () => {
  expect(ruleBodies(WITHOUT_PRINT, '.paper').length).toBeGreaterThanOrEqual(1);
});

test('ui-final-polish R6.3: paper.css has no raw hex colour', () => {
  expect(CSS).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
});

/** `text` with every block whose prelude matches `prelude` removed (prelude and braces included). */
function stripBlocks(text: string, prelude: RegExp): string {
  let out = text;
  for (;;) {
    const re = new RegExp(prelude.source, 'g');
    let found = false;
    let m: RegExpExecArray | null;
    while ((m = re.exec(out)) !== null) {
      const open = out.indexOf('{', m.index);
      if (open < 0) break;
      const end = open + blockAt(out, open).length + 2;
      out = out.slice(0, m.index) + out.slice(end);
      found = true;
      break;
    }
    if (!found) return out;
  }
}

// Narrowed with the owner's approval (25 Nov 2026) and D143 (seal-crack): animation and @keyframes
// are allowed only inside .seal-broken-stamp, .seal-crack, @keyframes seal-stamp and the
// prefers-reduced-motion rule. Everything else must stay free of them.
const OUTSIDE_SEAL_CRACK = [
  /@media\s*\(\s*prefers-reduced-motion[^{]*\)\s*\{/,
  /@keyframes\s+seal-stamp\s*\{/,
  /\.seal-broken-stamp\s*\{/,
  /\.seal-crack\s*\{/,
].reduce((text, re) => stripBlocks(text, re), CSS);

test('ui-final-polish R6.3: paper.css has no url( and no animation outside the seal-crack rules (owner approval 25 Nov 2026, D143)', () => {
  expect(CSS).not.toMatch(/url\s*\(/i);
  expect(OUTSIDE_SEAL_CRACK).not.toMatch(/animation|@keyframes/i);
});

test('ui-final-polish R6.2: the .seal-stamp rule has a double border and no text-transform', () => {
  const bodies = ruleBodies(WITHOUT_PRINT, '.seal-stamp');
  expect(bodies.length).toBeGreaterThanOrEqual(1);
  const all = bodies.join(';');
  expect(all).toMatch(/border(-style)?\s*:[^;]*\bdouble\b/);
  expect(all).not.toMatch(/text-transform/i);
});

test('ui-final-polish R6.4: an @media print block hides .top-bar, .helpline and .button', () => {
  const block = printBlock();
  expect(block).not.toBe('');
  const hiding = [...block.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) =>
    /display\s*:\s*none/.test(m[2] ?? ''),
  );
  const hidden = hiding.flatMap((m) => (m[1] ?? '').split(',').map((s) => s.trim()));
  for (const selector of ['.top-bar', '.helpline', '.button']) expect(hidden).toContain(selector);
});

test('ui-final-polish R6.4: the print stamp uses border-color and not background', () => {
  const bodies = ruleBodies(printBlock(), '.seal-stamp');
  expect(bodies.length).toBeGreaterThanOrEqual(1);
  const all = bodies.join(';');
  expect(all).toMatch(/border-color\s*:/);
  expect(all).not.toMatch(/background/i);
});
