// Import of untrusted data (foundation R8.10): shape first (E-EVENT-INVALID), then the chain
// (E-CHAIN-BROKEN). Returns a fresh copy. Errors carry an index only, never input text.
import type { CaseEvent, CaseLog } from './case-event';
import { coreError, type CoreError } from './core-error';
import { readEvent } from './read-event';
import { err, ok, type Result } from './result';
import { verifyChain } from './verify-chain';

export function parseLog(input: unknown): Result<CaseLog, CoreError> {
  if (!Array.isArray(input)) return err(coreError('E-EVENT-INVALID'));
  const items: readonly unknown[] = input;
  const events: CaseEvent[] = [];
  for (let i = 0; i < items.length; i += 1) {
    const e = readEvent(items[i]);
    if (e === null) return err(coreError('E-EVENT-INVALID', { index: i }));
    events.push(e);
  }
  const chain = verifyChain(events);
  if (!chain.ok) return err(chain.error);
  return ok(events);
}
