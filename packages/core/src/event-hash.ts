// Event hash (foundation R8.3): sha256Hex("clawback-hour/event/v1\n" + canonicalJson(event without hash)).
import type { EventPayload, EventType } from './case-event';
import { canonicalJson } from './canonical-json';
import type { CoreError } from './core-error';
import { err, ok, type Result } from './result';
import { sha256Hex } from './sha256-hex';

export interface UnsealedEvent {
  readonly v: 1;
  readonly seq: number;
  readonly id: string;
  readonly at: number;
  readonly type: EventType;
  readonly payload: EventPayload;
  readonly prevHash: string;
}

const PREFIX = 'clawback-hour/event/v1\n';

export function hashEvent(event: UnsealedEvent): Result<string, CoreError> {
  const c = canonicalJson(event);
  if (!c.ok) return err(c.error);
  return ok(sha256Hex(PREFIX + c.value));
}
