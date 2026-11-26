// seal-crack R1.2, R1.3, R6.2, R9.1 (task 5): the Judge_Seal shows the broken mark only after the person taps the
// check and the changed copy fails (kind === 'done' && !copyPasses). Fictional data only. The real JudgeSeal and
// SealMark run in the stand-in renderer (ritual/mini-render.testkit.ts) with a fake AudioContext on a stubbed window.
import { appendEvent, verifyChain, type CaseLog, type EventDraft } from '@clawback/core';
import fc from 'fast-check';
import { createElement } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { CATALOGS } from '../i18n/catalogs';
import { createTranslator } from '../i18n/translate';
import { buttonsLabelled, click, findAll, MiniRoot } from '../ritual/mini-render.testkit';
import { JudgeSeal } from './judge-seal';
import { runSampleTamper, runSampleTamperOf, type SampleTamper } from './tamper-sample';

vi.mock('react', async (importOriginal) => {
  const kit = await import('../ritual/mini-render.testkit');
  return kit.withMiniHooks(await importOriginal<typeof import('react')>());
});

const EN = CATALOGS.en;
function label(key: string): string {
  const value = EN[key];
  if (value === undefined) throw new Error(`missing catalog key ${key}`);
  return value;
}
const RUN = label('judge.seal.run');
const TOGGLE_OFF = `${label('seal.sound.label')}: ${label('seal.sound.off')}`;

interface Counts {
  constructed: number;
  played: number;
}

function fakeAudio(counts: Counts) {
  return class FakeAudioContext {
    sampleRate = 8000;
    destination = {};
    constructor() {
      counts.constructed += 1;
    }
    createBuffer(_channels: number, length: number) {
      return { getChannelData: () => new Float32Array(length) };
    }
    createBufferSource() {
      return {
        buffer: null,
        onended: null,
        connect: () => undefined,
        start: () => {
          counts.played += 1;
        },
        stop: () => undefined,
      };
    }
    createGain() {
      return {
        gain: { setValueAtTime: () => undefined, exponentialRampToValueAtTime: () => undefined },
        connect: () => undefined,
      };
    }
    close() {
      return Promise.resolve();
    }
  };
}

function stage(win: Record<string, unknown>, run?: () => SampleTamper): MiniRoot {
  vi.stubGlobal('window', win);
  const t = createTranslator(CATALOGS, 'en');
  const root = new MiniRoot(
    () => createElement(JudgeSeal, run === undefined ? { t } : { t, run }),
    {
      effectsFor: (name) => name === 'SealMark',
    },
  );
  root.mount();
  return root;
}

function count(root: MiniRoot, cls: string): number {
  return findAll(root.tree, (n) =>
    (typeof n.props['className'] === 'string' ? n.props['className'] : '').includes(cls),
  ).length;
}
function markShown(root: MiniRoot): boolean {
  return count(root, 'seal-crack') === 1 && count(root, 'seal-broken-stamp') === 1;
}
function markAbsent(root: MiniRoot): boolean {
  return count(root, 'seal-crack') === 0 && count(root, 'seal-broken-stamp') === 0;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('seal-crack R1.2, R1.3: the mark follows the tamper result', () => {
  test('seal-crack R1.3: before the person taps the check, no mark shows', () => {
    const root = stage({});
    expect(markAbsent(root)).toBe(true);
  });

  test('seal-crack R1.2: a tampered copy that fails shows the crack and the stamp', () => {
    const sample = runSampleTamper();
    expect(sample).toMatchObject({ kind: 'done', copyPasses: false, originalPasses: true });
    const root = stage({});
    click(root, RUN);
    expect(markShown(root)).toBe(true);
  });

  test('seal-crack R1.3: a copy that passes shows no mark, and the unchanged original shows none', () => {
    const root = stage({}, () => ({
      kind: 'done',
      events: 3,
      copyPasses: true,
      originalPasses: true,
    }));
    click(root, RUN);
    expect(markAbsent(root)).toBe(true);
  });

  test('seal-crack R1.3: an invalid sample shows no mark', () => {
    const root = stage({}, () => ({ kind: 'invalid' }));
    click(root, RUN);
    expect(markAbsent(root)).toBe(true);
  });
});

describe('seal-crack R6.2: sound on the Judge_Seal', () => {
  test('seal-crack R6.2: sound on gives one play per tamper run', () => {
    const counts: Counts = { constructed: 0, played: 0 };
    const root = stage({ AudioContext: fakeAudio(counts) });
    click(root, TOGGLE_OFF);
    expect(counts).toEqual({ constructed: 0, played: 0 });
    click(root, RUN);
    expect(counts.played).toBe(1);
    click(root, RUN);
    expect(counts.played).toBe(2);
    root.act(() => undefined);
    expect(counts.played).toBe(2);
  });

  test('seal-crack R5.3, R6.2: sound off gives no audio context and no play', () => {
    const counts: Counts = { constructed: 0, played: 0 };
    const root = stage({ AudioContext: fakeAudio(counts) });
    expect(buttonsLabelled(root, TOGGLE_OFF)).toHaveLength(1);
    click(root, RUN);
    click(root, RUN);
    expect(counts).toEqual({ constructed: 0, played: 0 });
    expect(markShown(root)).toBe(true);
  });

  test('seal-crack R6.2: sound on and a passing copy plays nothing', () => {
    const counts: Counts = { constructed: 0, played: 0 };
    const root = stage({ AudioContext: fakeAudio(counts) }, () => ({
      kind: 'done',
      events: 2,
      copyPasses: true,
      originalPasses: true,
    }));
    click(root, TOGGLE_OFF);
    click(root, RUN);
    expect(counts).toEqual({ constructed: 0, played: 0 });
  });
});

// A log is built from fictional drafts whose fact value is any string, edge values included.
const EDGE_VALUES = [
  '',
  '__proto__',
  'constructor',
  'x'.repeat(5000),
  'తెలుగు 🕯️',
  '\u0000',
  '-0',
  'NaN',
];
function logOf(values: readonly string[]): CaseLog | null {
  let log: CaseLog = [];
  const drafts: EventDraft[] = [
    { id: 'open-1', type: 'CASE_OPENED', payload: { country: 'IN', packVersion: '1.0.0' } },
    ...values.map((value, i): EventDraft => ({
      id: `fact-${String(i)}`,
      type: 'FACT_CONFIRMED',
      payload: { key: 'ack_ref', value },
    })),
  ];
  for (const [i, draft] of drafts.entries()) {
    const next = appendEvent(log, draft, 1000 + i);
    if (!next.ok) return null;
    log = next.value;
  }
  return log;
}

describe('seal-crack Property 2: a tampered copy breaks the Judge_Seal', () => {
  const values = fc.array(fc.oneof(fc.constantFrom(...EDGE_VALUES), fc.string({ maxLength: 40 })), {
    maxLength: 6,
  });

  test('seal-crack R1.2, R1.3: any non-empty sample log with its first event changed shows the mark', () => {
    fc.assert(
      fc.property(values, (vals) => {
        const log = logOf(vals);
        fc.pre(log !== null);
        const root = stage({}, () => runSampleTamperOf({ log }));
        click(root, RUN);
        expect(markShown(root)).toBe(true);
      }),
    );
  });

  test('seal-crack R1.2, R1.3: changing any one event shows the mark; the unchanged original shows none', () => {
    fc.assert(
      fc.property(values, fc.nat(), fc.integer({ min: 1, max: 1000 }), (vals, pick, delta) => {
        const log = logOf(vals);
        fc.pre(log !== null && log.length > 0);
        const original = log;
        const index = pick % original.length;
        const changed = original.map((e, i) => (i === index ? { ...e, at: e.at + delta } : e));
        const failing = !verifyChain(changed).ok;
        expect(failing).toBe(true);
        const tampered = stage({}, () => ({
          kind: 'done',
          events: original.length,
          copyPasses: verifyChain(changed).ok,
          originalPasses: verifyChain(original).ok,
        }));
        click(tampered, RUN);
        expect(markShown(tampered)).toBe(true);
        const untouched = stage({}, () => ({
          kind: 'done',
          events: original.length,
          copyPasses: verifyChain(original).ok,
          originalPasses: verifyChain(original).ok,
        }));
        click(untouched, RUN);
        expect(markAbsent(untouched)).toBe(true);
      }),
    );
  });

  test('seal-crack R1.2: the empty log is invalid and shows no mark', () => {
    const root = stage({}, () => runSampleTamperOf({ log: [] }));
    click(root, RUN);
    expect(markAbsent(root)).toBe(true);
  });
});
