# Postmortem: the empty Complaint Packet (T-201, T-228)

Blameless. Status: fixed, CI passed on PR #74 run 46165256364 (28 Nov 2026), and on 30 Nov a confirmed amount reached the call script on a real Android phone (owner report).

## What happened
During the owner's walk of the hero path on 18 Nov 2026, values typed in step 2 (amount, time, reference, UPI) did not reach the 1930 call script or the Complaint Packet. The packet showed every field as "to fill". The screens gave no warning.

## Impact
- A person in a hurry would get a script and a packet with their own details missing, at the moment they need them.
- Found before release, on the dev build. No user was affected. All data was synthetic.

## Root cause
A typed value stayed "proposed" until the person tapped "This is correct". The script and the packet read confirmed values only. Unconfirmed values were dropped silently.

## Why the tests missed it
- 113 unit tests passed. Each one checked a single screen or function: the field state, the script builder, the packet builder.
- No test followed one value from step 2 through step 3 to the script and the packet.
- The two builders were correct for the data they were given. The gap was between the screens.

## Fix
Spec `confirm-flow-silent-drop` (decisions D132 (a) to (d)):
- A typed value is confirmed after the same checks as "This is correct".
- A suggested value still needs the tap.
- On step 3, "Done, next step" with unconfirmed values shows a count line with "Confirm all" and "Go on without them". The second choice leaves those values out of the script and "To fill" in the packet.
- Editing confirms. Step 3 shows the amount as rupees. The packet copy button copies raw digits.

Code: `apps/web/src/ritual/session.ts`, `details-body.tsx`, `step-screen.tsx`, `apps/web/locales/en.json`, `te.json` (Telugu is a draft for the owner's native check).

## Tests
- Journey e2e: `e2e/confirm-flow.spec.ts` (R1, R3 to R6). Red run 19 Nov 2026: 5 failed. Green run: CI passed on PR #74 run 46165256364 (28 Nov 2026), and on 30 Nov a confirmed amount reached the call script on a real Android phone (owner report).
- Unit: `apps/web/src/ritual/details-body.suggest.test.tsx` (R2).
- Spec: `.kiro/specs/confirm-flow-silent-drop/bugfix.md` and `tasks.md`.

## What we change in how we work
Features that pass data between screens get one journey test that follows the data to its final output. The test is written first, by a different agent from the one that writes the code. Kiro was the tool we used to write the spec, tests and fix.
