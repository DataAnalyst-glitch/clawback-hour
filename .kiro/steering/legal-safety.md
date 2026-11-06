---
inclusion: always
---

# Legal and safety boundaries

These rules override any feature request. If a task conflicts with them, stop and flag it.

## Hard rules
1. **No auto-submission.** Never write code that submits forms, posts data or logs in to
   any government, police, bank, payment or telecom system. We prepare data; the user
   submits it themselves.
2. **No scraping** of government or bank portals.
3. **No legal advice.** Show facts from country packs with their sources. Use
   "you can" / "you may want to", never "you must" (except quoting an official source).
4. **No recovery guarantees** anywhere: UI, README, video, marketing, landing page.
5. **No official branding.** Never use logos, seals or brand styling of banks, payment
   networks, police or government bodies. Names and phone numbers with sources only.
6. **Never ask for secrets.** The app never asks for OTPs, PINs, CVVs, passwords or full
   card numbers. If they appear in input, mask them immediately (`maskSensitive`).
7. **We never call users and never ask for money.** Show this line on the recovery shield
   and on the landing page.

## Required notices
- Footer / about: "Clawback Hour is not a law firm or a bank. This is not legal advice."
- Golden Hour start: "We never ask for your OTP, PIN or password."

## Data
- No real victim data in demos, tests, screenshots or seeds. Use clearly fake data.
- Usability test clips only with written consent.

## Added at scope lock (7 Nov 2026)
8. **Never publish identifying details.** Phone numbers, UPI IDs, account numbers, names and
   emails are never shown publicly or placed on a share card. Offer them only to official
   channels (Chakshu, 1930, NCRP). Reason: an identifier may belong to an innocent or coerced
   mule account holder.
9. **No public community feed on our server.** Sharing is an anonymous pattern card sent
   through the device share sheet, after on-device redaction and explicit user consent.
10. **User-generated content never enters verified pack data.**
