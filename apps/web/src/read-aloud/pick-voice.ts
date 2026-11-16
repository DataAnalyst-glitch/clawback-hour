// inclusive-ui R2.5, R2.6, P4 (task 3.2): is there a voice on this device for the language? Pure.
// Only voices that run on the device count (`localService`). A cloud voice would send the text to a server.

export interface VoiceInfo {
  readonly lang: string;
  readonly localService: boolean;
}

export type VoiceChoice = 'ok' | 'no-voice';

/** True when `lang` is the locale code, or the code followed by `-` or `_` (case does not matter). */
export function matchesLocale(lang: string, locale: 'en' | 'te'): boolean {
  const text = lang.toLowerCase();
  return text === locale || text.startsWith(`${locale}-`) || text.startsWith(`${locale}_`);
}

export function pickVoice(voices: readonly VoiceInfo[], locale: 'en' | 'te'): VoiceChoice {
  return voices.some((voice) => voice.localService && matchesLocale(voice.lang, locale))
    ? 'ok'
    : 'no-voice';
}
