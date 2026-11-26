// seal-crack R5.3, R6.1 to R6.5, R9.2: example tests for the wax-crack audio port.
// A fake AudioContext is passed in through the window argument. No real audio, no clock, no storage.
import { describe, expect, test } from 'vitest';
import { canPlay, playWaxCrack, type WindowWithAudio } from './wax-crack';

interface Probe {
  constructed: number;
  closed: number;
  started: number;
  stopped: number[];
  bufferSeconds: number[];
  endedHandlers: (() => void)[];
}

function fakeWindow(options: { throwOn?: 'construct' | 'createBuffer' | 'start' } = {}): {
  win: WindowWithAudio;
  probe: Probe;
} {
  const probe: Probe = {
    constructed: 0,
    closed: 0,
    started: 0,
    stopped: [],
    bufferSeconds: [],
    endedHandlers: [],
  };
  class FakeContext {
    readonly sampleRate = 8000;
    readonly currentTime = 0;
    readonly destination = {};
    constructor() {
      probe.constructed += 1;
      if (options.throwOn === 'construct') throw new Error('no audio');
    }
    createBuffer(_channels: number, length: number, rate: number) {
      if (options.throwOn === 'createBuffer') throw new Error('no buffer');
      probe.bufferSeconds.push(length / rate);
      return { getChannelData: () => new Float32Array(length) };
    }
    createBufferSource() {
      const source = {
        buffer: null as unknown,
        connect: () => undefined,
        start: () => {
          if (options.throwOn === 'start') throw new Error('no start');
          probe.started += 1;
        },
        stop: (when?: number) => {
          if (when !== undefined) probe.stopped.push(when);
        },
        set onended(handler: (() => void) | null) {
          if (handler) probe.endedHandlers.push(handler);
        },
      };
      return source;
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
      probe.closed += 1;
      return Promise.resolve();
    }
  }
  const win = { AudioContext: FakeContext } as unknown as WindowWithAudio;
  return { win, probe };
}

describe('wax-crack port', () => {
  test('seal-crack R6.4: canPlay is false without the AudioContext API', () => {
    expect(canPlay({} as unknown as WindowWithAudio)).toBe(false);
  });

  test('seal-crack R6.4: canPlay is true with the API, and no context is built by asking', () => {
    const { win, probe } = fakeWindow();
    expect(canPlay(win)).toBe(true);
    expect(probe.constructed).toBe(0);
  });

  test('seal-crack R9.2: no constructor call until playWaxCrack runs', () => {
    const { win, probe } = fakeWindow();
    canPlay(win);
    expect(probe.constructed).toBe(0);
    expect(playWaxCrack(win)).toBeNull();
    expect(probe.constructed).toBe(1);
    expect(probe.started).toBe(1);
  });

  test('seal-crack R6.3: the sound lasts at most 0.6 seconds', () => {
    const { win, probe } = fakeWindow();
    playWaxCrack(win);
    expect(probe.bufferSeconds).toHaveLength(1);
    expect(probe.bufferSeconds[0]).toBeGreaterThan(0);
    expect(probe.bufferSeconds[0]).toBeLessThanOrEqual(0.6);
    for (const when of probe.stopped) expect(when).toBeLessThanOrEqual(0.6);
  });

  test('seal-crack R6.3: the context is closed after the sound ends', () => {
    const { win, probe } = fakeWindow();
    playWaxCrack(win);
    expect(probe.endedHandlers).toHaveLength(1);
    probe.endedHandlers[0]?.();
    expect(probe.closed).toBe(1);
  });

  test('seal-crack R6.5: a throw in the constructor returns E-AUDIO-FAILED', () => {
    const { win } = fakeWindow({ throwOn: 'construct' });
    expect(playWaxCrack(win)).toBe('E-AUDIO-FAILED');
  });

  test('seal-crack R6.5: a throw while building the sound returns E-AUDIO-FAILED and closes the context', () => {
    const { win, probe } = fakeWindow({ throwOn: 'start' });
    expect(playWaxCrack(win)).toBe('E-AUDIO-FAILED');
    expect(probe.closed).toBe(1);
  });

  test('seal-crack R6.4: a missing API returns E-AUDIO-UNAVAILABLE', () => {
    expect(playWaxCrack({} as unknown as WindowWithAudio)).toBe('E-AUDIO-UNAVAILABLE');
  });
});
