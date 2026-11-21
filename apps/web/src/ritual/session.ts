// golden-hour-ritual R1.1, R1.2, R1.3, R6.1, R6.2, R6.3 (task 2.8): the ritual session as a pure reducer.
// The case is the event log (core). Values with no fact key (bank, beneficiary, payment mode, scam type, exact
// amount) stay in `details` in memory (design C2). `now` is an argument; nothing here reads a clock, storage or
// the network. An invalid or denied command leaves the log and details unchanged and sets `error` (a code and
// a field name only, never a value). The same command twice adds no event.
import {
  applyAction,
  initialState,
  isBound,
  maskSensitive,
  nextStep,
  reduceCase,
  coreError,
  ritualProgress,
  selectHelpline,
  type CaseLog,
  type CaseState,
  type CoreError,
  type CoreErrorCode,
  type Country,
  type EventDraft,
  type Helpline,
  type MachineConfig,
  type RefFormat,
  type Result,
  type RitualProgress,
  type StepDef,
  err,
  ok,
} from '@clawback/core';
import { toAmountRange } from './amount-range';
import { confirmField } from './confirm-field';
import { DETAIL_KEYS, editField, isDetailKey, type Details, type MutableDetails } from './details';
import { factDrafts } from './fact-drafts';
import { isSensitiveValue } from './sensitive-value';

const MAX_VALUE_LENGTH = 64;
const LINE_BREAK = /[\n\r\u2028\u2029\u0085\v\f]/;
const OPEN_ID = 'open-1';

export interface SessionInit {
  readonly config: MachineConfig;
  readonly formats: readonly RefFormat[];
  readonly country: Country;
  readonly packVersion: string;
}

export type SessionErrorCode = CoreErrorCode | 'E-VALIDATION';

export interface SessionError {
  readonly code: SessionErrorCode;
  readonly field?: string;
}

export interface Session extends SessionInit {
  readonly log: CaseLog;
  readonly details: Details;
  readonly ackRef?: string;
  readonly error?: SessionError;
}

export type Command =
  | { readonly type: 'open' }
  | { readonly type: 'completeStep'; readonly stepId: string }
  | { readonly type: 'proposeFields'; readonly fields: Details }
  | { readonly type: 'editField'; readonly key: string; readonly value: string }
  | { readonly type: 'confirmField'; readonly key: string; readonly value: string }
  /** Typing: edits the value, then confirms it if it passes the same checks. A failed check sets no error. */
  | { readonly type: 'enterField'; readonly key: string; readonly value: string }
  | { readonly type: 'enterAck'; readonly value: string }
  | { readonly type: 'dismissError' };

export interface SessionView {
  readonly opened: boolean;
  readonly helpline: Helpline;
  readonly next: StepDef | null;
  readonly progress: RitualProgress;
  readonly bound: boolean;
  readonly completedSteps: readonly string[];
  readonly details: Details;
  readonly ackRef?: string;
  readonly error?: SessionError;
}

function make(
  init: SessionInit,
  log: CaseLog,
  details: Details,
  ackRef: string | undefined,
  error: SessionError | undefined,
): Session {
  return {
    config: init.config,
    formats: init.formats,
    country: init.country,
    packVersion: init.packVersion,
    log,
    details,
    ...(ackRef === undefined ? {} : { ackRef }),
    ...(error === undefined ? {} : { error }),
  };
}

function failed(session: Session, code: SessionErrorCode, field?: string): Session {
  const error: SessionError = field === undefined ? { code } : { code, field };
  return make(session, session.log, session.details, session.ackRef, error);
}

function succeeded(session: Session, log: CaseLog, details: Details, ackRef?: string): Session {
  return make(session, log, details, ackRef, undefined);
}

export function startSession(init: SessionInit): Session {
  return make(init, [], {}, undefined, undefined);
}

/** Rebuilds a session from a stored log. The log is verified first; confirmed facts are restored as details. */
export function restoreSession(init: SessionInit, log: CaseLog): Result<Session, CoreError> {
  const state = reduceCase(log, init.config);
  if (!state.ok) return err(state.error);
  const details: MutableDetails = {};
  const { utr, incident_date: incidentDate, ack_ref: ackRef } = state.value.facts;
  if (utr !== undefined) details.reference = { value: utr, status: 'confirmed' };
  if (incidentDate !== undefined) {
    details.incidentTime = { value: incidentDate, status: 'confirmed' };
  }
  return ok(make(init, log, details, ackRef, undefined));
}

function stateOf(session: Session): Result<CaseState, CoreError> {
  return reduceCase(session.log, session.config);
}

function lastAt(log: CaseLog): number {
  return log.at(-1)?.at ?? 0;
}

function applyDraft(
  session: Session,
  log: CaseLog,
  draft: EventDraft,
  now: number,
): Result<CaseLog, CoreError> {
  // Checked here, before the clock is held at the last event time, so a bad `now` is never hidden.
  if (!Number.isSafeInteger(now) || now < 0)
    return err(coreError('E-EVENT-INVALID', { path: 'now' }));
  return applyAction(log, draft, Math.max(now, lastAt(log)), session.config);
}

function draftId(prefix: string, text: string): string {
  return `${prefix}-${text.replaceAll('.', '_')}`;
}

export function paymentModeOf(details: Details): string {
  const field = details.paymentMode;
  return field === undefined ? '' : field.value.trim().toLowerCase();
}

function cutValue(text: string): string {
  if (text.length <= MAX_VALUE_LENGTH) return text;
  const cut = text.slice(0, MAX_VALUE_LENGTH);
  const last = cut.charCodeAt(cut.length - 1);
  return last >= 0xd800 && last <= 0xdbff ? cut.slice(0, -1) : cut;
}

function isProposable(value: string): boolean {
  return (
    value.length >= 1 &&
    value.length <= MAX_VALUE_LENGTH &&
    !LINE_BREAK.test(value) &&
    !isSensitiveValue(value)
  );
}

function merge(current: Details, proposed: Details): Details {
  const out: MutableDetails = {};
  for (const key of DETAIL_KEYS) {
    if (Object.hasOwn(current, key)) {
      const field = current[key];
      if (field !== undefined) out[key] = { ...field };
    }
  }
  for (const key of DETAIL_KEYS) {
    if (!Object.hasOwn(proposed, key)) continue;
    const candidate = proposed[key];
    if (candidate === undefined || !isProposable(candidate.value)) continue;
    const existing = current[key];
    // A value the person confirmed or edited is never replaced by a proposal.
    if (existing !== undefined && existing.status !== 'proposed') continue;
    out[key] = { value: candidate.value, status: 'proposed' };
  }
  return out;
}

/** Stores the facts that are not in the log yet. Ids are `fact-<log length>`, so they are always new. */
function persistFacts(
  session: Session,
  details: Details,
  ackRef: string | undefined,
  now: number,
): Result<CaseLog, SessionError> {
  const state = stateOf(session);
  if (!state.ok) return err({ code: state.error.code });
  const drafts = factDrafts(details, ackRef, session.log.length);
  if (!drafts.ok) return err({ code: 'E-VALIDATION', field: drafts.error.field });
  const facts = state.value.facts;
  let log = session.log;
  for (const draft of drafts.value) {
    if (draft.type !== 'FACT_CONFIRMED') continue;
    if (facts[draft.payload.key] === draft.payload.value) continue;
    const next = applyDraft(
      session,
      log,
      { id: `fact-${String(log.length)}`, type: 'FACT_CONFIRMED', payload: draft.payload },
      now,
    );
    if (!next.ok) return err({ code: next.error.code });
    log = next.value;
  }
  return ok(log);
}

function openedState(session: Session): Result<CaseState, SessionError> {
  const state = stateOf(session);
  if (!state.ok) return err({ code: state.error.code });
  if (state.value.phase === 'NOT_STARTED') return err({ code: 'E-TRANSITION-DENIED' });
  return ok(state.value);
}

function withError(session: Session, error: SessionError): Session {
  return failed(session, error.code, error.field);
}

export function step(session: Session, command: Command, now: number): Session {
  switch (command.type) {
    case 'open': {
      const next = applyDraft(
        session,
        session.log,
        {
          id: OPEN_ID,
          type: 'CASE_OPENED',
          payload: { country: session.country, packVersion: session.packVersion },
        },
        now,
      );
      return next.ok
        ? succeeded(session, next.value, session.details, session.ackRef)
        : failed(session, next.error.code);
    }
    case 'completeStep': {
      const next = applyDraft(
        session,
        session.log,
        {
          id: draftId('step', command.stepId),
          type: 'STEP_COMPLETED',
          payload: { stepId: command.stepId },
        },
        now,
      );
      return next.ok
        ? succeeded(session, next.value, session.details, session.ackRef)
        : failed(session, next.error.code);
    }
    case 'proposeFields':
      return succeeded(
        session,
        session.log,
        merge(session.details, command.fields),
        session.ackRef,
      );
    case 'editField': {
      if (!isDetailKey(command.key)) return failed(session, 'E-VALIDATION', 'key');
      const value = cutValue(maskSensitive(command.value).text);
      return succeeded(
        session,
        session.log,
        editField(session.details, command.key, value),
        session.ackRef,
      );
    }
    case 'enterField': {
      const edited = step(
        session,
        { type: 'editField', key: command.key, value: command.value },
        now,
      );
      if (edited.error !== undefined || !isDetailKey(command.key)) return edited;
      const kept = edited.details[command.key]?.value ?? '';
      const confirmed = step(edited, { type: 'confirmField', key: command.key, value: kept }, now);
      return confirmed.error === undefined ? confirmed : edited;
    }
    case 'confirmField': {
      const opened = openedState(session);
      if (!opened.ok) return withError(session, opened.error);
      if (command.key === 'amount' && !toAmountRange(command.value).ok) {
        return failed(session, 'E-VALIDATION', 'amount');
      }
      const confirmed = confirmField(session.details, command.key, command.value, {
        paymentMode: paymentModeOf(session.details),
        formats: session.formats,
      });
      if (!confirmed.ok) return failed(session, 'E-VALIDATION', confirmed.error.field);
      const saved = persistFacts(session, confirmed.value, session.ackRef, now);
      if (!saved.ok) return withError(session, saved.error);
      return succeeded(session, saved.value, confirmed.value, session.ackRef);
    }
    case 'enterAck': {
      const opened = openedState(session);
      if (!opened.ok) return withError(session, opened.error);
      const saved = persistFacts(session, session.details, command.value, now);
      if (!saved.ok) return withError(session, saved.error);
      return succeeded(session, saved.value, session.details, command.value);
    }
    case 'dismissError':
      return succeeded(session, session.log, session.details, session.ackRef);
  }
}

export function sessionView(session: Session): SessionView {
  const reduced = stateOf(session);
  const state = reduced.ok ? reduced.value : initialState();
  const completed = state.completedSteps;
  return {
    opened: state.phase !== 'NOT_STARTED',
    helpline: selectHelpline(state, session.config),
    next: nextStep(completed, session.config),
    progress: ritualProgress(completed, session.config),
    bound: isBound(completed, session.config),
    completedSteps: completed,
    details: session.details,
    ...(session.ackRef === undefined ? {} : { ackRef: session.ackRef }),
    ...(session.error === undefined ? {} : { error: session.error }),
  };
}
