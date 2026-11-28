# ADR 0004: AI proposes, rules decide, the person approves

Status: accepted. Source: D48, D49, D78, D92, D95 in [DECISIONS.md](../DECISIONS.md).

## Context

AI text shown to a person in panic can do real harm if it invents a phone number, promises a recovery, gives legal advice or shames the reader. Prompt injection inside a pasted message is a known risk. Dates, deadlines and amounts must be right.

## Decision

- Every AI claim must quote text that is present in the input (cite or drop). A claim without a quote is dropped.
- AI output is shown as "Proposed" until the person confirms it.
- Dates, deadlines and amounts are computed by pure code in `packages/core`, never by AI.
- Drafted text may contain only numbers, dates and names from confirmed facts.
- A fail-closed output guard checks free-text AI output before it is shown. If any check fails or is unsure, the AI text is dropped and a fixed template is shown instead.
- An eval suite of synthetic cases, including injection cases, is replayed from recorded model calls, so it runs offline.
- The Pause Gate uses rules only. It never says "safe". With no hit it says "No known scam pattern found. That does not mean it is genuine."

## Consequences

- The model can fail without harming the person. The worst case is a fixed template or the manual form.
- Some useful AI answers are dropped because they cannot be quoted. This costs coverage and protects trust.
- Each rule needs a property test and a rule ID, which adds test work.
- Eval numbers are reported as measured. A number that has not been measured is not written.

Evidence: `apps/web/src/ai/cite.ts`, `apps/web/src/ai/evals/`, [HYBRID_AI.md](../HYBRID_AI.md).
