// inclusive-ui R2.3, R2.4, R2.6, R2.7 (task 3.3): the speech controller over a fake SpeechEngine (design 4.2, 4.3).
// The fake lives in this file: the planned helper `fake-speech-engine.ts` is not a test file name, and the test
// author may write test files only. Assumption, reported to the owner: `SpeechEngine` and `VoiceInfo` are exported
// as types from ./speech-controller, next to createSpeechController.
import { expect, test } from 'vitest';
import { createSpeechController, type SpeechEngine, type VoiceInfo } from './speech-controller';

type Call =
  | { readonly type: 'speak'; readonly text: string; readonly lang: string }
  | { readonly type: 'cancel' };

interface Fake extends SpeechEngine {
  readonly calls: Call[];
  setVoices(next: readonly VoiceInfo[]): void;
  emitVoicesChanged(): void;
  listenerCount(): number;
  finish(): void;
}

function fakeEngine(initial: readonly VoiceInfo[] = []): Fake {
  let voices = initial;
  const calls: Call[] = [];
  const listeners = new Set<() => void>();
  let ends: (() => void)[] = [];
  return {
    calls,
    voices: () => voices,
    speak: (text, lang, onEnd) => {
      calls.push({ type: 'speak', text, lang });
      ends.push(onEnd);
    },
    cancel: () => {
      calls.push({ type: 'cancel' });
      ends = [];
    },
    onVoicesChanged: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setVoices: (next) => {
      voices = next;
    },
    emitVoicesChanged: () => {
      for (const listener of [...listeners]) listener();
    },
    listenerCount: () => listeners.size,
    finish: () => {
      const pending = ends;
      ends = [];
      for (const end of pending) end();
    },
  };
}

const speaks = (f: Fake): Call[] => f.calls.filter((c) => c.type === 'speak');
const EN: VoiceInfo = { lang: 'en-IN', localService: true };
const TE: VoiceInfo = { lang: 'te-IN', localService: true };
const TE_CLOUD: VoiceInfo = { lang: 'te-IN', localService: false };

test('inclusive-ui R2.7: with no engine the state is unsupported and start never throws', () => {
  const c = createSpeechController(null);
  expect(c.state()).toBe('unsupported');
  expect(c.start('Hello.', 'en')).toBe('unsupported');
  expect(() => {
    c.stop();
  }).not.toThrow();
  expect(c.state()).toBe('unsupported');
});

test('inclusive-ui R2.3: creating a controller speaks nothing and starts idle', () => {
  const f = fakeEngine([EN, TE]);
  const c = createSpeechController(f);
  expect(c.state()).toBe('idle');
  expect(speaks(f)).toEqual([]);
});

test('inclusive-ui R2.2: start speaks the given text once in the given language', () => {
  const f = fakeEngine([EN, TE]);
  const c = createSpeechController(f);
  expect(c.start('Title. Instruction. Action', 'te')).toBe('reading');
  expect(c.state()).toBe('reading');
  const said = speaks(f);
  expect(said).toHaveLength(1);
  expect(said[0]).toMatchObject({ type: 'speak', text: 'Title. Instruction. Action' });
  const lang = said[0]?.type === 'speak' ? said[0].lang : '';
  expect(lang.toLowerCase().startsWith('te')).toBe(true);
});

test('inclusive-ui R2.4: start cancels first, so there is never a queue', () => {
  const f = fakeEngine([EN]);
  const c = createSpeechController(f);
  c.start('One.', 'en');
  c.start('Two.', 'en');
  const index = (n: number): number => {
    let seen = 0;
    return f.calls.findIndex((call) => call.type === 'speak' && ++seen === n);
  };
  const second = index(2);
  expect(second).toBeGreaterThan(0);
  expect(f.calls.slice(index(1) + 1, second).some((call) => call.type === 'cancel')).toBe(true);
  expect(f.calls[0]?.type).toBe('cancel');
});

test('inclusive-ui R2.4: stop cancels speech and goes back to idle', () => {
  const f = fakeEngine([EN]);
  const c = createSpeechController(f);
  c.start('Words.', 'en');
  const before = f.calls.length;
  c.stop();
  expect(f.calls.slice(before)).toContainEqual({ type: 'cancel' });
  expect(c.state()).toBe('idle');
});

test('inclusive-ui R2.9: when the utterance ends the state goes back to idle', () => {
  const f = fakeEngine([EN]);
  const c = createSpeechController(f);
  c.start('Words.', 'en');
  f.finish();
  expect(c.state()).toBe('idle');
});

test('inclusive-ui R2.6: no local Telugu voice gives no-voice and speaks nothing', () => {
  const f = fakeEngine([EN, TE_CLOUD]);
  const c = createSpeechController(f);
  expect(c.start('Telugu words.', 'te')).toBe('no-voice');
  expect(c.state()).toBe('no-voice');
  expect(speaks(f)).toEqual([]);
});

test('inclusive-ui R2.6: the English offer speaks in English after a no-voice result', () => {
  const f = fakeEngine([EN, TE_CLOUD]);
  const c = createSpeechController(f);
  c.start('Telugu words.', 'te');
  expect(c.start('English words.', 'en')).toBe('reading');
  const said = speaks(f);
  expect(said).toHaveLength(1);
  const lang = said[0]?.type === 'speak' ? said[0].lang : '';
  expect(lang.toLowerCase().startsWith('en')).toBe(true);
});

test('inclusive-ui R2.6: never switches to another language by itself', () => {
  const f = fakeEngine([EN]);
  const c = createSpeechController(f);
  c.start('Telugu words.', 'te');
  f.emitVoicesChanged();
  expect(speaks(f)).toEqual([]);
});

test('inclusive-ui R2.6: with no English voice either, the English offer is also no-voice', () => {
  const f = fakeEngine([TE_CLOUD]);
  const c = createSpeechController(f);
  expect(c.start('Telugu words.', 'te')).toBe('no-voice');
  expect(c.start('English words.', 'en')).toBe('no-voice');
  expect(speaks(f)).toEqual([]);
});

test('inclusive-ui R2.6: an empty voice list at press time is no-voice, never a silent failure', () => {
  const f = fakeEngine([]);
  const c = createSpeechController(f);
  expect(c.start('Words.', 'en')).toBe('no-voice');
  expect(speaks(f)).toEqual([]);
});

test('inclusive-ui R2.3: voices arriving later never start speech by themselves', () => {
  const f = fakeEngine([]);
  const c = createSpeechController(f);
  c.start('Words.', 'en');
  f.setVoices([EN, TE]);
  f.emitVoicesChanged();
  f.emitVoicesChanged();
  expect(speaks(f)).toEqual([]);
  expect(c.state()).not.toBe('reading');
  expect(c.start('Words.', 'en')).toBe('reading');
});

test('inclusive-ui R2.9: subscribers hear each state change, and unsubscribe stops that', () => {
  const f = fakeEngine([EN]);
  const c = createSpeechController(f);
  let heard = 0;
  const off = c.subscribe(() => {
    heard += 1;
  });
  c.start('Words.', 'en');
  expect(heard).toBeGreaterThanOrEqual(1);
  const afterStart = heard;
  c.stop();
  expect(heard).toBeGreaterThan(afterStart);
  off();
  const afterOff = heard;
  c.start('Words.', 'en');
  c.stop();
  expect(heard).toBe(afterOff);
});

test('inclusive-ui R2.4: a late end from a cancelled utterance does not break the next reading', () => {
  const f = fakeEngine([EN]);
  let lateEnd: (() => void) | undefined;
  const wrapped: SpeechEngine = {
    ...f,
    speak: (text, lang, onEnd) => {
      lateEnd ??= onEnd;
      f.speak(text, lang, onEnd);
    },
  };
  const c = createSpeechController(wrapped);
  c.start('First.', 'en');
  c.start('Second.', 'en');
  lateEnd?.();
  expect(c.state()).toBe('reading');
});
