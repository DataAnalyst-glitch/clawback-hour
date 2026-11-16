// inclusive-ui R2.1, R2.7, R2.8, R2.9, R1.7 (task 3.4): the presentational Read aloud button (design 4.5).
// Assumption: props are { state, labels: { read, stop }, onRead, onStop } with state one of
// 'idle' | 'reading' | 'no-voice' | 'unsupported' (the strings of design 4.3). The button never touches speech.
import fc from 'fast-check';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { ReadAloudButton } from './read-aloud-button';

function esc(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#x27;');
}

const noop = (): void => undefined;
const LABELS = { read: 'Read aloud', stop: 'Stop reading' } as const;

function render(
  state: 'idle' | 'reading' | 'no-voice' | 'unsupported',
  labels: { readonly read: string; readonly stop: string } = LABELS,
): string {
  return renderToStaticMarkup(
    createElement(ReadAloudButton, { state, labels, onRead: noop, onStop: noop }),
  );
}

test('inclusive-ui R2.1: idle shows one secondary button with the read label and a hidden icon', () => {
  const markup = render('idle');
  expect(markup.match(/<button\b/g)).toHaveLength(1);
  expect(markup).toContain('type="button"');
  expect(markup).toContain('button-secondary');
  expect(markup).not.toContain('button-primary');
  expect(markup).toContain('Read aloud');
  expect(markup).not.toContain('Stop reading');
  expect(markup).toMatch(/<svg[^>]*aria-hidden="true"/);
});

test('inclusive-ui R2.9: while reading the label is Stop reading, with no aria-pressed', () => {
  const markup = render('reading');
  expect(markup).toContain('Stop reading');
  expect(markup).not.toContain('Read aloud');
  expect(markup).not.toContain('aria-pressed');
  expect(markup).toMatch(/<svg[^>]*aria-hidden="true"/);
});

test('inclusive-ui R2.7: when the phone cannot read aloud the button is hidden', () => {
  const markup = render('unsupported');
  expect(markup).not.toContain('<button');
  expect(markup).not.toContain('Read aloud');
});

test('inclusive-ui R2.1: no state renders an inline style, a form or a positive tabindex', () => {
  for (const state of ['idle', 'reading', 'no-voice', 'unsupported'] as const) {
    const markup = render(state);
    expect(markup).not.toMatch(/\sstyle=/);
    expect(markup).not.toContain('<form');
    expect(markup).not.toMatch(/tabindex="[1-9]/i);
  }
});

test('inclusive-ui R2.8: the visible label always stays beside the icon', () => {
  for (const state of ['idle', 'reading'] as const) {
    const markup = render(state);
    const text = markup.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '');
    expect(text.trim().length, state).toBeGreaterThan(0);
  }
});

test('inclusive-ui R2.1: for any label text it is escaped exactly and there is one button', () => {
  const label = fc.oneof(
    fc.string({ unit: 'binary', minLength: 1, maxLength: 40 }),
    fc.constantFrom(
      '__proto__',
      'constructor',
      '<script>x</script>',
      '$&',
      '\u{1F680}',
      '\u0C17\u0C1F\u0C4D\u0C1F\u0C3F\u0C17\u0C3E',
      'x'.repeat(100_000),
    ),
  );
  fc.assert(
    fc.property(label, label, (read, stop) => {
      const idle = render('idle', { read, stop });
      const reading = render('reading', { read, stop });
      expect(idle).toContain(esc(read));
      expect(reading).toContain(esc(stop));
      expect(idle.match(/<button\b/g)).toHaveLength(1);
      expect(reading.match(/<button\b/g)).toHaveLength(1);
      expect(idle).not.toMatch(/\sstyle=/);
    }),
    fcConfig(),
  );
}, 60_000);
