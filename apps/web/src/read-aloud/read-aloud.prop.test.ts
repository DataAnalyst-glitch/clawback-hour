// inclusive-ui R2.3, R2.4, P1, P2 (task 3.3): random sequences of UI events against the speech controller.
// The driver below maps each UI event to the controller call that design 4.3 names for it:
//   press Read aloud -> start;  press Stop, screen change, language change, app hidden -> stop;
//   everything else (text size change, re-render, voices changed, utterance end) -> no controller call.
// The wiring of those events in use-read-aloud.ts is checked statically in inclusive-hygiene.test.ts.
// The fake engine lives in this file (the helper file name is not a test file name; see speech-controller.test.ts).
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { createSpeechController, type SpeechEngine, type VoiceInfo } from './speech-controller';

type Call = { readonly type: 'speak' } | { readonly type: 'cancel' };

interface Fake extends SpeechEngine {
  readonly calls: Call[];
  setVoices(next: readonly VoiceInfo[]): void;
  emitVoicesChanged(): void;
  finish(): void;
  speaking(): boolean;
}

function fakeEngine(initial: readonly VoiceInfo[]): Fake {
  let voices = initial;
  const calls: Call[] = [];
  const listeners = new Set<() => void>();
  let ends: (() => void)[] = [];
  return {
    calls,
    voices: () => voices,
    speak: (_text, _lang, onEnd) => {
      calls.push({ type: 'speak' });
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
    finish: () => {
      const pending = ends;
      ends = [];
      for (const end of pending) end();
    },
    speaking: () => ends.length > 0,
  };
}

type UiEvent =
  | { readonly kind: 'press-read'; readonly lang: 'en' | 'te'; readonly text: string }
  | { readonly kind: 'press-stop' }
  | { readonly kind: 'screen'; readonly id: string }
  | { readonly kind: 'language'; readonly lang: 'en' | 'te' }
  | { readonly kind: 'hidden' }
  | { readonly kind: 'text-size'; readonly size: 'normal' | 'large' | 'largest' }
  | { readonly kind: 'render' }
  | { readonly kind: 'voices'; readonly voices: readonly VoiceInfo[] }
  | { readonly kind: 'end' };

const STOPS: ReadonlySet<UiEvent['kind']> = new Set(['press-stop', 'screen', 'language', 'hidden']);

const EDGE_TEXT: readonly string[] = [
  '',
  '__proto__',
  'constructor',
  '\u{1F680}\u{1F44B}',
  '\u0C24\u0C46\u0C32\u0C41\u0C17\u0C41',
  'w'.repeat(100_000),
];

const text = fc.oneof(fc.constantFrom(...EDGE_TEXT), fc.string({ maxLength: 30 }));
const lang = fc.constantFrom('en' as const, 'te' as const);
const voiceInfo = fc.record({
  lang: fc.constantFrom('en-IN', 'te-IN', 'te', 'en', '', '__proto__', 'hi-IN', '\u{1F680}'),
  localService: fc.boolean(),
});
const voiceList = fc.array(voiceInfo, { maxLength: 5 });
const screenId = fc.constantFrom(
  'gate',
  'check',
  'check-stop',
  'check-none',
  'preview',
  'preview-error',
  'ritual-start',
  'step',
  'finale',
  '',
  'constructor',
);

const passive: fc.Arbitrary<UiEvent> = fc.oneof(
  fc.record({ kind: fc.constant('screen' as const), id: screenId }),
  fc.record({ kind: fc.constant('language' as const), lang }),
  fc.constant({ kind: 'hidden' as const }),
  fc.record({
    kind: fc.constant('text-size' as const),
    size: fc.constantFrom('normal' as const, 'large' as const, 'largest' as const),
  }),
  fc.constant({ kind: 'render' as const }),
  fc.record({ kind: fc.constant('voices' as const), voices: voiceList }),
  fc.constant({ kind: 'end' as const }),
  fc.constant({ kind: 'press-stop' as const }),
);

const anyEvent: fc.Arbitrary<UiEvent> = fc.oneof(
  { weight: 1, arbitrary: fc.record({ kind: fc.constant('press-read' as const), lang, text }) },
  { weight: 4, arbitrary: passive },
);

function drive(events: readonly UiEvent[], voices: readonly VoiceInfo[]) {
  const engine = fakeEngine(voices);
  const controller = createSpeechController(engine);
  const trace: {
    readonly event: UiEvent;
    readonly callsBefore: number;
    readonly callsAfter: number;
  }[] = [];
  for (const event of events) {
    const callsBefore = engine.calls.length;
    switch (event.kind) {
      case 'press-read':
        controller.start(event.text, event.lang);
        break;
      case 'press-stop':
      case 'screen':
      case 'language':
      case 'hidden':
        controller.stop();
        break;
      case 'voices':
        engine.setVoices(event.voices);
        engine.emitVoicesChanged();
        break;
      case 'end':
        engine.finish();
        break;
      case 'text-size':
      case 'render':
        break;
    }
    trace.push({ event, callsBefore, callsAfter: engine.calls.length });
  }
  return { engine, controller, trace };
}

test('inclusive-ui R2.3: P1 with no press on Read aloud the engine records zero speak calls', () => {
  fc.assert(
    fc.property(fc.array(passive, { maxLength: 40 }), voiceList, (events, voices) => {
      const { engine, controller } = drive(events, voices);
      expect(engine.calls.filter((c) => c.type === 'speak')).toEqual([]);
      expect(controller.state()).not.toBe('reading');
    }),
    fcConfig(),
  );
});

test('inclusive-ui R2.3: P1 every speak call happens during a press on Read aloud', () => {
  fc.assert(
    fc.property(fc.array(anyEvent, { maxLength: 40 }), voiceList, (events, voices) => {
      const { engine, trace } = drive(events, voices);
      for (const step of trace) {
        const added = engine.calls.slice(step.callsBefore, step.callsAfter);
        if (step.event.kind !== 'press-read') {
          expect(
            added.some((c) => c.type === 'speak'),
            step.event.kind,
          ).toBe(false);
        } else {
          expect(added.filter((c) => c.type === 'speak').length).toBeLessThanOrEqual(1);
        }
      }
    }),
    fcConfig(),
  );
});

test('inclusive-ui R2.4: P2 after a speak, a stop event records a cancel and nothing is still speaking', () => {
  fc.assert(
    fc.property(fc.array(anyEvent, { maxLength: 40 }), voiceList, (events, voices) => {
      const { engine, trace } = drive(events, voices);
      let lastSpeak = -1;
      for (const step of trace) {
        const added = engine.calls.slice(step.callsBefore, step.callsAfter);
        added.forEach((c, i) => {
          if (c.type === 'speak') lastSpeak = step.callsBefore + i;
        });
        if (STOPS.has(step.event.kind) && lastSpeak >= 0) {
          const cancelAfterSpeak = engine.calls
            .slice(lastSpeak + 1, step.callsAfter)
            .some((c) => c.type === 'cancel');
          expect(cancelAfterSpeak, step.event.kind).toBe(true);
        }
      }
    }),
    fcConfig(),
  );
});

test('inclusive-ui R2.4: P2 after any stop event the controller is idle and the engine is silent', () => {
  fc.assert(
    fc.property(
      fc.array(anyEvent, { maxLength: 30 }),
      fc.constantFrom<UiEvent>(
        { kind: 'press-stop' },
        { kind: 'screen', id: 'step' },
        { kind: 'language', lang: 'te' },
        { kind: 'hidden' },
      ),
      voiceList,
      (events, stop, voices) => {
        const { engine, controller } = drive([...events, stop], voices);
        expect(engine.speaking()).toBe(false);
        expect(controller.state()).toBe('idle');
      },
    ),
    fcConfig(),
  );
});

test('inclusive-ui R2.4: at most one utterance is active at any time', () => {
  fc.assert(
    fc.property(fc.array(anyEvent, { maxLength: 40 }), voiceList, (events, voices) => {
      const { engine } = drive(events, voices);
      let active = 0;
      for (const c of engine.calls) {
        active = c.type === 'cancel' ? 0 : active + 1;
        expect(active).toBeLessThanOrEqual(1);
      }
    }),
    fcConfig(),
  );
});

test('inclusive-ui R2.7: P1 with no engine, any sequence keeps the state unsupported and never throws', () => {
  fc.assert(
    fc.property(fc.array(anyEvent, { maxLength: 30 }), (events) => {
      const controller = createSpeechController(null);
      for (const event of events) {
        if (event.kind === 'press-read') controller.start(event.text, event.lang);
        if (STOPS.has(event.kind)) controller.stop();
      }
      expect(controller.state()).toBe('unsupported');
    }),
    fcConfig(),
  );
});

const LOCAL_BOTH: readonly VoiceInfo[] = [
  { lang: 'en-IN', localService: true },
  { lang: 'te-IN', localService: true },
];

const FIXED: readonly (readonly [readonly UiEvent[], number])[] = [
  [[], 0],
  [[{ kind: 'screen', id: 'gate' }, { kind: 'language', lang: 'te' }, { kind: 'render' }], 0],
  [
    [
      { kind: 'voices', voices: LOCAL_BOTH },
      { kind: 'text-size', size: 'largest' },
    ],
    0,
  ],
  [
    [
      { kind: 'press-read', lang: 'en', text: '' },
      { kind: 'screen', id: 'check' },
    ],
    1,
  ],
  [
    [
      { kind: 'press-read', lang: 'te', text: '\u{1F680}' },
      { kind: 'end' },
      { kind: 'press-read', lang: 'en', text: '__proto__' },
    ],
    2,
  ],
];

test.each(FIXED)(
  'inclusive-ui R2.3: P1 fixed example %# gives the expected speak count',
  (events, count) => {
    const { engine } = drive(events, LOCAL_BOTH);
    expect(engine.calls.filter((c) => c.type === 'speak')).toHaveLength(count);
  },
);
