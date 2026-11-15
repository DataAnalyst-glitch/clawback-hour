---
inclusion: always
---

# Testing: test-first, in the sandbox

## Workflow (Red → Green → Kiro)
1. Pick a task from a Kiro spec. Note its requirement ID (format `<spec-slug> R<x.y>`, e.g. `golden-hour-ritual R2.1`).
2. Write the failing test first (property test for `core`, example test for edge cases).
3. Write the minimum code to pass.
4. Refactor. The owner runs `npm run check` (hooks H3 and H4 are disabled).
5. User-facing copy goes through the `safety-reviewer` agent.

## Rules
- Every exported function in `packages/core` has at least one **property test**
  (fast-check) linked to a requirement ID in its test name, e.g.
  `test('golden-hour-ritual R2.1: invalid refs are never confirmable', ...)`.
- `packages/core` must not perform I/O. Time and randomness are passed in as arguments.
- Pin every shrunk property-test failure as a regression example test.
- Never weaken or delete a test to make code pass. Fix the code, or flag the requirement.
- `core` coverage target: 90%+.

## Sandbox
- Run all tests inside Kiro's local sandbox.
- `packages/core` and `packages/packs` tests run with **network blocked**.
- Integration and E2E tests run with network limited to package/build services.

## Tools
- Vitest + fast-check (core, packs), Playwright (E2E, mobile viewport), axe-core (a11y).
