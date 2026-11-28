# ADR 0003: AI runs only in one client adapter

Status: accepted. Source: D100(a), D100(b), D100(c), D100(k) in [DECISIONS.md](../DECISIONS.md).

## Context

The app needs help with messy pasted text, but a model can be wrong, can be attacked through the text it reads, and can leak what it is given. An AI key on a server would also be a secret to protect and a bill to cap. The core logic must stay predictable and testable.

## Decision

- Use Firebase AI Logic hybrid inference. Run on the device first when the browser supports it, and use the cloud otherwise. App Check protects the cloud calls.
- All AI calls live in one adapter module, `apps/web/src/ai/`. Nothing in `packages/core` calls AI.
- No AI key sits on any server. There is no server function that calls AI.
- Masking of phone, account and card identifiers is deterministic code. It runs on the device before any cloud call. It is never an AI step.
- The cloud model name is read from Remote Config, with one fallback default so the app still works when Remote Config cannot be reached.
- If AI fails, times out or is switched off, the person uses the manual form. The helpline stays in reach.

## Consequences

- A reader can find every AI call by looking in one folder, and tests can enforce that rule.
- There is no server-side spend cap, because no server calls AI. Limits come from Firebase quota settings and a kill switch.
- Judges' browsers may lack the on-device model, so the cloud path must always work and must have a test.
- On-device answers were measured at several seconds on the owner's machine. The manual path is the answer when the helper is slow.
- We depend on Firebase AI Logic and its SDK. The SDK is loaded lazily on the first AI request, so it stays out of the entry chunk.

Evidence: `apps/web/src/ai/`, [HYBRID_AI.md](../HYBRID_AI.md), [RELIABILITY.md](../RELIABILITY.md).
