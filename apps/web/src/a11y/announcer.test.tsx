// inclusive-ui R3.6 (task 6.1): one polite live region in the shell (design 7).
// Assumptions, reported to the owner: ./announcer exports AnnouncerProvider({ children }) and
// useAnnounce(): (text: string) => void. Static markup only (no DOM library in this project), so the text change on a
// screen change is checked in e2e/inclusive.spec.ts.
import { Notice } from '@clawback/ui-kit';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { App } from '../app';
import { AnnouncerProvider, useAnnounce } from './announcer';

function count(markup: string, pattern: RegExp): number {
  return markup.match(pattern)?.length ?? 0;
}

function regions(markup: string): string[] {
  return [...markup.matchAll(/<[a-z]+\b[^>]*role="status"[^>]*>/g)].map((m) => m[0]);
}

test('inclusive-ui R3.6: the provider renders exactly one polite status region and its children', () => {
  const markup = renderToStaticMarkup(
    createElement(AnnouncerProvider, null, createElement('p', null, 'child text')),
  );
  const found = regions(markup);
  expect(found).toHaveLength(1);
  expect(found[0]).toContain('aria-live="polite"');
  expect(found[0]).toContain('visually-hidden');
  expect(markup).toContain('<p>child text</p>');
});

test('inclusive-ui R3.6: the region is in the accessibility tree: not hidden and not display none', () => {
  const tag =
    regions(renderToStaticMarkup(createElement(AnnouncerProvider, null)))[0] ?? '<missing>';
  expect(tag).not.toMatch(/\shidden(=|\s|>)/);
  expect(tag).not.toContain('aria-hidden="true"');
  expect(tag).not.toMatch(/\sstyle=/);
});

test('inclusive-ui R3.6: the region starts empty, so nothing is read on page load', () => {
  const markup = renderToStaticMarkup(createElement(AnnouncerProvider, null));
  expect(markup).toMatch(/role="status"[^>]*><\/[a-z]+>/);
});

test('inclusive-ui R3.6: useAnnounce gives a function inside the provider and rendering announces nothing', () => {
  let kind = '';
  function Probe() {
    kind = typeof useAnnounce();
    return null;
  }
  const markup = renderToStaticMarkup(createElement(AnnouncerProvider, null, createElement(Probe)));
  expect(kind).toBe('function');
  expect(markup).toMatch(/role="status"[^>]*><\/[a-z]+>/);
});

// Owner note: design 7 says Notice uses role="alert", but the existing hero-path notice.test.tsx requires
// role="status" on Notice. That test is not edited here. These tests therefore count only the live region itself
// (role="status" together with an explicit aria-live="polite") and leave the Notice role to the owner.
function liveRegions(markup: string): string[] {
  return regions(markup).filter((tag) => tag.includes('aria-live="polite"'));
}

test('inclusive-ui R3.6: a Notice text is never inside the announcer region (not in both)', () => {
  const markup = renderToStaticMarkup(
    createElement(AnnouncerProvider, null, createElement(Notice, null, 'Error text')),
  );
  expect(liveRegions(markup)).toHaveLength(1);
  const inside = /aria-live="polite"[^>]*>([\s\S]*?)<\/div>/.exec(markup)?.[1] ?? '';
  expect(inside).not.toContain('Error text');
  expect(count(markup, />Error text</g)).toBe(1);
});

test('inclusive-ui R3.6: the whole shell has exactly one polite live region', () => {
  const markup = renderToStaticMarkup(createElement(App));
  expect(liveRegions(markup)).toHaveLength(1);
  expect(count(markup, /aria-live="polite"/g)).toBe(1);
  expect(count(markup, /aria-live="assertive"/g)).toBe(0);
});
