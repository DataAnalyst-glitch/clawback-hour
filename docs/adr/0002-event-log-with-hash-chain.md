# ADR 0002: The case is an append-only event log with a hash chain

Status: accepted. Source: D89(a) and D89(b) in [DECISIONS.md](../DECISIONS.md), with D79 (idempotency) and D82 (export and import).

## Context

A case changes over time: facts are confirmed, steps are done, replies arrive, deadlines are set. A plain mutable record cannot show how it got to its current state. It also makes "tap twice" bugs and tampering hard to detect. A seal over a snapshot would not cover the history.

## Decision

- Store the case as an append-only log of typed events in `packages/core`.
- Each event carries the SHA-256 of the previous event, forming a hash chain.
- The current state is a pure reducer over the log. Core does no input or output and takes the time as an argument.
- The golden-hour and Case Board transitions are an explicit finite state machine.
- Model-based property tests (fast-check) run random action sequences against a simple reference model. They check that the helpline is always reachable, no step is done before its prerequisite, deadlines never move backwards, and replaying the log gives the same state.

## Consequences

- The Case Seal covers the whole history, not only the last snapshot. Editing an old event breaks the chain.
- Replaying the log gives the same state, which makes idempotency, export, import and undo straightforward.
- The log grows with each step. For a single case the size is small.
- Every new kind of event needs a reducer branch and a property test, so adding a feature costs a little more.
- The seal shows that a record was not edited. It does not show that the facts in it are true.

Evidence: `packages/core` and its `*.prop.test.ts` files, [ARCHITECTURE.md](../ARCHITECTURE.md).
