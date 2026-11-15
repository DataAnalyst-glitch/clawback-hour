// Shared fast-check arbitraries for core tests, built from the payload table in the foundation design
// (not from the code under test).
import fc from 'fast-check';

export const EVENT_TYPE_LIST = [
  'CASE_OPENED',
  'STEP_COMPLETED',
  'FACT_CONFIRMED',
  'DEADLINE_SET',
  'TRACKING_STARTED',
  'CASE_CLOSED',
] as const;

export const FACT_KEY_LIST = [
  'ack_ref',
  'utr',
  'amount_range',
  'incident_date',
  'bank_ref',
] as const;

export const idArb = fc.stringMatching(/^[A-Za-z0-9_-]{1,64}$/);
export const slugIdArb = fc.stringMatching(/^[a-z0-9.-]{1,48}$/);
/** Single-line text of 1 to 64 characters with no line-break characters. */
export const factValueArb = fc
  .string({ minLength: 1, maxLength: 64 })
  .filter((s) => !/[\n\r\u2028\u2029\u0085\v\f]/.test(s));

export const payloadArbs = {
  CASE_OPENED: fc.record({
    country: fc.constantFrom('IN', 'US', 'GB'),
    packVersion: fc.string({ minLength: 1, maxLength: 32 }),
  }),
  STEP_COMPLETED: fc.record({ stepId: slugIdArb }),
  FACT_CONFIRMED: fc.record({ key: fc.constantFrom(...FACT_KEY_LIST), value: factValueArb }),
  DEADLINE_SET: fc.record({
    deadlineId: slugIdArb,
    dueAt: fc.nat({ max: Number.MAX_SAFE_INTEGER }),
  }),
  TRACKING_STARTED: fc.constant({}),
  CASE_CLOSED: fc.record({ reason: fc.constantFrom('resolved', 'user_closed') }),
} as const;

/** Any valid draft, as plain data. */
export const validDraftArb = fc.constantFrom(...EVENT_TYPE_LIST).chain((type) =>
  fc.record({
    id: idArb,
    type: fc.constant(type),
    payload: payloadArbs[type] as fc.Arbitrary<Record<string, unknown>>,
  }),
);
