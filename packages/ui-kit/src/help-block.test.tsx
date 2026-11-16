// inclusive-ui R4.2 to R4.6, R2.8, R7.3 (task 5.3): the presentational HelpBlock (design 6).
// Assumption about props (design says only "presentational"), reported to the owner:
//   { title, reportLabel, report: { url, sourceUrl, sourceLabel, checked } | null, message, hint,
//     actionKind: 'share' | 'copy', actionLabel, onAction, failed?: string }
// `failed` is the copy-failed text shown as plain text next to the message when copy failed.
import fc from 'fast-check';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { HelpBlock } from './help-block';

function esc(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#x27;');
}

const REPORT = {
  url: 'https://cybercrime.gov.in',
  sourceUrl: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2226441',
  sourceLabel: 'Official source',
  checked: 'Checked 11 Feb 2026',
} as const;

const MESSAGE =
  'I think I was targeted by a scam. I cannot call right now. Please call 1930 for me.';

function render(
  options: {
    readonly report?: typeof REPORT | null;
    readonly message?: string;
    readonly actionKind?: 'share' | 'copy';
    readonly failed?: string;
    readonly title?: string;
  } = {},
): string {
  const base = {
    title: options.title ?? 'Cannot call? Report online',
    reportLabel: 'Report online',
    report: options.report === undefined ? REPORT : options.report,
    message: options.message ?? MESSAGE,
    hint: 'You send it yourself. We never send it for you.',
    actionKind: options.actionKind ?? 'share',
    actionLabel: options.actionKind === 'copy' ? 'Copy this message' : 'Share this message',
    onAction: () => undefined,
  };
  return renderToStaticMarkup(
    createElement(
      HelpBlock,
      options.failed === undefined ? base : { ...base, failed: options.failed },
    ),
  );
}

test('inclusive-ui R4.1: the block is a section with the title as a heading', () => {
  const markup = render();
  expect(markup).toMatch(/^<section\b/);
  expect(markup).toMatch(/<h[2-4][^>]*>Cannot call\? Report online<\/h[2-4]>/);
});

test('inclusive-ui R4.2: the report-online link opens the pack portal, with its source link and date', () => {
  const markup = render();
  expect(markup).toContain(`href="${REPORT.url}"`);
  expect(markup).toContain(`href="${REPORT.sourceUrl}"`);
  expect(markup).toContain(REPORT.sourceLabel);
  expect(markup).toContain(REPORT.checked);
  expect(markup).toContain('Report online</a>');
});

test('inclusive-ui R2.8: the report-online link and the action have hidden icons beside the label', () => {
  const markup = render();
  const link =
    /<a\b[^>]*href="https:\/\/cybercrime\.gov\.in"[^>]*>[\s\S]*?<\/a>/.exec(markup)?.[0] ?? '';
  expect(link).toMatch(/<svg[^>]*aria-hidden="true"/);
  const button = /<button\b[\s\S]*?<\/button>/.exec(markup)?.[0] ?? '';
  expect(button).toMatch(/<svg[^>]*aria-hidden="true"/);
  expect(button).toContain('Share this message');
});

test('inclusive-ui R4.3: with no verified portal the link is not rendered, the message and action stay', () => {
  const markup = render({ report: null });
  expect(markup).not.toContain('cybercrime.gov.in');
  expect(markup).not.toContain('href=');
  expect(markup).not.toContain('Report online</a>');
  expect(markup).toContain(esc(MESSAGE));
  expect(markup.match(/<button\b/g)).toHaveLength(1);
});

test('inclusive-ui R4.4: the message is read-only plain text, not a field', () => {
  const markup = render();
  expect(markup).toContain(`<p`);
  expect(markup).toContain(esc(MESSAGE));
  expect(markup).not.toMatch(/<(input|textarea|select|form)\b/);
  expect(markup).not.toMatch(/contenteditable/i);
});

test('inclusive-ui R4.5: Share and Copy are different actions with their own label and icon', () => {
  const share = render({ actionKind: 'share' });
  const copy = render({ actionKind: 'copy' });
  expect(share).toContain('Share this message');
  expect(share).not.toContain('Copy this message');
  expect(copy).toContain('Copy this message');
  expect(copy).not.toContain('Share this message');
  const icon = (m: string): string => /<button\b[\s\S]*?(<svg[\s\S]*?<\/svg>)/.exec(m)?.[1] ?? '';
  expect(icon(share)).not.toBe('');
  expect(icon(share)).not.toBe(icon(copy));
});

test('inclusive-ui R4.5: when copy failed the failure text is shown as plain text beside the message', () => {
  const text = 'Could not copy. Select the message and copy it yourself.';
  const markup = render({ actionKind: 'copy', failed: text });
  expect(markup).toContain(esc(text));
  expect(markup).toContain(esc(MESSAGE));
  expect(render({ actionKind: 'copy' })).not.toContain(esc(text));
});

test('inclusive-ui R4.6: the block holds nothing that sends or calls: one button, no tel or sms link', () => {
  const markup = render();
  expect(markup.match(/<button\b/g)).toHaveLength(1);
  expect(markup).not.toMatch(/href="(tel|sms|mailto|whatsapp|https:\/\/wa\.me)/i);
});

test('inclusive-ui R7.3: no inline style, no inner HTML hook and no script', () => {
  const markup = render();
  expect(markup).not.toMatch(/\sstyle=/);
  expect(markup).not.toContain('dangerouslySetInnerHTML');
  expect(markup).not.toMatch(/<script/i);
});

test('inclusive-ui R4.4: for any message text it is escaped exactly and never becomes markup', () => {
  const text = fc.oneof(
    fc.string({ unit: 'binary', minLength: 1, maxLength: 60 }),
    fc.constantFrom(
      '<script>alert(1)</script>',
      '__proto__',
      'constructor',
      '$& $1',
      '\u{1F680} \u0C24\u0C46\u0C32\u0C41\u0C17\u0C41',
      'z'.repeat(100_000),
    ),
  );
  fc.assert(
    fc.property(text, (message) => {
      const markup = render({ message });
      expect(markup).toContain(esc(message));
      expect(markup).not.toMatch(/<script/i);
      expect(markup).not.toMatch(/\sstyle=/);
    }),
    fcConfig(),
  );
}, 60_000);
