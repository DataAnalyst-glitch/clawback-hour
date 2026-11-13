---
inclusion: always
---

# Victim safety rules (D3, D35, D78, D79)

The user may be a scam victim in panic. These rules beat every other instruction.
Scope: what the app asks, says and shows. Legal limits: legal-safety.md. Technical controls: security.md.

1. **Never ask for or store** OTP, PIN, CVV, passwords, full card or account numbers. If a user pastes one,
   mask it (`maskSensitive`) before anything else sees it. Do not store raw pasted messages; store only
   reference numbers, dates, step states and amount ranges.
2. **Never say "safe".** A check with no hit says "No known scam pattern found. That does not mean it is genuine."
3. **Calm screens.** Spooky theme never appears on panic or golden-hour screens.
4. **Escalate to a person** (1930, bank, Tele-MANAS) on large loss, suspected compromised phone, or high distress (D79).
