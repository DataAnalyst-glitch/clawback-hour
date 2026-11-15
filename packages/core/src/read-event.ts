// Shape check for one recorded event (foundation R8.1, R8.8, R8.10). Returns a fresh copy or null.
// It checks shape only; links and hashes are checked by verifyChain.
import { EVENT_TYPES, type CaseEvent } from './case-event';
import { validateDraft } from './validate-draft';

const KEYS = ['v', 'seq', 'id', 'at', 'type', 'payload', 'prevHash', 'hash'];
const HEX64 = /^[0-9a-f]{64}$/;

function isPlainObject(v: unknown): v is Record<string, unknown> {
  if (v === null || typeof v !== 'object' || Array.isArray(v)) return false;
  const proto: unknown = Object.getPrototypeOf(v);
  return (
    (proto === Object.prototype || proto === null) && Object.getOwnPropertySymbols(v).length === 0
  );
}

const safeNat = (v: unknown): v is number =>
  typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;

export function readEvent(raw: unknown): CaseEvent | null {
  if (!isPlainObject(raw)) return null;
  const keys = Object.keys(raw);
  if (keys.length !== KEYS.length || !keys.every((k) => KEYS.includes(k))) return null;
  const { v, seq, id, at, type, payload, prevHash, hash } = raw;
  if (v !== 1 || !safeNat(seq) || !safeNat(at)) return null;
  if (typeof prevHash !== 'string' || !HEX64.test(prevHash)) return null;
  if (typeof hash !== 'string' || !HEX64.test(hash)) return null;
  if (typeof type !== 'string' || !(EVENT_TYPES as readonly string[]).includes(type)) return null;
  const draft = validateDraft({ id, type, payload });
  if (!draft.ok) return null;
  return {
    v: 1,
    seq,
    id: draft.value.id,
    at,
    type: draft.value.type,
    payload: draft.value.payload,
    prevHash,
    hash,
  } as CaseEvent;
}
