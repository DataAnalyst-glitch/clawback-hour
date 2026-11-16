# After the hackathon (parking lot)

Ideas that arrive after the FINAL LOCK (D102) go here, not into the build.

- (D91, not now) Visual regression tests, k6 load tests, chaos tooling, full SLO dashboards.
- Grievance Redressal Module guide for people whose own account was frozen or lien-marked (a different user from the scam victim), from the D98 research.
- (D100, not in scope) Native Android and iOS hybrid versions using Firebase AI Logic's Android and iOS SDKs.
- (D100, dropped) A separate scam-shield app: overlaps about 70 percent with Clawback Hour.
- (D100, dropped) ORBIT GUARD satellite screening: weak reason for hybrid AI.
- (D101, option B, not built, not claimed) Opt-in anonymous community indicator reports. Privacy and abuse design:
  - Opt-in only; nothing is sent unless the person chooses to send it.
  - A report holds only a salted hash of a sender or link, plus country and date. Never a name, phone number or user id.
  - An indicator is considered only after at least three independent reports.
  - A person reviews each indicator before any alert is published.
  - Reports expire after 30 days.
  - Abuse and poisoning controls: rate limits per device, rejection of repeated or coordinated reports, and a review step that can discard a batch.
  - No accusation of a named person or company; an alert describes a pattern, not a party.
  - The published output is a signed alert feed, in the same form as the D101 curated feed.
- (Owner idea, 16 Nov 2026, not in scope, not claimed) Institution-connected packs. Banks, companies or government bodies, after identity verification and login, connect their own data (retrieval-augmented generation, RAG) to supply official, signed pack content. Victims still need no login, no OTP and no server database. Open points:
  - Institution verification: how an institution proves who it is before it can supply content.
  - Content signing: the supplied content is signed, in the same way as the signed packs and alert feed (D89c, D101).
  - Hallucination guard: every claim must quote the institution's own data (cite-or-drop, D48); AI proposes, validators decide.
  - Data protection: what the institution may send, what stays on the device, and what is never stored on a server.
  - A fake institution registers: how it is detected, how its content is revoked, and what a victim sees meanwhile.
- (Owner decision, 16 Nov 2026, deferred, not claimed) Voice input for "tell what happened" (golden-hour-ritual R2.1). Tier 1 is typed input only, because the Permissions-Policy turns the microphone off and `security.md` wins. Open points:
  - Whether the Permissions-Policy may allow the microphone for the app's own origin, and what that does to the strict policy in `tech.md` and `security.md`.
  - Speech recognition on the device for English and Telugu: which engine, and what happens when the device has no voice or no network.
  - The spoken words must pass `maskSensitive` before anything is stored or logged, in the same way as typed text.
- (Owner decision D116(e), 16 Nov 2026, not built, not claimed) Sign-language videos for deaf users. They need certified Indian Sign Language (ISL) interpreters, and AI-generated signing could be wrong, so none is built. Open points:
  - Who records and certifies each video, and who reviews updates when a pack step changes.
  - Where the videos are hosted without third-party scripts (tech.md), and how they work offline.
  - UK and US need their own sign languages (BSL, ASL), each with its own interpreters.
  - Until then, the Deaf path is text: the "Cannot call? Report online" link and the family message (inclusive-ui R4).
