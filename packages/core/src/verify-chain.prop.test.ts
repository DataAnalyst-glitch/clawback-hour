// P5, P6 (and the verifyChain half of P4) for the hash chain, plus headHash (foundation R8.9).
// Logs are forged by re-hashing per R8.3 (test/log-fixtures.ts); expectations come from the rules.
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { clone, draftRunArb, forgeLog, seal, type DraftRun } from '../../../test/log-fixtures';
import { GENESIS_HASH, type CaseEvent, type CaseLog, type EventDraft } from './case-event';
import { headHash } from './head-hash';
import { verifyChain } from './verify-chain';

const nonEmptyRun: fc.Arbitrary<DraftRun> = draftRunArb(8).filter((r) => r.drafts.length > 0);
const logArb = (min = 1): fc.Arbitrary<CaseLog> =>
  draftRunArb(8)
    .filter((r) => r.drafts.length >= min)
    .map((r) => forgeLog(r.drafts, r.times));

function expectBroken(log: unknown, maxIndex: number): void {
  const r = verifyChain(log as CaseLog);
  expect(r.ok).toBe(false);
  if (!r.ok) {
    expect(r.error.code).toBe('E-CHAIN-BROKEN');
    expect(r.error.index).toBeDefined();
    expect(r.error.index as number).toBeLessThanOrEqual(maxIndex);
  }
}

describe('verifyChain: valid logs (P4)', () => {
  test('foundation R8.8: a correctly forged log passes, including the empty log', () => {
    expect(verifyChain([])).toEqual({ ok: true, value: true });
    fc.assert(
      fc.property(nonEmptyRun, ({ drafts, times }) => {
        expect(verifyChain(forgeLog(drafts, times))).toEqual({ ok: true, value: true });
      }),
      fcConfig(),
    );
  });
});

type Field = 'v' | 'seq' | 'id' | 'at' | 'type' | 'payload' | 'prevHash' | 'hash';
const FIELDS: readonly Field[] = ['v', 'seq', 'id', 'at', 'type', 'payload', 'prevHash', 'hash'];

/** A different value for each field, so the event really changes. */
function changed(e: CaseEvent, field: Field): unknown {
  switch (field) {
    case 'v':
      return 2;
    case 'seq':
      return e.seq + 1;
    case 'id':
      return `${e.id}-x`;
    case 'at':
      return e.at + 1;
    case 'type':
      return e.type === 'CASE_CLOSED' ? 'TRACKING_STARTED' : 'CASE_CLOSED';
    case 'payload':
      return e.type === 'CASE_CLOSED' ? {} : { reason: 'resolved' };
    case 'prevHash':
      return e.prevHash === GENESIS_HASH ? 'f'.repeat(64) : GENESIS_HASH;
    case 'hash':
      return e.hash.startsWith('a') ? `b${e.hash.slice(1)}` : `a${e.hash.slice(1)}`;
  }
}

describe('verifyChain: single-field tampering (P5)', () => {
  test('foundation R11.3: changing any field of any event fails at that index or earlier', () => {
    fc.assert(
      fc.property(logArb(), fc.nat(), fc.constantFrom(...FIELDS), (log, pick, field) => {
        const i = pick % log.length;
        const copy = clone(log) as unknown as Record<string, unknown>[];
        (copy[i] as Record<string, unknown>)[field] = changed(log[i] as CaseEvent, field);
        expectBroken(copy, i);
      }),
      fcConfig(),
    );
  });

  test('foundation R8.8: removing a field or adding an unknown one is detected', () => {
    fc.assert(
      fc.property(logArb(), fc.nat(), fc.constantFrom(...FIELDS), (log, pick, field) => {
        const i = pick % log.length;
        const missing = clone(log) as unknown as Record<string, unknown>[];
        const { [field]: _gone, ...rest } = missing[i] as Record<string, unknown>;
        missing[i] = rest;
        expectBroken(missing, i);
        const extra = clone(log) as unknown as Record<string, unknown>[];
        (extra[i] as Record<string, unknown>)['note'] = 'x';
        expectBroken(extra, i);
      }),
      fcConfig(),
    );
  });

  test('foundation R8.8: a re-hashed edit still breaks the link to the next event', () => {
    fc.assert(
      fc.property(logArb(2), fc.nat(), (log, pick) => {
        const i = pick % (log.length - 1); // never the last event
        const old = log[i] as CaseEvent;
        const { hash: _oldHash, ...fields } = old;
        const edited = seal({ ...fields, at: old.at + 1 });
        const copy = [...log];
        copy[i] = edited;
        expectBroken(copy, i + 1);
      }),
      fcConfig(),
    );
  });
});

describe('verifyChain and headHash: structural edits (P6)', () => {
  test('foundation R11.3: reordering two events is detected', () => {
    fc.assert(
      fc.property(logArb(2), fc.nat(), fc.nat(), (log, a, b) => {
        const i = a % log.length;
        const j = (i + 1 + (b % (log.length - 1))) % log.length; // j != i
        const copy = [...log];
        copy[i] = log[j] as CaseEvent;
        copy[j] = log[i] as CaseEvent;
        expectBroken(copy, Math.min(i, j));
      }),
      fcConfig(),
    );
  });

  test('foundation R11.3: deleting a non-final event is detected', () => {
    fc.assert(
      fc.property(logArb(2), fc.nat(), (log, pick) => {
        const i = pick % (log.length - 1);
        const copy = log.filter((_, k) => k !== i);
        expectBroken(copy, i);
      }),
      fcConfig(),
    );
  });

  test('foundation R11.3: inserting an event, even a well-formed one, is detected', () => {
    fc.assert(
      fc.property(logArb(1), fc.nat(), (log, pick) => {
        const j = pick % log.length; // insert before an existing event
        const prev = j === 0 ? undefined : log[j - 1];
        const extra = seal({
          v: 1,
          seq: j,
          id: 'inserted',
          at: 1,
          type: 'TRACKING_STARTED',
          payload: {},
          prevHash: prev === undefined ? GENESIS_HASH : prev.hash,
        });
        const copy = [...log.slice(0, j), extra, ...log.slice(j)];
        expectBroken(copy, j + 1);
      }),
      fcConfig(),
    );
  });

  test('foundation R8.9: headHash is the genesis hash or the last hash; cutting or growing the tail changes it', () => {
    expect(headHash([])).toBe(GENESIS_HASH);
    fc.assert(
      fc.property(logArb(1), (log) => {
        expect(headHash(log)).toBe((log[log.length - 1] as CaseEvent).hash);
        const cut = log.slice(0, -1);
        expect(headHash(cut)).not.toBe(headHash(log));
        expect(verifyChain(cut).ok).toBe(true); // a chain alone cannot see a cut tail, the head hash does
        const extra: EventDraft = { id: 'tail', type: 'TRACKING_STARTED', payload: {} };
        const grown = forgeLog([extra], [1], log);
        expect(verifyChain(grown).ok).toBe(true);
        expect(headHash(grown)).not.toBe(headHash(log));
      }),
      fcConfig(),
    );
  });
});
