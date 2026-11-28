# Roadmap

Ideas that arrive after the FINAL LOCK (D102) go here, not into the build. Nothing on this page is built, and none of it is promised. An item marked "roadmap: designed, next after launch" has a design in `.kiro/specs/` and no shipped code. An item marked "roadmap: specified, next after launch" has requirements only in `.kiro/specs/` and no shipped code.

- (D91, not now) Visual regression tests, k6 load tests, chaos tooling, full SLO dashboards.
- Grievance Redressal Module guide for people whose own account was frozen or lien-marked (a different user from the scam victim), from the D98 research.
- (D100, not in scope) Native Android and iOS hybrid versions using Firebase AI Logic's Android and iOS SDKs.
- (D100, dropped) A separate scam-shield app: overlaps about 70 percent with Clawback Hour.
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

## Moved out by D121 (owner decision, 18 Nov 2026)

The D115(b) list minus the two items D121 keeps (Reply Decoder D50 on-device, Incident Narrator D49 in the cloud on masked text). Not built and not claimed. The reason for each is the same D121 rule, with the extra point noted.
- Scam Alert Cards (D87): no hackathon rule or video shot needs them; each card would also need its own official-source check.
- Aftercare build (D98, D99), roadmap: specified, next after launch (spec: `.kiro/specs/aftercare/`): no rule or video shot needs it; D98 and D99 ship together or not at all.
- Link and APK check (D77): no rule or video shot needs it.
- Curated alert feed (D101): no rule or video shot needs it; it is first in the cut order of row 5.
- Spirit Pages (low-bandwidth text pages): no rule or video shot needs them.
- A6 card: no rule or video shot needs it.
- Stitch View (one case shown five ways): no rule or video shot needs it.
- Family mode (guardian link), roadmap: designed, next after launch (design: `.kiro/specs/golden-hour-ritual/design.md`): no rule or video shot needs it.
- Safe-word, roadmap: specified, next after launch (spec: `.kiro/specs/safe-word/`): no rule or video shot needs it.
- Recovery shield, roadmap: specified, next after launch (spec: `.kiro/specs/recovery-shield/`): no rule or video shot needs it.

## Known limitation (owner decision, 20 Nov 2026; D135)

A masked placeholder such as "OTP ••••" stays confirmable, per C21. This is a known limitation and stays as it is for the hackathon.

## Add official sources to the India pack (owner decision, 22 Nov 2026; D142)

The items marked "needs-official-url" in `packages/packs/in.json` are accepted as clearly labelled general guidance for this submission: the steps "tell", "evidence" and "save-ack", the "report as soon as possible" deadline, the scam fact cards and the packet field list. After the hackathon, add an official source and date to each one.
