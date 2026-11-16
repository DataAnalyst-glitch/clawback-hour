// Properties of ritualTimer (golden-hour-ritual R1.1, R1.4, P7; design.md "ritualTimer").
// Task: golden-hour-ritual task 1.3 (R1.1, R1.4).
// D-1 (16 Nov 2026): ritualTimer is kept and tested; no victim screen shows it.
// The oracle is plain arithmetic written here from the design text. Time is always an argument.
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import type { CoreError } from './core-error';
import type { Result } from './result';
import { RITUAL_DURATION_MS, ritualTimer, type RitualTimer } from './ritual-timer';

const MAX = Number.MAX_SAFE_INTEGER;

// ---- Oracle ----
function oracle(openedAt: number | null, now: number, duration: number): RitualTimer {
  if (openedAt === null) return { elapsedMs: 0, remainingMs: duration, expired: false };
  const elapsed = now >= openedAt ? now - openedAt : 0;
  const expired = elapsed >= duration;
  return { elapsedMs: elapsed, remainingMs: expired ? 0 : duration - elapsed, expired };
}

function okValue(r: Result<RitualTimer, CoreError>): RitualTimer {
  if (!r.ok) throw new Error(`expected ok, got ${r.error.code} at ${r.error.path ?? ''}`);
  return r.value;
}

function errorOf(r: Result<RitualTimer, CoreError>): CoreError {
  if (r.ok) throw new Error('expected an error, got ok');
  return r.error;
}

// ---- Generators ----
// Dense near the 15 minute boundary, and also the whole safe range.
const timeArb = fc.oneof(
  { weight: 3, arbitrary: fc.integer({ min: 0, max: 2_000_000 }) },
  { weight: 1, arbitrary: fc.integer({ min: 0, max: MAX }) },
  { weight: 1, arbitrary: fc.constantFrom(0, 1, MAX, MAX - 1) },
);
const durationArb = fc.oneof(
  { weight: 2, arbitrary: fc.constant(RITUAL_DURATION_MS) },
  { weight: 2, arbitrary: fc.integer({ min: 0, max: 2_000_000 }) },
  { weight: 1, arbitrary: fc.integer({ min: 0, max: MAX }) },
  { weight: 1, arbitrary: fc.constantFrom(0, 1, MAX) },
);

/** Numbers that are not a safe integer >= 0. -0 is not here: it counts as 0. */
const invalidNumberArb: fc.Arbitrary<number> = fc.oneof(
  fc.constantFrom(
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
    -1,
    -0.5,
    0.5,
    1.5,
    2 ** 53,
    2 ** 53 + 2,
    -(2 ** 53),
    1e300,
    -1e300,
    Number.MIN_VALUE,
    Number.MAX_VALUE,
    MAX + 1,
  ),
  fc.integer({ min: -MAX, max: -1 }),
  fc.double({ noNaN: false }).filter((x) => !Number.isSafeInteger(x) || x < 0),
);

describe('ritualTimer (P7): the constant and the clock-free case', () => {
  test('golden-hour-ritual R1.1: the ritual lasts 15 minutes, 900000 ms', () => {
    expect(RITUAL_DURATION_MS).toBe(900_000);
    expect(RITUAL_DURATION_MS).toBe(15 * 60 * 1000);
  });

  test('golden-hour-ritual R1.1: a case that is not opened has elapsed 0, the full duration left, and is not expired', () => {
    fc.assert(
      fc.property(timeArb, durationArb, (now, duration) => {
        expect(okValue(ritualTimer(null, now, duration))).toEqual({
          elapsedMs: 0,
          remainingMs: duration,
          expired: false,
        });
      }),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R1.1: the default duration is RITUAL_DURATION_MS', () => {
    fc.assert(
      fc.property(fc.option(timeArb, { nil: null }), timeArb, (openedAt, now) => {
        expect(ritualTimer(openedAt, now)).toEqual(ritualTimer(openedAt, now, RITUAL_DURATION_MS));
      }),
      fcConfig(),
    );
  });
});

describe('ritualTimer (P7): elapsed, remaining and expired', () => {
  test('golden-hour-ritual R1.4: matches the arithmetic oracle for any valid times', () => {
    fc.assert(
      fc.property(timeArb, timeArb, durationArb, (openedAt, now, duration) => {
        expect(okValue(ritualTimer(openedAt, now, duration))).toEqual(
          oracle(openedAt, now, duration),
        );
      }),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R1.4: remaining plus the smaller of elapsed and duration is always the duration', () => {
    fc.assert(
      fc.property(timeArb, timeArb, durationArb, (openedAt, now, duration) => {
        const t = okValue(ritualTimer(openedAt, now, duration));
        expect(t.remainingMs + Math.min(t.elapsedMs, duration)).toBe(duration);
        expect(t.remainingMs).toBeGreaterThanOrEqual(0);
        expect(t.remainingMs).toBeLessThanOrEqual(duration);
        expect(t.elapsedMs).toBeGreaterThanOrEqual(0);
      }),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R1.4: expired is true exactly when elapsed has reached the duration', () => {
    fc.assert(
      fc.property(timeArb, timeArb, durationArb, (openedAt, now, duration) => {
        const t = okValue(ritualTimer(openedAt, now, duration));
        expect(t.expired).toBe(t.elapsedMs >= duration);
        expect(t.expired).toBe(t.remainingMs === 0);
      }),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R1.4: elapsed never goes down and remaining never goes up as now moves forward', () => {
    fc.assert(
      fc.property(timeArb, timeArb, timeArb, durationArb, (openedAt, a, b, duration) => {
        const early = okValue(ritualTimer(openedAt, Math.min(a, b), duration));
        const late = okValue(ritualTimer(openedAt, Math.max(a, b), duration));
        expect(late.elapsedMs).toBeGreaterThanOrEqual(early.elapsedMs);
        expect(late.remainingMs).toBeLessThanOrEqual(early.remainingMs);
        // Once expired, the timer stays expired: deadlines do not move backwards.
        if (early.expired) expect(late.expired).toBe(true);
      }),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R1.4: a clock that goes backwards gives elapsed 0, never a negative time', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: MAX }),
        fc.nat(),
        durationArb,
        (openedAt, back, duration) => {
          const now = openedAt - 1 - (back % openedAt);
          expect(now).toBeLessThan(openedAt);
          expect(now).toBeGreaterThanOrEqual(0);
          const t = okValue(ritualTimer(openedAt, now, duration));
          expect(t.elapsedMs).toBe(0);
          expect(t.remainingMs).toBe(duration);
          expect(t.expired).toBe(duration === 0);
        },
      ),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R1.1: the boundary is exact at 899999 and 900000 ms for any start time', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2 ** 52 }), (openedAt) => {
        expect(okValue(ritualTimer(openedAt, openedAt + 899_999))).toEqual({
          elapsedMs: 899_999,
          remainingMs: 1,
          expired: false,
        });
        expect(okValue(ritualTimer(openedAt, openedAt + 900_000))).toEqual({
          elapsedMs: 900_000,
          remainingMs: 0,
          expired: true,
        });
        expect(okValue(ritualTimer(openedAt, openedAt + 900_001))).toEqual({
          elapsedMs: 900_001,
          remainingMs: 0,
          expired: true,
        });
      }),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R1.4: the same inputs always give the same answer', () => {
    fc.assert(
      fc.property(fc.option(timeArb, { nil: null }), timeArb, durationArb, (o, now, d) => {
        expect(ritualTimer(o, now, d)).toEqual(ritualTimer(o, now, d));
      }),
      fcConfig(),
    );
  });
});

describe('ritualTimer (P7): invalid input gives E-CONFIG-INVALID and never throws', () => {
  test('golden-hour-ritual R1.4: an invalid now gives E-CONFIG-INVALID with path now', () => {
    fc.assert(
      fc.property(timeArb, invalidNumberArb, durationArb, (openedAt, now, duration) => {
        const e = errorOf(ritualTimer(openedAt, now, duration));
        expect(e).toEqual({ code: 'E-CONFIG-INVALID', path: 'now' });
      }),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R1.4: an invalid openedAt gives E-CONFIG-INVALID with path openedAt', () => {
    fc.assert(
      fc.property(invalidNumberArb, timeArb, durationArb, (openedAt, now, duration) => {
        const e = errorOf(ritualTimer(openedAt, now, duration));
        expect(e).toEqual({ code: 'E-CONFIG-INVALID', path: 'openedAt' });
      }),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R1.4: an invalid durationMs gives E-CONFIG-INVALID with path durationMs', () => {
    fc.assert(
      fc.property(timeArb, timeArb, invalidNumberArb, (openedAt, now, duration) => {
        const e = errorOf(ritualTimer(openedAt, now, duration));
        expect(e).toEqual({ code: 'E-CONFIG-INVALID', path: 'durationMs' });
      }),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R1.4: when several inputs are invalid the error still names one of them and holds no value', () => {
    fc.assert(
      fc.property(invalidNumberArb, invalidNumberArb, invalidNumberArb, (o, now, d) => {
        const e = errorOf(ritualTimer(o, now, d));
        expect(e.code).toBe('E-CONFIG-INVALID');
        expect(['now', 'openedAt', 'durationMs']).toContain(e.path);
        expect(Object.keys(e).sort()).toEqual(['code', 'path']);
      }),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R1.4: a valid call returns ok with exactly elapsedMs, remainingMs and expired', () => {
    fc.assert(
      fc.property(fc.option(timeArb, { nil: null }), timeArb, durationArb, (o, now, d) => {
        const r = ritualTimer(o, now, d);
        expect(r.ok).toBe(true);
        expect(Object.keys(okValue(r)).sort()).toEqual(['elapsedMs', 'expired', 'remainingMs']);
      }),
      fcConfig(),
    );
  });
});

describe('ritualTimer (P7): negative zero counts as zero', () => {
  test('golden-hour-ritual R1.4: -0 as openedAt, now or durationMs gives the same answer as 0, with no -0 in it', () => {
    const cases: readonly [number | null, number, number][] = [
      [-0, -0, 900_000],
      [0, -0, 900_000],
      [-0, 0, 900_000],
      [-0, 5, 900_000],
      [5, -0, 900_000],
      [0, 10, -0],
      [-0, -0, -0],
      [null, 7, -0],
      [null, -0, 900_000],
    ];
    for (const [openedAt, now, duration] of cases) {
      const plain = ritualTimer(
        openedAt === null ? null : Math.abs(openedAt),
        Math.abs(now),
        Math.abs(duration),
      );
      const withNegZero = ritualTimer(openedAt, now, duration);
      expect(withNegZero).toEqual(plain);
      const t = okValue(withNegZero);
      for (const n of [t.elapsedMs, t.remainingMs]) expect(Object.is(n, -0)).toBe(false);
    }
  });
});

describe('ritualTimer (P7): fixed examples and edge values (D105)', () => {
  interface Example {
    readonly name: string;
    readonly args: readonly [number | null, number, number?];
    readonly expected: RitualTimer;
  }
  const FIXED: readonly Example[] = [
    {
      name: 'not opened',
      args: [null, 0],
      expected: { elapsedMs: 0, remainingMs: 900_000, expired: false },
    },
    {
      name: 'not opened, late clock',
      args: [null, 123_456_789],
      expected: { elapsedMs: 0, remainingMs: 900_000, expired: false },
    },
    {
      name: 'opened now',
      args: [1_000, 1_000],
      expected: { elapsedMs: 0, remainingMs: 900_000, expired: false },
    },
    {
      name: 'one second in',
      args: [1_000, 2_000],
      expected: { elapsedMs: 1_000, remainingMs: 899_000, expired: false },
    },
    {
      name: 'one ms before the end',
      args: [1_000, 900_999],
      expected: { elapsedMs: 899_999, remainingMs: 1, expired: false },
    },
    {
      name: 'exactly at the end',
      args: [1_000, 901_000],
      expected: { elapsedMs: 900_000, remainingMs: 0, expired: true },
    },
    {
      name: 'one ms after the end',
      args: [1_000, 901_001],
      expected: { elapsedMs: 900_001, remainingMs: 0, expired: true },
    },
    {
      name: 'clock behind the start',
      args: [1_000, 999],
      expected: { elapsedMs: 0, remainingMs: 900_000, expired: false },
    },
    {
      name: 'clock at zero, start later',
      args: [5_000, 0],
      expected: { elapsedMs: 0, remainingMs: 900_000, expired: false },
    },
    {
      name: 'zero duration',
      args: [0, 0, 0],
      expected: { elapsedMs: 0, remainingMs: 0, expired: true },
    },
    {
      name: 'short duration, inside',
      args: [5, 9, 5],
      expected: { elapsedMs: 4, remainingMs: 1, expired: false },
    },
    {
      name: 'short duration, at the end',
      args: [5, 10, 5],
      expected: { elapsedMs: 5, remainingMs: 0, expired: true },
    },
    {
      name: 'largest safe times',
      args: [0, MAX],
      expected: { elapsedMs: MAX, remainingMs: 0, expired: true },
    },
    {
      name: 'start and clock both at the largest safe time',
      args: [MAX, MAX],
      expected: { elapsedMs: 0, remainingMs: 900_000, expired: false },
    },
    {
      name: 'largest safe duration',
      args: [0, 1, MAX],
      expected: { elapsedMs: 1, remainingMs: MAX - 1, expired: false },
    },
  ];

  test('golden-hour-ritual R1.1: fixed examples give the exact documented timer', () => {
    for (const ex of FIXED) {
      expect({ name: ex.name, timer: okValue(ritualTimer(...ex.args)) }).toEqual({
        name: ex.name,
        timer: ex.expected,
      });
    }
  });

  test('golden-hour-ritual R1.4: fixed invalid numbers are refused for each argument', () => {
    const bad = [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, -1, 1.5, 2 ** 53];
    for (const v of bad) {
      expect(ritualTimer(10, v, 900_000)).toEqual({
        ok: false,
        error: { code: 'E-CONFIG-INVALID', path: 'now' },
      });
      expect(ritualTimer(v, 10, 900_000)).toEqual({
        ok: false,
        error: { code: 'E-CONFIG-INVALID', path: 'openedAt' },
      });
      expect(ritualTimer(10, 10, v)).toEqual({
        ok: false,
        error: { code: 'E-CONFIG-INVALID', path: 'durationMs' },
      });
    }
  });
});
