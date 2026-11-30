# Changelog

Format follows [Keep a Changelog](https://keepachangelog.com/). This project has no version numbers yet (`package.json` says 0.0.0). Releases are named by tag.

## firebase-submission (for #BuildHybridAI 2026; tag planned for 30 Nov 2026, not yet created)

Written on 28 Nov 2026 from the docs in this repository. The owner checks it against the commit log before tagging.

### Added

- Hybrid AI on the details step: a small model on the device first, a cloud model through Firebase AI Logic only after the person taps "Use cloud help for this message", and the manual path when AI is off, slow or wrong ([D100](docs/DECISIONS.md), [D124](docs/DECISIONS.md), [docs/HYBRID_AI.md](docs/HYBRID_AI.md)).
- Consent panel that shows the exact masked text before any cloud call.
- App Check (reCAPTCHA Enterprise) on cloud calls, and a Remote Config kill switch and model name.
- Source badge with measured time on AI answers, with an icon (D147).
- On-device wait line on the details step (D146).
- Failure drills `/?drill=ai-down` and `/?drill=slow`, and the `/judge` page with the Lab, the Seal tamper demo and the pack Ledger.
- Seal-crack screen: the Seal shows when a saved case no longer matches its hash chain.
- Docs: docs map ([docs/README.md](docs/README.md)), [docs/SAMPLE_DATA.md](docs/SAMPLE_DATA.md), goals, non-goals, alternatives and three invariants in [docs/HYBRID_AI.md](docs/HYBRID_AI.md), and a new README top with a numbers table.

### Changed

- The Firebase SDK loads only on the first AI request, so it stays out of the entry chunk. Entry JavaScript was 80.40 kB gzip in CI run 46165256364 (owner report).
- India pack: sources re-checked on 26 Nov 2026 and the dead NPCI UPI dispute link replaced ([D145](docs/DECISIONS.md), F-076 in [docs/FRICTION_LOG.md](docs/FRICTION_LOG.md)).
- Amounts keep paise when spoken, so 25000.50 is no longer read as 25,001 (smoke-fixes R2.1).
- Freeze audit (29 Nov 2026): the demo video link (https://youtu.be/lrI5cvOYUUk) replaces the three "added on submission day" placeholders in README and JUDGES; findings in [docs/evidence/reviews/2026-11-29-freeze-audit.md](docs/evidence/reviews/2026-11-29-freeze-audit.md).
- Docs truth pass: stale test counts and "pending" lines replaced with the 28 Nov 2026 facts, and the Numbers line recounted.

### Owner checks (30 Nov 2026)

- Airplane mode on the installed PWA, a confirmed amount kept across restart, cloud fill 3.1 s with consent, a first TalkBack pass and one friend's task run, all owner reports. Open items and the record: [docs/evidence/2026-11-30-owner-checks.md](docs/evidence/2026-11-30-owner-checks.md).

### Verified

- CI run 46165256364 on PR #74: 3307 tests in 269 files and 174 e2e tests passed, and the budgets passed (owner report).
- Owner checks in real Chrome on 28 Nov 2026 (owner reports): the live site served `index-Rxi1YLTI.js`; the service worker is active with 26 precached files; a reload moved an old bundle to the new one; the Trusted Types CSP blocked an injected Netlify script; on-device AI filled the fields in 17.1 s.

### Known open

- The airplane-mode check of offline use.
- A manual screen-reader pass.
- The final `npm run judge-demo` run.
- No Lighthouse score is claimed.
