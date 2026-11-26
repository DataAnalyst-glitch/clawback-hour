// seal-crack R1.3, R1.5, R2.1 to R2.4, R3, R4.1 to R4.3, R5.1 to R5.4, R6.4 (task 3): the shared seal mark as markup.
// Contract (design.md): <SealMark t broken checkId soundOn onSound win? />, a named export of ./seal-mark.
// `win` is the window passed in (default: the real window when there is one), so a fake can be used here.
// Static markup only (no DOM library in this project). The play-once effect is covered with the screens (tasks 4, 5).
import fc from 'fast-check';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { CATALOGS } from '../i18n/catalogs';
import { createTranslator, type Translate } from '../i18n/translate';
import { SealMark } from './seal-mark';
import type { WindowWithAudio } from './wax-crack';

const HERE = dirname(fileURLToPath(import.meta.url));
const EN = createTranslator(CATALOGS, 'en');
const TE = createTranslator(CATALOGS, 'te');

interface Counter {
  constructed: number;
}
function audioWindow(counter: Counter = { constructed: 0 }): WindowWithAudio {
  class FakeContext {
    constructor() {
      counter.constructed += 1;
    }

    close(): Promise<void> {
      return Promise.resolve();
    }
  }
  return { AudioContext: FakeContext } as unknown as WindowWithAudio;
}
const NO_AUDIO = {} as WindowWithAudio;

function render(
  options: {
    t?: Translate;
    broken?: boolean;
    checkId?: number;
    soundOn?: boolean;
    win?: WindowWithAudio;
  } = {},
): string {
  return renderToStaticMarkup(
    createElement(SealMark, {
      t: options.t ?? EN,
      broken: options.broken ?? false,
      checkId: options.checkId ?? 0,
      soundOn: options.soundOn ?? false,
      onSound: () => undefined,
      win: options.win ?? audioWindow(),
    }),
  );
}

function esc(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#x27;');
}

function liveRegions(markup: string): string[] {
  return [...markup.matchAll(/<div\b[^>]*aria-live="polite"[^>]*>[\s\S]*?<\/div>/g)].map(
    (m) => m[0],
  );
}
function regionText(region: string): string {
  return /<div\b[^>]*>([\s\S]*?)<\/div>/.exec(region)?.[1] ?? '<missing>';
}
function count(markup: string, pattern: RegExp): number {
  return markup.match(pattern)?.length ?? 0;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('seal-crack R1.3: a passing check shows no mark', () => {
  test('seal-crack R1.3: no crack, no stamp and an empty live region when not broken', () => {
    const markup = render({ broken: false });
    expect(markup).not.toContain('seal-crack');
    expect(markup).not.toContain('seal-broken-stamp');
    expect(markup).not.toContain(EN('seal.broken.stamp'));
    const regions = liveRegions(markup);
    expect(regions).toHaveLength(1);
    expect(regionText(regions[0] ?? '')).toBe('');
  });
});

describe('seal-crack R1.1, R1.2, R4.1, R4.3: a failed check shows the mark', () => {
  test('seal-crack R1.1: broken shows one aria-hidden crack, the stamp text and one polite region', () => {
    const markup = render({ broken: true, checkId: 1 });
    expect(count(markup, /class="[^"]*\bseal-crack\b/g)).toBe(1);
    const crack = /<[a-z]+\b[^>]*\bseal-crack\b[^>]*>/.exec(markup)?.[0] ?? '';
    expect(crack).toContain('aria-hidden="true"');
    expect(count(markup, /class="[^"]*\bseal-broken-stamp\b/g)).toBe(1);
    expect(count(markup, new RegExp(esc(EN('seal.broken.stamp')), 'g'))).toBe(1);
    const regions = liveRegions(markup);
    expect(regions).toHaveLength(1);
    expect(regionText(regions[0] ?? '')).toBe(esc(EN('seal.broken.announce')));
  });

  test('seal-crack R4.1: the Telugu strings are used when the language is Telugu', () => {
    const markup = render({ t: TE, broken: true, checkId: 1 });
    expect(markup).toContain(esc(TE('seal.broken.stamp')));
    expect(regionText(liveRegions(markup)[0] ?? '')).toBe(esc(TE('seal.broken.announce')));
    expect(TE('seal.broken.announce')).not.toBe(EN('seal.broken.announce'));
  });

  test('seal-crack R4.2: the live region is keyed to the check, so each check is announced once', () => {
    const first = liveRegions(render({ broken: true, checkId: 1 }))[0] ?? '';
    const second = liveRegions(render({ broken: true, checkId: 2 }))[0] ?? '';
    expect(first).toContain('data-check-id="1"');
    expect(second).toContain('data-check-id="2"');
  });

  test('seal-crack R1.4: the mark holds no event contents (only the translated strings)', () => {
    const markup = render({ broken: true, checkId: 3 });
    const text = markup
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    expect(text).toBe(
      `${EN('seal.sound.label')}: ${EN('seal.sound.off')} ${EN('seal.broken.stamp')} ${EN('seal.broken.announce')}`.replace(
        /\s+/g,
        ' ',
      ),
    );
  });
});

describe('seal-crack R4.2: Property 3, one announcement per failed check', () => {
  const EDGE_TEXT = ['__proto__', 'constructor', '😀', '<b>&"\'</b>', 'x'.repeat(5000), 'ముద్ర'];
  const checkIds = fc.oneof(
    fc.integer({ min: 0, max: 1_000_000 }),
    fc.constantFrom(-0, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY),
  );
  const texts = fc.oneof(fc.string({ minLength: 1, maxLength: 40 }), fc.constantFrom(...EDGE_TEXT));
  const sequences = fc.array(fc.boolean(), { maxLength: 12 });

  // NaN is not a valid data-check-id (React warns on stderr); the other edge values stay.
  function validCheckId(id: number | undefined, fallback: number): number {
    return id === undefined || Number.isNaN(id) ? fallback : id;
  }

  function announcementsFor(sequence: readonly boolean[], text: string, ids: readonly number[]) {
    const t: Translate = (key) => (key === 'seal.broken.announce' ? text : key);
    return sequence.map((broken, i) =>
      regionText(liveRegions(render({ t, broken, checkId: validCheckId(ids[i], i) }))[0] ?? ''),
    );
  }

  test('seal-crack R4.2: N failed checks give N announcements, none for a passing check', () => {
    fc.assert(
      fc.property(
        sequences,
        texts,
        fc.array(checkIds, { maxLength: 12 }),
        (sequence, text, ids) => {
          const written = announcementsFor(sequence, text, ids);
          expect(written.filter((w) => w !== '')).toHaveLength(sequence.filter(Boolean).length);
          sequence.forEach((broken, i) => {
            expect(written[i]).toBe(broken ? esc(text) : '');
          });
        },
      ),
    );
  });

  test.each([
    [[]],
    [[false]],
    [[true]],
    [[true, true, true]],
    [[true, false, true, false]],
    [[false, false]],
  ] as const)('seal-crack R4.2: fixed example %j', (sequence) => {
    const written = announcementsFor(sequence, 'Seal broken', []);
    expect(written.filter((w) => w !== '')).toHaveLength(sequence.filter(Boolean).length);
  });
});

describe('seal-crack R5.1, R5.4, R6.4: the sound toggle', () => {
  test('seal-crack R5.1: on load the toggle is off, with a text label and aria-pressed', () => {
    const markup = render({ soundOn: false });
    const button = /<button\b[^>]*>[\s\S]*?<\/button>/.exec(markup)?.[0] ?? '';
    expect(button).toContain('aria-pressed="false"');
    expect(button).toContain(EN('seal.sound.label'));
    expect(button).toContain(EN('seal.sound.off'));
    expect(button).not.toContain('aria-pressed="true"');
  });

  test('seal-crack R5.4: when on, aria-pressed is true and the text says On', () => {
    const button = /<button\b[^>]*>[\s\S]*?<\/button>/.exec(render({ soundOn: true }))?.[0] ?? '';
    expect(button).toContain('aria-pressed="true"');
    expect(button).toContain(EN('seal.sound.on'));
    expect(button).not.toContain(`>${EN('seal.sound.off')}<`);
  });

  test('seal-crack R6.4: the toggle is hidden when the Web Audio API is missing, and the mark still shows', () => {
    const markup = render({ win: NO_AUDIO, broken: true, checkId: 1, soundOn: true });
    expect(markup).not.toContain('<button');
    expect(markup).not.toContain(EN('seal.sound.label'));
    expect(markup).toContain('seal-crack');
    expect(markup).toContain('seal-broken-stamp');
  });

  test('seal-crack R5.3: rendering never creates an audio context', () => {
    const counter: Counter = { constructed: 0 };
    render({ win: audioWindow(counter), broken: true, checkId: 1, soundOn: false });
    render({ win: audioWindow(counter), broken: false, soundOn: false });
    expect(counter.constructed).toBe(0);
  });
});

describe('seal-crack R5.2: nothing is stored', () => {
  test('seal-crack R5.2: rendering with the toggle on or off touches no storage', () => {
    const touched: string[] = [];
    const trap = (name: string) =>
      new Proxy(
        {},
        {
          get: (_target, prop) => {
            touched.push(`${name}.${String(prop)}`);
            return undefined;
          },
        },
      );
    vi.stubGlobal('localStorage', trap('localStorage'));
    vi.stubGlobal('sessionStorage', trap('sessionStorage'));
    vi.stubGlobal('indexedDB', trap('indexedDB'));
    for (const soundOn of [false, true])
      for (const broken of [false, true]) render({ soundOn, broken, checkId: 1 });
    expect(touched).toEqual([]);
  });

  test('seal-crack R5.2: seal-mark.tsx names no storage API', () => {
    const source = readFileSync(join(HERE, 'seal-mark.tsx'), 'utf8').replace(
      /\/\*[\s\S]*?\*\/|\/\/.*$/gm,
      '',
    );
    expect(source).not.toMatch(
      /localStorage|sessionStorage|indexedDB|document\.cookie|caches\b|preferences/,
    );
  });
});
