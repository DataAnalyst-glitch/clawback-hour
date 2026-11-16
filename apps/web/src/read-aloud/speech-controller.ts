// inclusive-ui R2.3, R2.4, R2.6, R2.7, R2.9 (task 3.3): the speech logic over a small engine interface.
// No browser globals here. Speech starts only when `start` is called, and `start` is called only from a button press
// (use-read-aloud.ts). There is no queue: every start cancels first.
import { pickVoice, type VoiceInfo } from './pick-voice';

export type { VoiceInfo } from './pick-voice';

export interface SpeechEngine {
  voices(): readonly VoiceInfo[];
  speak(text: string, lang: string, onEnd: () => void): void;
  cancel(): void;
  /** Returns the function that removes the listener. */
  onVoicesChanged(listener: () => void): () => void;
}

export type ReadState = 'idle' | 'reading' | 'no-voice' | 'unsupported';

export interface SpeechController {
  state(): ReadState;
  start(text: string, lang: 'en' | 'te'): ReadState;
  stop(): void;
  subscribe(listener: () => void): () => void;
  /** Removes the engine listener. The controller is not used afterwards. */
  dispose(): void;
}

export function createSpeechController(engine: SpeechEngine | null): SpeechController {
  const listeners = new Set<() => void>();
  let current: ReadState = engine === null ? 'unsupported' : 'idle';
  let lastLang: 'en' | 'te' = 'en';
  // Each utterance gets a number. A late end from a cancelled utterance carries an old number and is ignored.
  let utterance = 0;

  const set = (next: ReadState): void => {
    if (next === current) return;
    current = next;
    for (const listener of [...listeners]) listener();
  };

  // Voices can arrive after the first press. This only clears the no-voice message; it never speaks.
  const offVoices =
    engine === null
      ? null
      : engine.onVoicesChanged(() => {
          if (current === 'no-voice' && pickVoice(engine.voices(), lastLang) === 'ok') set('idle');
        });

  return {
    state: () => current,
    start: (text, lang) => {
      if (engine === null) return 'unsupported';
      lastLang = lang;
      utterance += 1;
      const mine = utterance;
      engine.cancel();
      if (pickVoice(engine.voices(), lang) === 'no-voice') {
        set('no-voice');
        return current;
      }
      set('reading');
      engine.speak(text, lang, () => {
        if (mine === utterance && current === 'reading') set('idle');
      });
      return current;
    },
    stop: () => {
      if (engine === null) return;
      utterance += 1;
      engine.cancel();
      set('idle');
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    dispose: () => {
      offVoices?.();
      listeners.clear();
    },
  };
}
