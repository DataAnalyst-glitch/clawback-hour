// seal-crack R5.3, R6.1, R6.2, R6.5: Property 4 (silent until enabled) and Property 5 (audio fault never throws).
// The "screen" is modelled by a small driver that follows the design rule: play once per failed check, only when
// the toggle is on. The port itself is the real code under test. Edge values (D105) are in the check outcomes.
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { canPlay, playWaxCrack, type WindowWithAudio } from './wax-crack';

type Fault = 'none' | 'construct' | 'createBuffer' | 'start' | 'missing' | 'close-reject';

function fakeWindow(fault: Fault): {
  win: WindowWithAudio;
  constructed: () => number;
  plays: () => number;
} {
  let constructed = 0;
  let plays = 0;
  class FakeContext {
    readonly sampleRate = 8000;
    readonly currentTime = 0;
    readonly destination = {};
    constructor() {
      constructed += 1;
      if (fault === 'construct') throw new Error('x');
    }
    createBuffer(_c: number, length: number) {
      if (fault === 'createBuffer') throw new Error('x');
      return { getChannelData: () => new Float32Array(length) };
    }
    createBufferSource() {
      return {
        buffer: null as unknown,
        connect: () => undefined,
        start: () => {
          if (fault === 'start') throw new Error('x');
          plays += 1;
        },
        stop: () => undefined,
        onended: null as (() => void) | null,
      };
    }
    createGain() {
      return {
        connect: () => undefined,
        gain: {
          setValueAtTime: () => undefined,
          exponentialRampToValueAtTime: () => undefined,
          linearRampToValueAtTime: () => undefined,
        },
      };
    }
    close() {
      return fault === 'close-reject' ? Promise.reject(new Error('x')) : Promise.resolve();
    }
  }
  const win = (fault === 'missing'
    ? {}
    : { AudioContext: FakeContext }) as unknown as WindowWithAudio;
  return { win, constructed: () => constructed, plays: () => plays };
}

/** One check outcome: failed or passed. Sequences include empty and long ones. */
const checks = fc.array(fc.boolean(), { maxLength: 40 });

/** Mirrors the screen rule in design.md (SealMark): play once per failed check, only with the toggle on. */
function runChecks(
  win: WindowWithAudio,
  sequence: readonly boolean[],
  soundOn: boolean,
): (string | null)[] {
  const results: (string | null)[] = [];
  for (const failed of sequence) {
    if (failed && soundOn && canPlay(win)) results.push(playWaxCrack(win));
  }
  return results;
}

test('seal-crack R5.3: P4 toggle off, any check sequence creates zero audio contexts', () => {
  fc.assert(
    fc.property(checks, (sequence) => {
      const { win, constructed, plays } = fakeWindow('none');
      runChecks(win, sequence, false);
      expect(constructed()).toBe(0);
      expect(plays()).toBe(0);
    }),
    fcConfig(),
  );
});

test('seal-crack R6.1: P4 toggle on, one play per failed check', () => {
  fc.assert(
    fc.property(checks, (sequence) => {
      const { win, constructed, plays } = fakeWindow('none');
      const results = runChecks(win, sequence, true);
      const failedCount = sequence.filter(Boolean).length;
      expect(plays()).toBe(failedCount);
      expect(constructed()).toBe(failedCount);
      expect(results.every((r) => r === null)).toBe(true);
    }),
    fcConfig(),
  );
});

test('seal-crack R6.5: P5 any audio fault never throws out of the port and returns a known code', () => {
  const faults = fc.constantFrom<Fault>(
    'construct',
    'createBuffer',
    'start',
    'missing',
    'close-reject',
    'none',
  );
  fc.assert(
    fc.property(faults, fc.integer({ min: 0, max: 5 }), (fault, times) => {
      const { win } = fakeWindow(fault);
      for (let i = 0; i < times; i += 1) {
        let code: string | null = 'unset';
        expect(() => {
          code = playWaxCrack(win);
        }).not.toThrow();
        if (fault === 'missing') expect(code).toBe('E-AUDIO-UNAVAILABLE');
        else if (fault === 'none' || fault === 'close-reject') expect(code).toBeNull();
        else expect(code).toBe('E-AUDIO-FAILED');
      }
    }),
    fcConfig(),
  );
});

test('seal-crack R6.5: P5 odd windows (empty, null API, odd keys) never throw', () => {
  const odd: unknown[] = [
    {},
    { AudioContext: undefined },
    { AudioContext: null },
    { AudioContext: 0 },
    { AudioContext: '' },
    {
      AudioContext: class Odd {
        readonly odd = true;
      },
    },
    { AudioContext: () => ({}) },
    { ['__proto__']: {}, constructor: {} },
  ];
  for (const w of odd) {
    expect(() => playWaxCrack(w as WindowWithAudio)).not.toThrow();
    expect(() => canPlay(w as WindowWithAudio)).not.toThrow();
  }
});

// Fixed examples (D105): past counterexamples cannot silently return.
test('seal-crack R5.3: fixed example, empty sequence with the toggle on makes no context', () => {
  const { win, constructed } = fakeWindow('none');
  runChecks(win, [], true);
  expect(constructed()).toBe(0);
});

test('seal-crack R6.5: fixed example, a rejected close() leaves the port returning null', () => {
  const { win } = fakeWindow('close-reject');
  expect(playWaxCrack(win)).toBeNull();
});
