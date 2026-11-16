// inclusive-ui R2.3, R2.4, R2.9 (task 3.4): ties the speech controller to React.
// Speech starts only inside `read` and `readEnglish`, which are the button handlers. No effect starts speech.
// Speech stops when the screen or the language changes, when the screen is left, and when the app is hidden.
import type { Pack } from '@clawback/packs';
import { useEffect, useRef, useState } from 'react';
import { CATALOGS } from '../i18n/catalogs';
import { createTranslator, type Translate } from '../i18n/translate';
import { createSpeechEngine } from './speech-adapter';
import { createSpeechController, type ReadState, type SpeechController } from './speech-controller';
import { localeOf, scriptText, whatToRead, type ReadScreen } from './what-to-read';

export interface ReadAloudControls {
  readonly state: ReadState;
  /** True when the English offer was tried and the phone has no English voice either. */
  readonly englishFailed: boolean;
  readonly read: () => void;
  readonly readEnglish: () => void;
  readonly stop: () => void;
}

export function useReadAloud(
  screen: ReadScreen,
  t: Translate,
  pack: Pack | null,
): ReadAloudControls {
  const [state, setState] = useState<ReadState>('idle');
  const [englishFailed, setEnglishFailed] = useState(false);
  const controller = useRef<SpeechController | undefined>(undefined);
  const locale = localeOf(t);
  const screenKey = screen.id === 'step' ? `step:${screen.stepId}` : screen.id;

  // The controller exists only in the browser. In a server render the state stays idle.
  useEffect(() => {
    const made = createSpeechController(createSpeechEngine(window));
    controller.current = made;
    setState(made.state());
    const off = made.subscribe(() => {
      setState(made.state());
    });
    return () => {
      off();
      made.stop();
      made.dispose();
      controller.current = undefined;
    };
  }, []);

  // A new screen or a new language stops speech at once.
  useEffect(() => {
    return () => {
      controller.current?.stop();
    };
  }, [screenKey, locale]);

  // Going to the background stops speech.
  useEffect(() => {
    const onVisibility = (): void => {
      if (document.visibilityState === 'hidden') controller.current?.stop();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return {
    state,
    englishFailed,
    read: () => {
      setEnglishFailed(false);
      const script = whatToRead(screen, t, pack);
      controller.current?.start(scriptText(script), script.lang);
    },
    readEnglish: () => {
      const script = whatToRead(screen, createTranslator(CATALOGS, 'en'), pack);
      const result = controller.current?.start(scriptText(script), 'en');
      setEnglishFailed(result === 'no-voice');
    },
    stop: () => {
      controller.current?.stop();
    },
  };
}
