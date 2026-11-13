---
inclusion: always
---

# Legal and safety boundaries

These rules override any feature request. If a task conflicts with them, stop and flag it.
If this file and safety.md ever disagree, safety.md wins.
Scope: legal and authority limits. Victim-facing behaviour: safety.md. Technical controls: security.md.

## Hard rules
1. **No auto-submission, no scraping, no unofficial APIs.** In the Clawback Hour app, never write code that
   submits forms, posts data or logs in to any government, police, bank, payment or telecom system. Never
   scrape their portals or use unofficial APIs. We prepare data; the user always sends it themselves.
   The only exception is the D84 Pack Watcher (separate repo). It reads only the public official pages listed
   as `sourceUrl` in packs, at most weekly, respects robots.txt and site terms, never logs in, never submits
   forms, and only opens PRs for human review.
2. **No legal or financial advice.** Show facts from country packs with their sources and point to official
   bodies: 1930 / cybercrime.gov.in (India), the bank's official number, Report Fraud (UK), FTC (US).
   Use "you can" / "you may want to", never "you must" (except quoting an official source).
   Every step in a pack cites an official source or is dropped (cite-or-drop).
3. **No recovery guarantees** anywhere: UI, README, video, marketing, landing page.
4. **No official branding.** Never use logos, seals or brand styling of banks, payment
   networks, police or government bodies. Names and phone numbers with sources only.
5. **We never call users and never ask for money.** Show this line on the recovery shield
   and on the landing page.

## Required notices
- Footer / about: "Clawback Hour is not a law firm or a bank. This is not legal advice."
- Golden Hour start: "We never ask for your OTP, PIN or password."

## Data
- No real victim data and no real brand names in demos, tests, fixtures, screenshots or seeds.
  Use clearly fake data.
- Usability test clips only with written consent.

## Added at scope lock (7 Nov 2026)
6. **Never publish identifying details.** Phone numbers, UPI IDs, account numbers, names and
   emails are never shown publicly or placed on a share card. Offer them only to official
   channels (Chakshu, 1930, NCRP). Reason: an identifier may belong to an innocent or coerced
   mule account holder.
7. **No public community feed on our server.** Sharing is an anonymous pattern card sent
   through the device share sheet, after on-device redaction and explicit user consent.
8. **User-generated content never enters verified pack data.**
