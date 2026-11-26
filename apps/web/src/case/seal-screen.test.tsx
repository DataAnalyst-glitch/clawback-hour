// hero-path R5.1 to R5.5, R6.4, R6.6 (tasks 8.1, 8.2): the seal screen as markup.
// Contract assumed (see docs/evidence/hero-path-6-8-test-contract-2026-11-16.md):
//   <SealScreen t pack helpline view checked demo onCheck onDemo onBack />   (named export of ./seal-screen)
//   view: SealView from sealView(log);  checked: true once the person tapped "Check the seal";
//   demo: TamperDemo | null from runTamperDemo (null until the demo button was tapped).
// The state (checked, demo) lives outside this file, so the markup test sets it directly.
import { appendEvent, type CaseLog, type EventDraft, type Helpline } from '@clawback/core';
import { getPack, type Pack } from '@clawback/packs';
import fc from 'fast-check';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { CATALOGS } from '../i18n/catalogs';
import { createTranslator } from '../i18n/translate';
import { SealScreen } from './seal-screen';
import { sealView, type SealView } from './seal-view';
import { runTamperDemo, type TamperDemo } from './tamper-copy';

const EN = CATALOGS.en;
const TE = CATALOGS.te;
const HELPLINE: Helpline = {
  label: 'National Cyber Crime Helpline',
  number: '1930',
  sourceUrl: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2226441',
  asOf: '2026-02-11',
};
const CANARY = 'CANARY-SEAL-7731';

const loaded = getPack('IN');
if (!loaded.ok) throw new Error('the bundled India pack did not load');
const INDIA: Pack = loaded.value;

const DRAFTS: readonly EventDraft[] = [
  { id: 'open-1', type: 'CASE_OPENED', payload: { country: 'IN', packVersion: '1.0.0' } },
  { id: 'step-tell', type: 'STEP_COMPLETED', payload: { stepId: 'tell' } },
  { id: 'fact-2', type: 'FACT_CONFIRMED', payload: { key: 'ack_ref', value: CANARY } },
];

function build(): CaseLog {
  let log: CaseLog = [];
  DRAFTS.forEach((draft, index) => {
    const next = appendEvent(log, draft, 1000 + index);
    if (!next.ok) throw new Error('fixture refused');
    log = next.value;
  });
  return log;
}

const LOG = build();
const GOOD: SealView = sealView(LOG);
const BAD: SealView = sealView(LOG.map((e, i) => (i === 2 ? { ...e, at: e.at + 1 } : e)));
const EMPTY: SealView = sealView([]);

function esc(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#x27;');
}

function render(
  view: SealView,
  over: { checked?: boolean; demo?: TamperDemo | null; locale?: 'en' | 'te' } = {},
): string {
  return renderToStaticMarkup(
    createElement(SealScreen, {
      t: createTranslator(CATALOGS, over.locale ?? 'en'),
      pack: INDIA,
      helpline: HELPLINE,
      view,
      checked: over.checked ?? false,
      demo: over.demo ?? null,
      onCheck: () => undefined,
      onDemo: () => undefined,
      onBack: () => undefined,
    }),
  );
}

function strip(html: string): string {
  return html.replace(/<[^>]*>/g, ' ');
}

function buttonTexts(markup: string): string[] {
  return [...markup.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/g)].map((m) =>
    (m[1] ?? '').replace(/<[^>]*>/g, '').trim(),
  );
}

test('hero-path R5.1: the screen shows its title, the body, the seal code label and the code', () => {
  const markup = render(GOOD);
  expect(markup).toContain(esc(EN['seal.title'] ?? ''));
  expect(markup).toContain(esc(EN['seal.body'] ?? ''));
  expect(markup).toContain(esc(EN['seal.head.label'] ?? ''));
  expect(markup).toContain(GOOD.head);
  expect(GOOD.head).toMatch(/^[0-9a-f]{64}$/);
  expect(EN['seal.body']).toBe('This code changes if anyone edits the case.');
  expect(EN['seal.head.label']).toBe('Seal code');
});

test('hero-path R5.1: the event count shows in the plain sentence', () => {
  expect(render(GOOD)).toContain(esc((EN['seal.events'] ?? '').replace('{count}', '3')));
  expect(EN['seal.events']).toBe('{count} events in this case.');
});

test('hero-path R5.1: an empty log shows the genesis code and a count of 0', () => {
  const markup = render(EMPTY);
  expect(markup).toContain('0'.repeat(64));
  expect(markup).toContain(esc((EN['seal.events'] ?? '').replace('{count}', '0')));
});

test('hero-path R5.2: before any tap there is no check result', () => {
  const markup = render(GOOD);
  expect(markup).not.toContain(esc(EN['seal.check.ok'] ?? ''));
  expect(markup).not.toContain(esc(EN['seal.check.fail'] ?? ''));
  expect(markup).not.toContain(esc(EN['seal.tamper.result'] ?? ''));
  expect(buttonTexts(markup)).toContain(esc(EN['seal.check.cta'] ?? ''));
  expect(EN['seal.check.cta']).toBe('Check the seal');
});

test('hero-path R5.2: after the check on a valid log the matching text shows and the fail text does not', () => {
  const markup = render(GOOD, { checked: true });
  expect(markup).toContain(esc(EN['seal.check.ok'] ?? ''));
  expect(markup).not.toContain(esc(EN['seal.check.fail'] ?? ''));
  expect(EN['seal.check.ok']).toBe('The seal matches. The case has not been changed.');
});

test('hero-path R5.2: after the check on a broken log the fail text and the code show, never contents', () => {
  expect(BAD.code).toBe('E-CHAIN-BROKEN');
  const markup = render(BAD, { checked: true });
  expect(markup).toContain(esc(EN['seal.check.fail'] ?? ''));
  expect(markup).toContain(esc((EN['seal.check.code'] ?? '').replace('{code}', 'E-CHAIN-BROKEN')));
  expect(markup).not.toContain(esc(EN['seal.check.ok'] ?? ''));
  expect(markup).not.toContain(CANARY);
  expect(EN['seal.check.fail']).toBe(
    'The seal does not match. Keep what you have and start a new case if needed.',
  );
  expect(EN['seal.check.code']).toBe('Code: {code}');
});

test('hero-path R5.2: no state of the screen ever puts event contents in the markup', () => {
  const demo = runTamperDemo(LOG);
  for (const view of [GOOD, BAD, EMPTY]) {
    for (const checked of [false, true]) {
      for (const d of [null, demo])
        expect(render(view, { checked, demo: d })).not.toContain(CANARY);
    }
  }
});

test('hero-path R5.3: with events there is a demo button; after it, the copy fails and the original is fine', () => {
  const idle = render(GOOD);
  expect(buttonTexts(idle)).toContain(esc(EN['seal.tamper.cta'] ?? ''));
  expect(EN['seal.tamper.cta']).toBe('Try to change the case (demo)');
  expect(idle).not.toContain(esc(EN['seal.tamper.result'] ?? ''));
  const after = render(GOOD, { demo: runTamperDemo(LOG) });
  expect(after).toContain(esc(EN['seal.tamper.result'] ?? ''));
  expect(after).toContain(esc(EN['seal.tamper.original'] ?? ''));
  expect(EN['seal.tamper.result']).toBe(
    'We changed a copy. The seal check on the copy fails, as it should. Your real case is untouched.',
  );
  expect(EN['seal.tamper.original']).toBe('Your real case still checks out.');
});

test('hero-path R5.3: the seal code on screen is the same before and after the demo', () => {
  const after = render(GOOD, { demo: runTamperDemo(LOG) });
  expect(after).toContain(GOOD.head);
  expect(render(GOOD)).toContain(GOOD.head);
});

test('hero-path R5.3: an empty log has no demo button and says there is nothing to change yet', () => {
  for (const demo of [null, runTamperDemo([])]) {
    const markup = render(EMPTY, { demo });
    expect(buttonTexts(markup)).not.toContain(esc(EN['seal.tamper.cta'] ?? ''));
    expect(markup).toContain(esc(EN['seal.tamper.empty'] ?? ''));
  }
  expect(EN['seal.tamper.empty']).toBe('There is nothing to change yet.');
});

test('hero-path R5.5: the seal screens use no "safe" and none of the spooky words', () => {
  const states = [
    render(GOOD),
    render(GOOD, { checked: true, demo: runTamperDemo(LOG) }),
    render(BAD, { checked: true }),
    render(EMPTY),
  ];
  for (const markup of states) {
    const text = strip(markup);
    expect(text).not.toMatch(/\bsafe\b/i);
    expect(text).not.toMatch(
      /\b(demon|ghost|spirit|seance|haunted|curse|witch|grave|tomb|dead|death)\b/i,
    );
  }
});

test('hero-path R6.4: the helpline bar, "Cannot call? Report online" and Read aloud are on the screen', () => {
  const markup = render(GOOD);
  expect(markup.split('data-testid="helpline"').length - 1).toBe(1);
  expect(markup).toContain('href="tel:1930"');
  expect(markup).toContain(esc(EN['help.noCall.title'] ?? ''));
  expect(markup).toContain(esc(EN['read.button'] ?? ''));
  expect(markup.split('button-primary').length - 1).toBeLessThanOrEqual(1);
});

test('hero-path R6.4: there is a way back to the case card', () => {
  expect(buttonTexts(render(GOOD))).toContain(esc(EN['card.back'] ?? ''));
});

test('hero-path R6.5 R6.6: no h1, no main, no form, no inline style, no script', () => {
  const markup = render(GOOD, { checked: true, demo: runTamperDemo(LOG) });
  expect(markup).not.toContain('<h1');
  expect(markup).not.toContain('<main');
  expect(markup).not.toContain('<form');
  expect(markup).not.toMatch(/\sstyle=/);
  expect(markup).not.toMatch(/<script/i);
});

test('hero-path R5.1: in Telugu the screen shows the Telugu title and keeps the seal code and the helpline', () => {
  const markup = render(GOOD, { locale: 'te' });
  expect(TE['seal.title']).toBeDefined();
  expect(markup).toContain(esc(TE['seal.title'] ?? ''));
  expect(markup).toContain(GOOD.head);
  expect(markup).toContain('href="tel:1930"');
});

test('hero-path R5.2: the seal screen never promises a result', () => {
  const markup = strip(render(GOOD, { checked: true }));
  expect(markup).not.toMatch(/guarantee|money back|you must/i);
});

// seal-crack task 4 (R1.1, R1.3, R1.4, R9.1): the broken mark on the seal screen. The sound tests (effects) are in
// seal-screen.sound.test.tsx, because they need the stand-in renderer.
function hasCrack(markup: string): boolean {
  return /class="[^"]*\bseal-crack\b/.test(markup);
}
function hasStamp(markup: string): boolean {
  return /class="[^"]*\bseal-broken-stamp\b/.test(markup);
}

test('seal-crack R1.1: a failed check shows one crack and the stamp', () => {
  expect(BAD.code).toBe('E-CHAIN-BROKEN');
  const markup = render(BAD, { checked: true });
  expect(markup.match(/class="[^"]*\bseal-crack\b/g)).toHaveLength(1);
  expect(markup.match(/class="[^"]*\bseal-broken-stamp\b/g)).toHaveLength(1);
  expect(markup).toContain(esc(EN['seal.broken.stamp'] ?? ''));
});

test('seal-crack R1.3: a passing check shows neither the crack nor the stamp', () => {
  for (const view of [GOOD, EMPTY]) {
    const markup = render(view, { checked: true });
    expect(hasCrack(markup)).toBe(false);
    expect(hasStamp(markup)).toBe(false);
    expect(markup).not.toContain(esc(EN['seal.broken.stamp'] ?? ''));
  }
});

test('seal-crack R1.1: before the person taps check, a broken log shows no mark', () => {
  const markup = render(BAD, { checked: false });
  expect(hasCrack(markup)).toBe(false);
  expect(hasStamp(markup)).toBe(false);
});

test('seal-crack R1.4: the mark holds no event contents in any state, in English or Telugu', () => {
  for (const locale of ['en', 'te'] as const) {
    for (const view of [GOOD, BAD, EMPTY]) {
      for (const checked of [false, true]) {
        const markup = render(view, { checked, locale });
        expect(markup).not.toContain(CANARY);
        const mark =
          /<div class="seal-mark"[\s\S]*?<div role="status"[^>]*>[\s\S]*?<\/div>/.exec(
            markup,
          )?.[0] ?? '';
        expect(mark).not.toContain(CANARY);
      }
    }
  }
});

test('seal-crack R1.1: in Telugu the stamp and the announcement are the Telugu strings', () => {
  const markup = render(BAD, { checked: true, locale: 'te' });
  expect(TE['seal.broken.stamp']).toBeDefined();
  expect(markup).toContain(esc(TE['seal.broken.stamp'] ?? ''));
  expect(markup).toContain(esc(TE['seal.broken.announce'] ?? ''));
});

test('seal-crack R1.3: the mark follows the check result alone (Property 1 on the screen)', () => {
  fc.assert(
    fc.property(
      fc.integer({ min: 0, max: DRAFTS.length - 1 }),
      fc.boolean(),
      fc.boolean(),
      (index, tamper, checked) => {
        const log = tamper ? LOG.map((e, i) => (i === index ? { ...e, at: e.at + 1 } : e)) : LOG;
        const view = sealView(log);
        const markup = render(view, { checked });
        const expected = checked && view.code !== 'OK';
        expect(hasCrack(markup)).toBe(expected);
        expect(hasStamp(markup)).toBe(expected);
        expect(markup).not.toContain(CANARY);
      },
    ),
    fcConfig(),
  );
});
