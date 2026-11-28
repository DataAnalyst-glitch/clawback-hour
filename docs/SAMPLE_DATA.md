# Sample data

Everything here is made up. Do not paste a real number, name, account or message. Never paste a real OTP, PIN or card number. Live app: <https://clawback-hour.netlify.app>

How to use it: open the live app, pick India, answer the Pause Gate, and reach the details step. Paste the text in the left column into the pasted message box. The right column says what you should see. If something differs, that is a real finding.

## Pasted messages

| Made-up paste | Expected result |
| --- | --- |
| `Your account is blocked. Share OTP 111111 now.` | The code `111111` is masked before anything else shows it. |
| `Your parcel is held. Pay 499 to ref 123456789012 today.` | The helper tries the device first. If the device model is not ready, a panel "Use cloud help for this message?" shows the exact masked text and waits for your tap. Proposed values read "Suggested. Please check it." and count only after you confirm each one. |
| `Sent Rs 5000 to demo.user@example.test on 01 Jan 2026. Ref 000000000000.` | The helper proposes the amount, the date and the reference only where each one quotes your text. You confirm each one. |

## Field input

| Where | Made-up input | Expected result |
| --- | --- | --- |
| Details step, reference field | `12345` | A calm hint that the number looks short. Your input stays. |

## Drill URLs

| URL | What it does | Expected result |
| --- | --- | --- |
| [`/?drill=ai-down`](https://clawback-hour.netlify.app/?drill=ai-down) | The AI returns an invalid answer | The manual path shows. The fields stay editable and the 1930 button stays on screen. Seen on the live site on 28 Nov 2026 (owner report). |
| [`/?drill=slow`](https://clawback-hour.netlify.app/?drill=slow) | The AI never answers | The manual path shows after the time limit (8 s). The 1930 button stays on screen. Covered by [`e2e/ritual-failure.spec.ts`](../e2e/ritual-failure.spec.ts). |
| [`/judge`](https://clawback-hour.netlify.app/judge) | The Judge Lab | Run the Lab with a preset. In "The Seal", tap "Try to change the case": you should see "The changed copy fails the check." and "The original still passes." |

## Rules for any sample you add

- Use clearly fake values: `example.test` addresses, `000000000000` or `123456789012` references, round amounts.
- No real brand, bank, person, phone number, UPI ID or account number.
- Say what you expect before you paste. If the app does not do it, log it in [`FRICTION_LOG.md`](FRICTION_LOG.md) or open an issue.

More paths for judges: [`../JUDGES.md`](../JUDGES.md). How the AI path works: [`HYBRID_AI.md`](HYBRID_AI.md).
