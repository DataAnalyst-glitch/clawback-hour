// inclusive-ui R2.5, R7.2 (task 3.4): the only file that names the browser speech engine.
// It uses only voices that run on the device (`localService`). It makes no network call.
import { matchesLocale } from './pick-voice';
import type { SpeechEngine } from './speech-controller';

export interface SpeechHost {
  readonly speechSynthesis?: SpeechSynthesis;
}

/** Null means the phone cannot read aloud (E-SPEECH-UNSUPPORTED). */
export function createSpeechEngine(host: SpeechHost): SpeechEngine | null {
  const synth = host.speechSynthesis;
  if (synth === undefined) return null;
  return {
    voices: () =>
      synth.getVoices().map((voice) => ({ lang: voice.lang, localService: voice.localService })),
    speak: (text, lang, onEnd) => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      const local = synth
        .getVoices()
        .find(
          (voice) => voice.localService && matchesLocale(voice.lang, lang === 'te' ? 'te' : 'en'),
        );
      // No local voice: never fall back to the browser default, which may be a network voice (R2.5).
      if (local === undefined) {
        onEnd();
        return;
      }
      utterance.voice = local;
      utterance.onend = onEnd;
      utterance.onerror = onEnd;
      synth.speak(utterance);
    },
    cancel: () => {
      synth.cancel();
    },
    onVoicesChanged: (listener) => {
      synth.addEventListener('voiceschanged', listener);
      return () => {
        synth.removeEventListener('voiceschanged', listener);
      };
    },
  };
}
