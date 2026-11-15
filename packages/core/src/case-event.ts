// Case event types (foundation R8.1, R8.2). The case is an append-only log of these events.

export const GENESIS_HASH = '0'.repeat(64);

export const EVENT_TYPES = [
  'CASE_OPENED',
  'STEP_COMPLETED',
  'FACT_CONFIRMED',
  'DEADLINE_SET',
  'TRACKING_STARTED',
  'CASE_CLOSED',
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const COUNTRIES = ['IN', 'US', 'GB'] as const;
export type Country = (typeof COUNTRIES)[number];

export const FACT_KEYS = ['ack_ref', 'utr', 'amount_range', 'incident_date', 'bank_ref'] as const;
export type FactKey = (typeof FACT_KEYS)[number];

export const CLOSE_REASONS = ['resolved', 'user_closed'] as const;
export type CloseReason = (typeof CLOSE_REASONS)[number];

export interface PayloadByType {
  readonly CASE_OPENED: { readonly country: Country; readonly packVersion: string };
  readonly STEP_COMPLETED: { readonly stepId: string };
  readonly FACT_CONFIRMED: { readonly key: FactKey; readonly value: string };
  readonly DEADLINE_SET: { readonly deadlineId: string; readonly dueAt: number };
  /** Empty payload: no key may be present. */
  readonly TRACKING_STARTED: { readonly [key: string]: never };
  readonly CASE_CLOSED: { readonly reason: CloseReason };
}

export type EventPayload = PayloadByType[EventType];

/** What a caller asks for. `id` is the idempotency key. */
export type EventDraft = {
  [T in EventType]: { readonly id: string; readonly type: T; readonly payload: PayloadByType[T] };
}[EventType];

/** A recorded event. `hash` covers every other field (foundation R8.3). */
export type CaseEvent = {
  [T in EventType]: {
    readonly v: 1;
    readonly seq: number;
    readonly id: string;
    readonly at: number;
    readonly type: T;
    readonly payload: PayloadByType[T];
    readonly prevHash: string;
    readonly hash: string;
  };
}[EventType];

export type CaseLog = readonly CaseEvent[];
