// ui-final-polish task 1.7 (R8.3, R8.4): Feature: ui-final-polish, Property 8: Install is offered once.
// Expected RED until task 3.8 (./use-install-prompt does not exist yet).
// Contract (design.md C8, assumptions flagged in the task note): `installModel(state, event)` is a pure reducer over
// InstallState `{ offered: boolean }` and events `{ type: 'offered' | 'installed' | 'prompted' | 'dismissed' }`.
//   offered   -> { offered: true }   (the browser gave an install event)
//   installed, prompted, dismissed -> { offered: false }   (the saved event is cleared whatever the answer)
// An event with any other type returns the state unchanged. The button shows only while `offered` is true.
// The "tap" driver below mirrors design: install() calls event.prompt() once, then clears the offer.
// **Validates: Requirements 8.3, 8.4**
import * as fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { installModel } from './use-install-prompt';

type Kind = 'offered' | 'installed' | 'prompted' | 'dismissed';
const KINDS: readonly Kind[] = ['offered', 'installed', 'prompted', 'dismissed'];
type Step = Kind | 'tap';

const START = { offered: false } as const;

function apply(steps: readonly Step[]): { offered: boolean; prompts: number; offers: number } {
  let state: { readonly offered: boolean } = START;
  let prompts = 0;
  let offers = 0;
  for (const step of steps) {
    if (step === 'tap') {
      // install(): prompt only while an offer is saved, then clear it.
      if (state.offered) {
        prompts += 1;
        state = installModel(state, { type: 'prompted' });
      }
      continue;
    }
    if (step === 'offered') offers += 1;
    state = installModel(state, { type: step });
  }
  return { offered: state.offered, prompts, offers };
}

/** Independent reference: offered is true only if the last event that matters was `offered` (a tap with an offer clears it). */
function referenceOffered(steps: readonly Step[]): boolean {
  let offered = false;
  for (const step of steps) {
    if (step === 'offered') offered = true;
    else offered = false;
  }
  return offered;
}

const steps = fc.array(fc.constantFrom<Step>(...KINDS, 'tap'), { maxLength: 40 });

test('ui-final-polish R8.3: canInstall (offered) is true only after an unconsumed offer', () => {
  fc.assert(
    fc.property(steps, (sequence) => {
      expect(apply(sequence).offered).toBe(referenceOffered(sequence));
    }),
    fcConfig(),
  );
});

test('ui-final-polish R8.4: prompt is called at most once per offer, and never without one', () => {
  fc.assert(
    fc.property(steps, (sequence) => {
      const { prompts, offers } = apply(sequence);
      expect(prompts).toBeLessThanOrEqual(offers);
    }),
    fcConfig(),
  );
});

test('ui-final-polish R8.4: a second install() right after the first does nothing', () => {
  fc.assert(
    fc.property(steps, (prefix) => {
      const once = apply([...prefix, 'offered', 'tap']);
      const twice = apply([...prefix, 'offered', 'tap', 'tap']);
      expect(twice.prompts).toBe(once.prompts);
      expect(twice.offered).toBe(false);
    }),
    fcConfig(),
  );
});

test('ui-final-polish R8.3: with no event ever offered, nothing is shown and install() does nothing', () => {
  fc.assert(
    fc.property(
      fc.array(fc.constantFrom<Step>('installed', 'prompted', 'dismissed', 'tap'), {
        maxLength: 30,
      }),
      (s) => {
        const out = apply(s);
        expect(out.offered).toBe(false);
        expect(out.prompts).toBe(0);
      },
    ),
    fcConfig(),
  );
});

test('ui-final-polish R8.4: whatever the answer (installed, dismissed, prompted), the offer is cleared', () => {
  for (const kind of ['installed', 'prompted', 'dismissed'] as const) {
    expect(installModel({ offered: true }, { type: kind })).toEqual({ offered: false });
  }
});

test('ui-final-polish R8.3: a new offer after a dismissal shows the button again', () => {
  expect(apply(['offered', 'dismissed', 'offered']).offered).toBe(true);
});

test('ui-final-polish R8.3: the reducer is total over odd event types and never mutates its input', () => {
  const odd = [
    '',
    '__proto__',
    'constructor',
    'toString',
    'x'.repeat(5000),
    '\u{1F47B}',
    'Offered',
  ];
  for (const type of odd) {
    for (const offered of [true, false]) {
      const state = Object.freeze({ offered });
      const copy = structuredClone(state);
      const next = installModel(state, { type } as never);
      expect(next).toEqual(copy);
      expect(state).toEqual(copy);
    }
  }
});

test('ui-final-polish R8.3: the reducer is deterministic for the same state and event', () => {
  fc.assert(
    fc.property(fc.boolean(), fc.constantFrom(...KINDS), (offered, type) => {
      expect(installModel({ offered }, { type })).toEqual(installModel({ offered }, { type }));
    }),
    fcConfig(),
  );
});
