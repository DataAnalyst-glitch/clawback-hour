# Golden hour ritual: app-side tests written first (web-weaver)

- Date: 2026-11-16
- Branch: kiro/ritual-spec
- Command: none run
- Result: not applicable (nothing was run; the code under test does not exist yet, so the tests are expected RED)
- Commit: unknown

## Files (all in `apps/web/src/ritual/`)

| File | Task | Properties and requirements |
| --- | --- | --- |
| `amount-range.test.ts` | 2.1 | P11; golden-hour-ritual R3.4 |
| `details.test.ts` | 2.2 | P2 (support); golden-hour-ritual R2.2, R3.3 |
| `confirm-field.test.ts` | 2.2 | P2, P3; golden-hour-ritual R3.2, R3.3 |
| `fact-drafts.test.ts` | 2.3 | P8, P12; golden-hour-ritual R3.4, R6.4 |
| `teleprompter.test.ts` | 2.5 | P5; golden-hour-ritual R4.1, R4.2 |
| `contact-action.test.ts` | 2.6 | P13, P14; golden-hour-ritual R1.3, R4.3, R7.2 |
| `no-submit.test.ts` | 4.1 | P6; golden-hour-ritual R7.1 |

## Assumptions the design left open

See the header comment of each file. The main ones: event ids use the fact key as written (`fact-incident_date-<8hex>`);
the 8 hex are taken from the stored value; `editField` drops `unverified`; an empty `ackRef` is an error;
`cybercrime.gov.in` is added to the host list of the no-submit scan.

Modules and the shared type `ValidationError` (`./ritual-error`) do not exist yet.
