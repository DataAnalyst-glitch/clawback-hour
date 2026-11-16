// hero-path R6.6 (task 4.1): the ui-kit index exports the four components by name and has no default export.
import { expect, test } from 'vitest';
import * as kit from './index';

test('hero-path R6.6: the index exports Button, Card, Notice and Field as functions', () => {
  expect(typeof kit.Button).toBe('function');
  expect(typeof kit.Card).toBe('function');
  expect(typeof kit.Notice).toBe('function');
  expect(typeof kit.Field).toBe('function');
});

test('hero-path R6.6: the index has no default export', () => {
  expect(Object.keys(kit)).not.toContain('default');
});

test('hero-path R6.6: the index exports exactly the four components', () => {
  expect(Object.keys(kit).sort()).toEqual(['Button', 'Card', 'Field', 'Notice']);
});
