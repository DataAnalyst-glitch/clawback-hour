// Append one event (foundation R8.4 to R8.7). Never mutates the input log; `now` is an argument.
import type { CaseEvent, CaseLog, EventDraft } from './case-event';
import { canonicalJson } from './canonical-json';
import { coreError, type CoreError } from './core-error';
import { hashEvent } from './event-hash';
import { headHash } from './head-hash';
import { err, ok, type Result } from './result';
import { validateDraft } from './validate-draft';

/** Is `draft.id` new, already present with the same type and payload, or present with different content? */
export function classifyId(log: CaseLog, draft: EventDraft): 'new' | 'same' | 'conflict' {
  const existing = log.find((e) => e.id === draft.id);
  if (existing === undefined) return 'new';
  const a = canonicalJson({ type: existing.type, payload: existing.payload });
  const b = canonicalJson({ type: draft.type, payload: draft.payload });
  return a.ok && b.ok && a.value === b.value ? 'same' : 'conflict';
}

export function appendEvent(
  log: CaseLog,
  draft: EventDraft,
  now: number,
): Result<CaseLog, CoreError> {
  const checked = validateDraft(draft);
  if (!checked.ok) return err(checked.error);
  if (!Number.isSafeInteger(now) || now < 0) {
    return err(coreError('E-EVENT-INVALID', { path: 'now' }));
  }
  const d = checked.value;
  const dup = classifyId(log, d);
  if (dup === 'same') return ok(log);
  if (dup === 'conflict') return err(coreError('E-EVENT-CONFLICT'));

  const fields = {
    v: 1,
    seq: log.length,
    id: d.id,
    at: now,
    type: d.type,
    payload: d.payload,
    prevHash: headHash(log),
  } as const;
  const hash = hashEvent(fields);
  if (!hash.ok) return err(hash.error);
  return ok([...log, { ...fields, hash: hash.value } as CaseEvent]);
}
