// seal-crack R6.1, R6.5, R5.3, R9.1 (task 4): the sound and audio-failure behaviour of the seal screen.
// These need effects to run, so the real SealScreen and SealMark run in the stand-in renderer
// (ritual/mini-render.testkit.ts; no DOM library in this project). The window is stubbed with a fake AudioContext,
// so the real wax-crack port runs. Read aloud and the helpline bar are replaced with empty components: they are
// neighbours of the seal mark and need a browser.
// The static markup tests of the same screen stay in seal-screen.test.tsx.
import { appendEvent, type CaseLog, type EventDraft, type Helpline } from '@clawback/core';
import { getPack, type Pack } from '@clawback/packs';
import { createElement, useState } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { CATALOGS } from '../i18n/catalogs';
import { createTranslator } from '../i18n/translate';
import { allText, buttonsLabelled, click, findAll, MiniRoot } from '../ritual/mini-render.testkit';
import { SealScreen } from './seal-screen';
import { sealView, type SealView } from './seal-view';

vi.mock('react', async (importOriginal) => {
  const kit = await import('../ritual/mini-render.testkit');
  return kit.withMiniHooks(await importOriginal<typeof import('react')>());
});
vi.mock('../read-aloud/read-aloud', () => ({ ReadAloud: () => null }));
vi.mock('../ritual/helpline-bar', () => ({ HelplineBar: () => null }));

const EN = CATALOGS.en;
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

function label(key: string): string {
  const value = EN[key];
  if (value === undefined) throw new Error(`missing catalog key ${key}`);
  return value;
}
const TOGGLE_OFF = `${label('seal.sound.label')}: ${label('seal.sound.off')}`;

interface Counts {
  constructed: number;
  played: number;
}

/** A fake AudioContext that is complete enough for the real playWaxCrack, and counts what it is asked to do. */
function fakeAudio(counts: Counts, options: { throwOnConstruct?: boolean } = {}) {
  return class FakeAudioContext {
    sampleRate = 8000;
    destination = {};
    constructor() {
      counts.constructed += 1;
      if (options.throwOnConstruct === true) throw new Error('audio refused');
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

function stage(view: SealView, win: Record<string, unknown>): MiniRoot {
  vi.stubGlobal('window', win);
  // The person's "Check the seal" tap sets `checked`, as the app does outside this file.
  function Harness() {
    const [checked, setChecked] = useState(false);
    return createElement(SealScreen, {
      t: createTranslator(CATALOGS, 'en'),
      pack: INDIA,
      helpline: HELPLINE,
      view,
      checked,
      demo: null,
      onCheck: () => {
        setChecked(true);
      },
      onDemo: () => undefined,
      onBack: () => undefined,
    });
  }
  const root = new MiniRoot(() => createElement(Harness), {
    effectsFor: (name) => name === 'SealScreen' || name === 'SealMark',
  });
  root.mount();
  return root;
}

function stampShown(root: MiniRoot): boolean {
  return (
    findAll(root.tree, (n) =>
      (typeof n.props['className'] === 'string' ? n.props['className'] : '').includes(
        'seal-broken-stamp',
      ),
    ).length === 1
  );
}
function crackShown(root: MiniRoot): boolean {
  return (
    findAll(root.tree, (n) =>
      (typeof n.props['className'] === 'string' ? n.props['className'] : '').includes('seal-crack'),
    ).length === 1
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('seal-crack R6.1: sound on plus a failed check plays once', () => {
  test('seal-crack R6.1: one play for one failed check, and the mark shows', () => {
    const counts: Counts = { constructed: 0, played: 0 };
    const root = stage(BAD, { AudioContext: fakeAudio(counts) });
    click(root, TOGGLE_OFF);
    expect(counts).toEqual({ constructed: 0, played: 0 });
    click(root, label('seal.check.cta'));
    expect(counts).toEqual({ constructed: 1, played: 1 });
    expect(crackShown(root)).toBe(true);
    expect(stampShown(root)).toBe(true);
  });

  test('seal-crack R6.1: each further check plays once more, and re-rendering alone plays nothing', () => {
    const counts: Counts = { constructed: 0, played: 0 };
    const root = stage(BAD, { AudioContext: fakeAudio(counts) });
    click(root, TOGGLE_OFF);
    click(root, label('seal.check.cta'));
    root.act(() => undefined);
    expect(counts.played).toBe(1);
    click(root, label('seal.check.cta'));
    expect(counts.played).toBe(2);
    click(root, label('seal.check.cta'));
    expect(counts.played).toBe(3);
  });

  test('seal-crack R6.1: sound on and a passing check plays nothing and shows no mark', () => {
    const counts: Counts = { constructed: 0, played: 0 };
    const root = stage(GOOD, { AudioContext: fakeAudio(counts) });
    click(root, TOGGLE_OFF);
    click(root, label('seal.check.cta'));
    click(root, label('seal.check.cta'));
    expect(counts).toEqual({ constructed: 0, played: 0 });
    expect(crackShown(root)).toBe(false);
    expect(stampShown(root)).toBe(false);
  });
});

describe('seal-crack R5.3: sound off creates no audio context', () => {
  test('seal-crack R5.3: with the toggle off, failed checks build no audio context', () => {
    const counts: Counts = { constructed: 0, played: 0 };
    const root = stage(BAD, { AudioContext: fakeAudio(counts) });
    expect(buttonsLabelled(root, TOGGLE_OFF)).toHaveLength(1);
    click(root, label('seal.check.cta'));
    click(root, label('seal.check.cta'));
    expect(counts).toEqual({ constructed: 0, played: 0 });
    expect(crackShown(root)).toBe(true);
    expect(stampShown(root)).toBe(true);
  });

  test('seal-crack R5.3: turning the toggle on after the check does not replay the sound', () => {
    const counts: Counts = { constructed: 0, played: 0 };
    const root = stage(BAD, { AudioContext: fakeAudio(counts) });
    click(root, label('seal.check.cta'));
    click(root, TOGGLE_OFF);
    expect(counts).toEqual({ constructed: 0, played: 0 });
  });
});

describe('seal-crack R6.4, R6.5: audio trouble never hides the mark', () => {
  test('seal-crack R6.5: a throwing audio port leaves the crack and stamp visible', () => {
    const counts: Counts = { constructed: 0, played: 0 };
    const root = stage(BAD, { AudioContext: fakeAudio(counts, { throwOnConstruct: true }) });
    click(root, TOGGLE_OFF);
    expect(() => {
      click(root, label('seal.check.cta'));
    }).not.toThrow();
    expect(counts.constructed).toBe(1);
    expect(counts.played).toBe(0);
    expect(crackShown(root)).toBe(true);
    expect(stampShown(root)).toBe(true);
    expect(allText(root)).toContain(label('seal.broken.stamp'));
    expect(allText(root)).not.toContain(CANARY);
  });

  test('seal-crack R6.4: with no Web Audio API the toggle is hidden and the mark still shows', () => {
    const root = stage(BAD, {});
    expect(buttonsLabelled(root, TOGGLE_OFF)).toHaveLength(0);
    click(root, label('seal.check.cta'));
    expect(crackShown(root)).toBe(true);
    expect(stampShown(root)).toBe(true);
  });
});
