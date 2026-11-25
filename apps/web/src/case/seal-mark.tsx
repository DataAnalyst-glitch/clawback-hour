// seal-crack R1 to R6 (design: Components and Interfaces): the broken-seal mark shared by the seal screen and the
// judge seal. It draws one crack and one stamp from the check result alone, keeps one polite live region, and
// holds the sound toggle. The sound flag is passed in and lives in memory only; nothing is written to storage.
import { useEffect } from 'react';
import type { Translate } from '../i18n/translate';
import './paper.css';
import { canPlay, playWaxCrack, type WindowWithAudio } from './wax-crack';

export interface SealMarkProps {
  readonly t: Translate;
  readonly broken: boolean;
  /** Goes up on each check or tamper run, so each check is announced and played once. */
  readonly checkId: number;
  readonly soundOn: boolean;
  readonly onSound: (on: boolean) => void;
  /** The window, passed in so a test can supply a fake. Defaults to the real window when there is one. */
  readonly win?: WindowWithAudio;
}

function defaultWindow(): WindowWithAudio | null {
  return typeof window === 'undefined' ? null : window;
}

export function SealMark({ t, broken, checkId, soundOn, onSound, win }: SealMarkProps) {
  const audioWin = win ?? defaultWindow();
  const audio = audioWin !== null && canPlay(audioWin);

  // R6.1, R6.2: one play per failed check, only with the toggle on. A returned code is not shown; visuals stay (R6.5).
  useEffect(() => {
    if (!broken || !soundOn || audioWin === null) return;
    playWaxCrack(audioWin);
    // The effect is keyed on the check, not on the toggle or the window, so one check plays once.
  }, [checkId, broken]);

  return (
    <div className="seal-mark">
      {audio && (
        <button
          type="button"
          className="button"
          aria-pressed={soundOn}
          onClick={() => {
            onSound(!soundOn);
          }}
        >
          {t('seal.sound.label')}: {soundOn ? t('seal.sound.on') : t('seal.sound.off')}
        </button>
      )}
      {broken && (
        <>
          <svg
            className="seal-crack"
            aria-hidden="true"
            focusable="false"
            viewBox="0 0 160 20"
            preserveAspectRatio="none"
          >
            <path d="M0 10 L30 4 L55 14 L85 6 L110 15 L135 5 L160 11" />
          </svg>
          <p className="seal-broken-stamp">{t('seal.broken.stamp')}</p>
        </>
      )}
      <div
        role="status"
        aria-live="polite"
        className="visually-hidden"
        key={checkId}
        data-check-id={checkId}
      >
        {broken ? t('seal.broken.announce') : ''}
      </div>
    </div>
  );
}
