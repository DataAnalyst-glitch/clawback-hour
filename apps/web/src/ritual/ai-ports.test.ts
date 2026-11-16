// golden-hour-ritual tasks 3.3 and 4.3 support (R2.3, R1.3): the default port and the Failure Drill ports.
// Assumptions (design is silent), reported to the owner:
//  - the default port gives E-KILL-SWITCH; drill=ai-down gives E-AI-INVALID; drill=slow never answers (E-AI-TIMEOUT);
//  - any other drill value, or none, means the default port.
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { createDrillPort, createUnavailablePort, parseDrill, portFor, PortError } from './ai-ports';
import { runExtraction, type Scheduler } from './extraction-port';

function manualScheduler(): { scheduler: Scheduler; fire: () => void } {
  const pending: (() => void)[] = [];
  return {
    scheduler: {
      after(_ms, fn) {
        pending.push(fn);
        return () => {
          pending.length = 0;
        };
      },
    },
    fire: () => {
      for (const fn of pending.splice(0)) fn();
    },
  };
}

const flush = (): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, 0);
  });

test('golden-hour-ritual R2.3: parseDrill reads only the two known values', () => {
  expect(parseDrill('?drill=ai-down')).toBe('ai-down');
  expect(parseDrill('?drill=slow')).toBe('slow');
  expect(parseDrill('drill=slow&x=1')).toBe('slow');
  for (const search of [
    '',
    '?',
    '?drill=',
    '?drill=AI-DOWN',
    '?drill=offline',
    '?x=drill=slow',
    '?drill=__proto__',
  ]) {
    expect(parseDrill(search), search).toBeNull();
  }
});

test('golden-hour-ritual R2.3: any query text gives null or a known drill, and never throws', () => {
  fc.assert(
    fc.property(fc.string({ unit: 'binary', maxLength: 80 }), (search) => {
      const drill = parseDrill(search);
      expect([null, 'ai-down', 'slow']).toContain(drill);
    }),
    fcConfig(),
  );
});

test('golden-hour-ritual R2.3: the default port sends the person to manual entry with the kill-switch code', async () => {
  const outcome = await runExtraction(createUnavailablePort(), 'I lost money', 'en', {
    scheduler: manualScheduler().scheduler,
  });
  expect(outcome).toEqual({ kind: 'manual', code: 'E-KILL-SWITCH' });
  expect(
    await runExtraction(portFor(''), 'x', 'te', { scheduler: manualScheduler().scheduler }),
  ).toEqual({
    kind: 'manual',
    code: 'E-KILL-SWITCH',
  });
});

test('golden-hour-ritual R2.3: drill ai-down gives the manual path', async () => {
  const outcome = await runExtraction(portFor('?drill=ai-down'), 'x', 'en', {
    scheduler: manualScheduler().scheduler,
  });
  expect(outcome).toEqual({ kind: 'manual', code: 'E-AI-INVALID' });
});

test('golden-hour-ritual R2.3: drill slow ends with the time-out code when the limit passes', async () => {
  const clock = manualScheduler();
  let result: unknown = 'pending';
  void runExtraction(createDrillPort('slow'), 'x', 'en', { scheduler: clock.scheduler }).then(
    (o) => {
      result = o;
    },
  );
  await flush();
  expect(result).toBe('pending');
  clock.fire();
  await flush();
  expect(result).toEqual({ kind: 'manual', code: 'E-AI-TIMEOUT' });
});

test('golden-hour-ritual R2.3: a port error carries a code and no user text', () => {
  const error = new PortError('E-RATE-LIMIT');
  expect(error.code).toBe('E-RATE-LIMIT');
  expect(error.message).toBe('E-RATE-LIMIT');
});
