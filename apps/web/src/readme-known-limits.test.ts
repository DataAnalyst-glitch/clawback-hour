// smoke-fixes R5.1, R5.2 (D144 d): the README says a case saved by an older version is not migrated, and quotes the
// message the app shows (read from the English catalog, so the two cannot differ). It claims no fix.
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { CATALOGS } from './i18n/catalogs';

const readme = readFileSync(new URL('../../../README.md', import.meta.url), 'utf8');
const section = readme.split(/^## Known limits$/m)[1]?.split(/^## /m)[0] ?? '';
const lines = section.split('\n').filter((line) => line.startsWith('- '));
const line = lines.find((item) => /not migrated/i.test(item)) ?? '';

test('smoke-fixes R5.1: Known limits has one line that says an older saved case is not migrated', () => {
  expect(section.length).toBeGreaterThan(0);
  expect(lines.filter((item) => /not migrated/i.test(item))).toHaveLength(1);
  expect(line).toMatch(/older app version/i);
});

test('smoke-fixes R5.1: that line quotes the message the app shows, taken from the English catalog', () => {
  const title = CATALOGS.en['ritual.restore.title'];
  expect(title).toBe('We could not open your saved case.');
  expect(line).toContain(`"${title ?? '\u0000'}"`);
});

test('smoke-fixes R5.2: the line is one line and makes no promise of a fix', () => {
  expect(line.includes('\n')).toBe(false);
  expect(line).not.toMatch(/\b(fixed|will be fixed|we fix|guarantee|recover)/i);
});
