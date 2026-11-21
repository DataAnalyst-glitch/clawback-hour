// ui-calm-polish R9.2, R9.18 (Component 9): the step dots. Hook-free. Done dots are buttons; the current dot and
// the not-yet dots are plain spans (not focusable, no click). State shows by shape as well as colour.
// Styles are classes only (app.css, task 3.15); no inline style and no raw colour here.
import type { Translate } from '../i18n/translate';
import type { StepState } from './step-view';

export interface StepStepperProps {
  readonly t: Translate;
  readonly states: readonly StepState[];
  readonly onOpen: (index: number) => void;
}

const STATE_KEY: Readonly<Record<StepState, string>> = {
  done: 'ritual.nav.state.done',
  current: 'ritual.nav.state.current',
  'not-yet': 'ritual.nav.state.notYet',
};
const MARK: Readonly<Record<StepState, string>> = {
  done: '\u2713',
  current: '\u25CF',
  'not-yet': '\u25CB',
};

export function StepStepper({ t, states, onOpen }: StepStepperProps) {
  const total = states.length;
  return (
    <ol className="step-stepper" aria-label={t('ritual.nav.stepperLabel')}>
      {states.map((state, index) => {
        const name = t('ritual.nav.step', {
          current: index + 1,
          total,
          state: t(STATE_KEY[state]),
        });
        const inner = (
          <>
            <span className="sr-only">{name}</span>
            <span className="step-mark" aria-hidden="true">
              {MARK[state]}
            </span>
          </>
        );
        const key = `dot-${String(index)}`;
        if (state === 'done') {
          return (
            <li key={key} className="step-dot step-dot-done">
              <button
                type="button"
                className="step-dot-target"
                onClick={() => {
                  onOpen(index);
                }}
              >
                {inner}
              </button>
            </li>
          );
        }
        if (state === 'current') {
          return (
            <li key={key} className="step-dot step-dot-current">
              <span className="step-dot-target" aria-current="step">
                {inner}
              </span>
            </li>
          );
        }
        return (
          <li key={key} className="step-dot step-dot-not-yet">
            <span className="step-dot-target" aria-disabled="true">
              {inner}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
