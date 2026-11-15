> Relayed copy. The safety-reviewer agent (safety-review skill) has no write tool, so the orchestrator saved its reply verbatim on 2026-11-16 (the heading and this note are the only additions). Not edited by the orchestrator.

# Country packs safety review (as read)

- **Date:** 2026-11-16
- **Commit:** fc401b5, branch `kiro/country-packs`
- **Reviewer:** a reviewer that did not write the change.
- **Files read in full:** `packages/packs/in.json`, `packages/packs/gb.json`, `packages/packs/us.json`.
- **Files read in part (by search only):** `docs/facts.json` (entries F4, F5, F7, F8, F12, F13, F14, F30, F31, F40 to F42, and the status fields), `docs/TODO.md` (T-020, T-065).
- **Rule files:** the steering files were supplied in the session context. I read them there, not from `.kiro/steering/*.md` on disk.
- **Not read:** `packages/packs/src/`, `packages/packs/test/`, the app locale catalogs, `docs/DECISIONS.md` D98 onward (truncated in context).
- **Line numbers:** they come from search output. The tool's context lines were sometimes off by 1 to 2, so each finding also names the JSON `id` or key. Use that to confirm the location.

Verdict as read, not run; a green CI run is still required.

## Checklist

| # | Item | Result |
|---|---|---|
| 1 | No unsourced legal-sounding claim | **FAIL** (F-01 to F-05) |
| 2 | No US helpline or FTC line without a source (T-065, F-ids) | **PASS** (F-10 is a Minor gap) |
| 3 | `needs-official-url` markers present wherever a source is unofficial or missing | **PASS** with Major caveats. The markers exist, but the packs still ship as "ready" (F-06, F-07). |
| 4 | Official sources only (`pack-sources.md`) | **FAIL** (F-06, F-07) |
| 5 | No copied protected text | **PASS as read**. Messages are short paraphrases. I could not compare against the source pages. |
| 6 | "Check with your bank" wording beside deadlines | **PASS** for `in.json` `deadline.bankZeroLiability` and `gb.json` `deadline.appClaim`. Minor scope gap (F-08). |
| 7 | No "must", no recovery promises | **PASS**. No "must", "guaranteed" or recovery promise appears in any `messages` block. "Reimbursement" and "recall" appear only as "you may be able to ask" and "ask about". |
| 8 | Never says "safe" | **PASS**. "safe account" appears only as the quoted scam phrase (`gb.json` `fact.safeAccount`, and the `safe-account` red-flag list). |
| 9 | No identifiers or real brand logos | **PASS** on identifiers: only official helplines and portals appear. **PASS** on logos: none. Minor on brand names in keywords (F-11). |
| 10 | Tone: calm, blame-free, next action given | **PASS** |
| 11 | Bank step stays critical (D4) | **PASS**. `in.json` `bank-block`, `gb.json` `call-159`, `us.json` `call-bank` all read `critical: true`. |
| 12 | No graveyard imagery | **PASS**. "jail", "bail money" and "warrant" are scam-script keywords, not imagery. |
| 13 | Helpline reachable | **PASS** on data. `in.json` `helpline-1930` is sourced and `critical`. The offline rendering is not in scope and was not read. |
| 14 | Hindi and Telugu texts | **Noted, not rewritten** (F-12) |

## Findings

### Blocker
None found.

### Major

**F-01 (`in.json`, `fact.digitalArrest`, en about line 229).**
- The text says "There is no such thing as a 'digital arrest'. Real police never arrest or demand money on a video call."
- The `digital-arrest` script source (about line 169) is `needs-official-url`.
- `docs/facts.json` F12 is also `needs-official-url` and points to news-reported material.
- The claim is absolute and legal-sounding, with no official URL.
- Smallest change: cite the PIB or I4C page for F12, or drop the card text until you have one.

**F-02 (`in.json`, `fact.digitalArrest`, te about line 251).**
- The Telugu text says "చట్టంలో లేదు" ("it is not in the law").
- That is a stronger legal statement than the English text and the F12 claim.
- Smallest change: have a native speaker align it with the verified English claim.

**F-03 (`in.json`, `fact.courierParcel`, `fact.kycBlock`, `fact.taskJob`, `fact.investment`, about lines 230 to 233; te and hi blocks mirror them).**
- These are absolute "never" statements. For example: "Banks never ask for your OTP or PIN, or send links to update KYC."
- All four script sources are `needs-official-url` (about lines 159, 179, 189, 199).
- Smallest change: cite RBI or CERT-In pages, or soften the text.

**F-04 (`gb.json`, `fact.safeAccount`, about line 190).**
- The text says "Your bank will never ask you to move money…".
- The primary source is `needs-official-url` (about line 145).
- The only link is `secondary`, a Take Five campaign page labelled `industry-body`.
- `docs/facts.json` F14 records that the owner has not decided whether industry-body pages count as official.
- Smallest change: record an owner decision, or find a police, regulator or government page.

**F-05 (`us.json`, `fact.techSupport`, `fact.grandparent`, `fact.taskJob`, about lines 134 to 137).**
- `fact.techSupport` ("Real tech companies don't call you about viruses…") and `fact.taskJob` ("Real jobs never ask you to pay to earn money.") are absolute, unsourced claims.
- Their scripts carry `needs-official-url` markers (about lines 93, 99).
- The grandparent card's source is also `needs-official-url` (about line 111).
- A source for `gov-impersonation` exists (FTC, F13, verified) and is correctly cited.
- Smallest change: cite FTC pages for the tech-support and grandparent claims, or drop the text.

**F-06 (`in.json` about line 6, `gb.json` about line 6: `"status": "ready"`).**
- Both packs are marked "ready" and they carry the string `0.2.0-draft` in `meta.version`.
- Their own `meta.note` says "DRAFT: re-verify every value".
- Many steps, deadlines, contacts and scripts have no URL: `in.json` about lines 19, 26, 33, 48, 130; `gb.json` about lines 19 to 51, 67, 77, 104, 112, 121.
- `pack-sources.md` says draft sources must be replaced before release.
- Smallest change: set both to `"draft"`, as `us.json` already does, until the markers are cleared.

**F-07 (`gb.json`, contacts `bank-159`, `police-scotland`, `spam-7726`, and step `call-159`, about lines 41, 77, 104, 112).**
- These helpline numbers (159, 101, 7726) have no official source URL.
- 159 relies only on `stopscamsuk.org.uk`, an industry body, not a police, regulator or government page. The same owner decision as F-04 applies.
- `call-159` is a critical step, so the gap sits on the most important GB step.
- Smallest change: cite an official source for each number, or hold the pack at `draft`.

**F-08 (`in.json`, `deadline.bankZeroLiability`, about line 227, and the `bank-zero-liability` deadline, about lines 119 to 124).**
- The text and rule apply the 3-working-day RBI window to any case.
- `docs/facts.json` F5 says that window covers unauthorised transactions caused by a third-party breach.
- A scam payment the victim authorised may not be covered.
- The wording is soft ("You may want to… Check with your bank"), but the scope is not stated.
- Severity is Major because it is a legal-sounding deadline with a hidden scope. Reasonable people could rate it Minor.
- Smallest change: add a short scope phrase taken from F5.

### Minor

**F-09 (`in.json`, `deadline.report1930`, about line 228, and F7).**
- "Acting in the next few minutes helps most" is the tone-approved wording.
- F7 (the freeze-before-withdrawal claim) is still `needs-official-url`.
- The `report-1930` deadline source (about line 130) has no URL.

**F-10 (`us.json`, deadline `wire-recall`, about lines 78 to 83).**
- The source is `needs-official-url`.
- Official pages already exist in `docs/facts.json`: F30, F31 (FTC) and F42 (IC3).
- Smallest change: cite F30 or F31.
- This also touches T-065. I did not find a CFPB 60-day or complaint-step entry. F40 covers only unauthorised transfers. The US pack makes no such claim, which is correct.
- `us.json` correctly has no US phone helpline, and `meta.note` says so.

**F-11 (`us.json` about lines 97 and 103, `gb.json` about line 159, `in.json` about line 174).**
- Real brand and agency names appear as red-flag keywords: "Microsoft support", "AnyDesk", "IRS", "no PayPal", "FedEx", "CBI".
- No logos or branding are used.
- `legal-safety.md` limits real brand names in demos, tests and fixtures. Whether keyword lists fall under that is an owner call.

**F-12 (`in.json` te and hi blocks, about lines 236 to 279; red-flag lists about lines 165 to 197).**
- These are AI-drafted translations that need native review.
- `docs/TODO.md` T-020 covers Telugu only. I found no tracked item for the Hindi pack text.
- I did not rewrite any of it.

**F-13 (`gb.json`, `deadline.appClaim`, about line 188).**
- The text is well hedged: "You may be able… You may want to… Check with your bank."
- The source is the PSR page, official, and `effectiveFrom` is 2024-10-07, which is correct.
- It does not mention the claim limits. This is noted, not a failure.
- `docs/facts.json` also holds F37, a duplicate record of the same PSR page, with a different status.

**F-14 (`gb.json` and `us.json`, `locales: ["en"]`).**
- Neither pack has a Telugu `messages` block.
- `i18n.md` requires en and te for new keys.
- These are data-only packs, so I treat this as a note.

**F-15 (`in.json` about line 7, `meta.lastVerified: 2026-11-06`).**
- This is within the 90-day limit.
- Several `asOf` values are 2026-11-15 and the RBI circular `asOf` is 2017-07-06, so the dates differ in meaning. The 2017 date is the circular's date, not a verification date.

## Not applicable or not checkable
- Skill items 5, 7, 8, 9 and 15 (AI date maths, `maskSensitive`, one verdict function, output guard, required notices) are not touched by pack JSON.
- Whether the validator or tests accept `status: "ready"` with unsourced items was not read. I did not review `packages/packs/src` or `test`.

## Verdict as read, not run; a green CI run is still required.

FAIL

Reasons:
- Legal-sounding "never" claims lack official URLs (F-01 to F-05).
- The Telugu digital-arrest text asserts a legal position the English text does not (F-02).
- `in.json` and `gb.json` are marked "ready" while many steps, deadlines and contacts, including the GB 159, 101 and 7726 numbers, have no official source (F-06, F-07).
- The GB 159 and `fact.safeAccount` sources are industry-body pages, and the owner decision on that is still open (F-04, F-07).
- The RBI 3-day window is stated without its scope (F-08).
- No Blockers were found. Under the skill's rule, any Major finding means FAIL.
