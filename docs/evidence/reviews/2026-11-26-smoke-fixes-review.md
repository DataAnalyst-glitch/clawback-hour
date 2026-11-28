# Final verdict: smoke-fixes (grim-judge)

- Date: 26 Nov 2026
- Commit: cad1a9f (branch fix/smoke-fixes). Note from night-watch: the branch ref points to 74325e14, so commit cad1a9f was not verified. Working-tree files were read instead.
- Spec: .kiro/specs/smoke-fixes (D144)
- Verdict: FAIL

## Rule applied

PASS only when both reports exist and both end in PASS. A missing or unclear report is FAIL.

- night-watch report: present, ends in FAIL.
- count-architect report: present, ends in FAIL.

Both reports are present, and neither ends in PASS. The verdict is FAIL.

## night-watch report (verbatim)

```
Verdict: FAIL.
- Item 1 (no network before first tap): PASS with note. warm-device.ts calls LanguageModel.availability and create only when available. details-body.tsx mount effect triggers a same-origin dynamic import of warm-device, not an AI request. Owner should rule on R1.6.
- Item 2 (pasted text not in packet description): PASS.
- Item 3 (no auto reload): PASS for changed code. Reload only from Reload tap. vite.config skipWaiting and clientsClaim not read.
- Item 4 (calm wording): PASS with defect. format-amount.ts uses maximumFractionDigits 0 but the regex accepts up to two decimals, so 25000.50 is spoken as 25,001.
- Item 5 (no identifiers): unknown. Tests and fixtures not read.
- Item 6 (no OTP/PIN/CVV/password request): PASS.
- Commit not verified: branch ref points to 74325e14, not cad1a9f. Working-tree files were read instead.
```

## count-architect report (verbatim)

```
Verdict: FAIL.
1. The reload may never happen. vite.config.ts sets clientsClaim false. update-ready.ts reloads only on controllerchange. The Reload button may do nothing. Needs a live check on Chrome after deploy. Based on code reading, not a run.
2. Design does not say how controllerchange fires with clientsClaim false, so design and build disagree.
3. Design deviations: optional locale in buildTeleprompter; apply(host, reload) signature instead of applyUpdate(waiting, container, reload); hero-app.tsx change not in design.
4. Entry-chunk size and e2e/smoke-fixes.spec.ts unknown.
Other items PASS: core no I/O, AI only in adapter, locale parity for new keys, Firebase lazy-loaded, SKIP_WAITING only on approval.
```

## Reasons

1. night-watch verdict is FAIL. Its defect: format-amount.ts rounds to 0 decimals while the regex accepts 2 decimals, so 25000.50 is spoken as 25,001 (item 4).
2. night-watch item 5 (no identifiers) is unknown because tests and fixtures were not read.
3. night-watch did not verify commit cad1a9f. The branch points to 74325e14.
4. count-architect verdict is FAIL. The Reload button may do nothing: vite.config.ts sets clientsClaim false and update-ready.ts reloads only on controllerchange (item 1). This comes from code reading, not a run, and needs a live Chrome check after deploy.
5. count-architect reports a design and build mismatch on controllerchange with clientsClaim false (item 2), and three design deviations (item 3).
6. count-architect entry-chunk size and e2e/smoke-fixes.spec.ts are unknown (item 4).
7. night-watch item 1 needs an owner ruling on R1.6.

## Limits

This verdict uses only the two reports above. No command was run and no source file was read for this review. Authorship of the reports is taken from the text supplied.

Gate check
- Calendar day and master-plan step: unknown (planning list not read in this session)
- T-IDs: unknown
- Decisions checked (latest D in docs/DECISIONS.md and scope lock D102): unknown (D144 not read in this session)
- Kiroween requirement and criterion helped: none (review step)
- Hybrid AI track link: none
- Master cut order: unknown
- Files touched: docs/evidence/reviews/2026-11-26-smoke-fixes-review.md
- Sources read this session: none (the two reports supplied in the prompt only)

---

## Round 2

- Date: 26 Nov 2026
- Spec: .kiro/specs/smoke-fixes (D144)
- Verdict: FAIL

## Rule applied

PASS only when both reports exist and both end in PASS. A missing or unclear report is FAIL.

- night-watch, Round 2: verdict line `Verdict: FAIL.` Present, ends in FAIL.
- count-architect, Round 2: verdict line `FAIL`. Present, ends in FAIL.

Both reports are present, and neither ends in PASS. The verdict is FAIL.

## night-watch, Round 2 (findings)

- Item 1 (R1.6 under ruling a, no network before first tap): PASS as read. warm-device.ts has no fetch and no Firebase import. warmHelper loads it with `import()`. Unknown: whether the browser on-device runtime contacts the network.
- Item 2 (pasted text not in packet description): unknown. incident-description.ts, packet-rows.ts and details-body.tsx were not read.
- Item 3 (no automatic reload): PASS as read. Live reload check pending (ruling b).
- Item 4 (calm wording, amounts): PASS for format-amount.ts. 25000.50 gives ₹25,000.50 and 25000 gives ₹25,000. Catalog text unknown.
- Item 5 (no identifiers): FAIL. The Introduction of requirements.md quotes "I paid through SBI", a real bank name. The reviewer recommends "Test Bank" or a placeholder. The owner decides.
- Item 6 (no OTP, PIN, CVV or password request): PASS as read.

Reasons from night-watch: item 2 unknown; item 5 FAIL on a documentation quote; item 3 pending live check; item 4 catalog unknown.

## count-architect, Round 2 (findings)

- Design matches code (optional locale, `store.apply(host, reload)`, hero-app passes locale): PASS. The RitualApp locale link is unknown.
- Reload path (item 3): FAIL. The reviewer reads the service worker lifecycle this way: `skipWaiting` does not fire `controllerchange` on open pages when `clientsClaim` is false, so the Reload tap may do nothing. This is a code-reading concern. It is not a verified result. Live check pending on a deploy preview.
- Ruling (a) and ruling (b) are not recorded in docs/DECISIONS.md: FAIL. A dated note must be added to D144. This Round 2 review does not edit DECISIONS.md.
- R1.5 logging not implemented (the warm result is discarded): FAIL, minor.
- `loadWarmer` naming is not in the code, and the header in register-worker.ts is stale: FAIL, minor.
- Architecture rules (AI location, lazy chunk, no Firebase in warm-up, no network before the tap): PASS as read.
- Unknown: the SKIP_WAITING handler in dist/sw.js, entry-chunk size, RitualApp locale wiring, that packages/core is untouched, the warm tests, and the reliability row.

## Open items for the owner

(a) Reload path, live check. Owner ruled that the path stays as built, and the owner confirms it on a deploy preview. Status: pending. The count-architect lifecycle concern is recorded here as an open risk. It is not a verified result. Live reload check pending.

(b) SBI quote in requirements.md. The Introduction quotes "I paid through SBI". Owner decides whether to replace it with "Test Bank" or a placeholder. Until decided, night-watch item 5 stays FAIL.

Also open, from count-architect: a dated ruling note for (a) and (b) in D144, and the minor items above (R1.5 logging, `loadWarmer` naming, stale header in register-worker.ts).

## Round 1 vs Round 2

- Round 1 format defect: fixed as reported. format-amount.ts keeps paise. The test "smoke-fixes R2.1: keeps paise" was written first. No run is recorded here.
- R1.6: reworded to ruling (a). Network before the first tap is not allowed. Whether the browser runtime contacts the network is unknown.
- design.md: updated as reported. The Round 2 reviewers still see the deviations listed above as open.
- Remaining FAIL items from the reviewers: night-watch item 5 (SBI quote); count-architect reload path (open risk, live check pending); count-architect ruling notes missing from D144; minor items (R1.5 logging, naming, stale header).

## Limits

No command was run. No test was run. No git command was run. The two verdicts are reading-proof only. Nothing in this section is verified or passing. The reload behaviour, the entry-chunk size, the reliability row and the warm tests are unknown until the owner runs them.

Gate check
- Calendar day and master-plan step: unknown (planning list not read in this session)
- T-IDs: unknown
- Decisions checked (latest D in docs/DECISIONS.md and scope lock D102): conflict. D144 has no dated note for rulings (a) and (b), so count-architect returns FAIL.
- Kiroween requirement and criterion helped: none (review step)
- Hybrid AI track link: none
- Master cut order: unknown
- Files touched: docs/evidence/reviews/2026-11-26-smoke-fixes-review.md
- Sources read this session: docs/evidence/reviews/2026-11-26-smoke-fixes-review.md (Round 1 section). The two Round 2 reports as supplied in the brief.

## Owner response to Round 2

Date: 26 Nov 2026. Spec: .kiro/specs/smoke-fixes (D144). Recorded as documentation only; the reviewers were not run again.

- Ruling (a), reload path. The update banner's "Reload" sends `SKIP_WAITING` and reloads once the new worker takes control. `clientsClaim` stays false. Sources cited by the owner:
  - Chrome Workbox, "Handling service worker updates": https://developer.chrome.com/docs/workbox/handling-service-worker-updates (generateSW with skipWaiting false by default, messageSkipWaiting on user consent, and "Once activated, the new service worker will take control of any existing clients").
  - Chromium engineer, W3C ServiceWorker thread, 2019-09: skipWaiting affects clients already using the registration; claim() only changes the registration a client uses.
  - Effect on the count-architect concern: the concern about `controllerchange` with `clientsClaim` false is answered by these sources as a reading. It is not a verified result until the live check runs.
- Ruling (b), R1.6. A same-origin app chunk (the warm-up module, precached by the service worker) may load before the first tap. No third-party or AI network request before that tap. Recorded in D144 as a dated note.
- SBI quote. Replaced with "I paid through Test Bank" in .kiro/specs/smoke-fixes/requirements.md, so night-watch item 5 has no real bank name in the spec.
- register-worker.ts header. The stale "arrives with a later spec (R13.11)" text was removed (comment only).

## Round 3 after the live reload check

Status: pending. Required before Round 3: a live reload check on the deploy preview (update banner appears on a returning visit, "Reload" leads to the new version once, no reload on its own, no banner on a first visit). Not run yet. Round 3 reviewers are not started.
