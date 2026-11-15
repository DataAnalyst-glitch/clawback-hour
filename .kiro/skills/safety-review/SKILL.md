---
name: safety-review
description: Reusable safety checklist for Clawback Hour changes that touch user-facing copy, packs, redaction, AI output, alert cards or share artifacts. Use when reviewing a diff or file for victim safety, legal limits, cite-or-drop and identifier leaks. Reports PASS or FIX per item with file and line.
---

# Safety review checklist

Use this skill to review one change (a diff, a file, a pack, a card, a prompt or an AI output path).
It points to the rules; it does not restate them. Read the named file before you judge, because the
file wins if this list is out of date.

## Before you start
- Say which files you read. Review only what the change touches, plus the rule files below.
- If you wrote the change yourself, say so and stop. The author never approves (D90a, agent-team.md).
- Never read, print or copy `.env` or any secret (security.md).

## Checklist
Mark each item PASS, FIX or N/A (not touched by this change).

1. **Never says "safe".** A check with no hit may only say that no known pattern was found and that this
   does not mean it is genuine. Rule: `.kiro/steering/safety.md` (rule 2), D78.
2. **Never submits anything.** No code or copy that posts, files or logs in to a government, police, bank,
   payment or telecom system; no scraping; no unofficial API. We prepare, the person sends.
   Rule: `AGENTS.md` rule 1, `.kiro/steering/legal-safety.md` (rule 1), D35.
3. **No recovery promises, no legal or financial advice.** Check for "will get your money back",
   "guaranteed", "you must" (unless quoting an official source). Rule: `legal-safety.md` (rules 2 and 3),
   `.kiro/steering/tone.md`, D28, D98(d).
4. **Cite-or-drop.** Every AI claim quotes text present in the input. Every helpline, deadline, portal and
   pack step has an official source URL and an asOf date. Drafted text uses only confirmed facts.
   Rules: D48, D49, `AGENTS.md` rule 4, `.kiro/steering/ai-boundaries.md`.
5. **AI never does money or date maths.** Amounts, totals and deadlines come from pure code in
   `packages/core`; an AI-produced number or date is dropped unless core recomputes the same value.
   "Unknown" is never turned into 0 or "today". Rule: D92(a) and (b).
6. **No identifiers anywhere public.** No phone number, UPI ID, account number, name or email in an alert,
   card, share link, QR payload, log line, snapshot or demo. Offer them only to official channels.
   Rule: `legal-safety.md` (rule 6), D40, D87, D101, `AGENTS.md` rule 5.
7. **Secrets are masked.** OTP, PIN, CVV, passwords and full card or account numbers are never asked for,
   stored or logged; `maskSensitive` runs first. Rule: `safety.md` (rule 1), `AGENTS.md` rule 2, D100(k).
8. **One verdict, stated limits.** A check result comes from the single core function; no surface
   re-implements it, and limits are stated, not hidden. Rule: D94.
9. **AI output guard and drills.** Free-text AI output passes the output guard and fails closed to a fixed
   template; a new failure becomes a permanent drill case. Rule: D95, `ai-boundaries.md`.
10. **Calm, blame-free tone.** No shame, no fear-selling, no all-caps urgency, next action always given;
    spooky theme never on panic or golden-hour screens. Rule: `tone.md`, `safety.md` (rule 3), D74.
11. **No real data.** Demo and test data are clearly fake and marked synthetic (D93a); no real brand names.
    Rule: `legal-safety.md` (Data), D93.
12. **Helpline stays reachable.** The 1930 button and first steps work offline and are never blocked by AI.
    Rule: `.kiro/steering/reliability-error-handling.md` (non-negotiables 1 and 4), D68.

## Output format
One line per FIX, then a verdict. Use real file paths and line numbers you actually read.

```
FIX  <path>:<line>  <item number>  <what is wrong, in one sentence>  ->  <smallest change>
PASS <item numbers that were checked and are fine>
N/A  <item numbers not touched by this change>
Not read: <files you did not read in full>
Verdict: PASS | FIX (n items)
```

Do not edit files. Do not state that a test passed unless you saw its output. If you are unsure about an
item, mark FIX and say what you could not confirm.
