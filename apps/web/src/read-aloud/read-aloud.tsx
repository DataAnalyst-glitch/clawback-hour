// inclusive-ui R2.1, R2.6, R2.7, R2.9 (task 3.4): the Read aloud button of a victim screen, with its no-voice path.
// Speech starts only when the person presses the button. "Reading now." is said once in the live region.
import { Button } from '@clawback/ui-kit';
import { ReadAloudButton } from '@clawback/ui-kit/read-aloud-button';
import type { Pack } from '@clawback/packs';
import { useEffect } from 'react';
import { useAnnounce } from '../a11y/announcer';
import type { Translate } from '../i18n/translate';
import { useReadAloud } from './use-read-aloud';
import { localeOf, type ReadScreen } from './what-to-read';

export function ReadAloud({
  t,
  screen,
  pack = null,
}: {
  readonly t: Translate;
  readonly screen: ReadScreen;
  readonly pack?: Pack | null;
}) {
  const { state, englishFailed, read, readEnglish, stop } = useReadAloud(screen, t, pack);
  const announce = useAnnounce();

  useEffect(() => {
    if (state === 'reading') announce(t('read.reading'));
  }, [state, announce]);

  const noEnglishOffer = englishFailed || localeOf(t) === 'en';
  return (
    <div className="read-aloud">
      <ReadAloudButton
        state={state}
        labels={{ read: t('read.button'), stop: t('read.stop') }}
        onRead={read}
        onStop={stop}
      />
      {state === 'no-voice' && (
        <>
          <p>{noEnglishOffer ? t('read.unsupported') : t('read.noVoice')}</p>
          {!noEnglishOffer && (
            <Button variant="secondary" onClick={readEnglish}>
              {t('read.noVoice.english')}
            </Button>
          )}
        </>
      )}
      {state === 'unsupported' && <p className="hint">{t('read.unsupported')}</p>}
    </div>
  );
}
