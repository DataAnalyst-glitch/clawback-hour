# Submission cleanup checklist (30 Nov to 3 Dec 2026)

Recorded 16 Nov 2026 by ghost-scribe from the owner's list (not seen by Kiro). Every box is open. Nothing here is verified.
Use it with `docs/REPO_CLEANUP.md` (T-068), `docs/SUBMISSION_QA.md` (T-034) and the calendar in `docs/TODO.md`. It adds no feature and no scope (D102).
Rules wording below is the owner's list. The owner re-reads the official rules in a browser first (T-093); a line that the rules page does not say is marked "owner to check".

## Dates

- [ ] Repo public by 29 Nov (T-030, T-080).
- [ ] 30 Nov: tag `firebase-submission` on the submitted commit and submit to the hybrid AI track (T-083). Its deadline is 30 Nov 2:00 PM PT (1 Dec 03:30 IST). It has its own video (T-082).
- [ ] 3 Dec IST: submit to Kiroween and tag `kiroween-submission` (T-083, T-038). The Kiroween deadline is 4 Dec 2:00 PM PT.
- [ ] Judging runs 16 Dec to 29 Jan; the tagged commit stays untouched (T-093 (c)).

## Repo content

- [ ] Delete temp and scratch files: `lint.json`, `lint-out.txt` and any other scratch file (see `docs/REPO_CLEANUP.md`).
- [ ] No `.env`, key, token or password anywhere: repo, history of the submitted commit, README, Devpost text or video frames. Run the secret scan. The App Check debug token is never committed (D100).
- [ ] An OSI-approved LICENSE file is in the repo and shows in the GitHub About box (MIT, D83, T-030).
- [ ] `THIRD_PARTY_NOTICES.md` exists (T-079).
- [ ] README has run instructions that work from a clean clone (T-114 is the real `npm run setup` run).
- [ ] The `/.kiro` folder is at the repo root and is not gitignored (AGENTS.md, factory-line.md, "Submission guard").
- [ ] Names in the evidence transcripts are checked and removed where needed (N-07, T-070 item 1, T-132).
- [ ] No real victim data, no real brand names in demos, fixtures or screenshots (legal-safety.md).
- [ ] Scaffolding files that must leave main before the repo goes public are archived (T-068).

## Public URL

- [ ] A working demo URL, free and unrestricted, stays up until 29 Jan 2027.
- [ ] The URL needs no login, no key and no payment.

## Video

- [ ] Under 3 minutes.
- [ ] Public on YouTube.
- [ ] Shot on the intended device (owner to check: the saved rules file does not say this; the journal of 16 Nov 2026 notes it).
- [ ] In English, or with English subtitles.
- [ ] Real footage only (D97 (e)); the golden-hour reason in the first 20 seconds (D80).
- [ ] No key, password, real phone number or real account number on screen.
- [ ] The Firebase cut is a separate video with no Kiro or other third-party branding (T-082).

## Words

- [ ] Copy-lint pass for over-claims in the app, README, Devpost text and video script: no "guaranteed", "fraud-proof", "100% recovery", "risk-free" or any recovery promise (T-160, D114, legal-safety.md rule 3).
- [ ] Footer notice: "Clawback Hour is not a law firm or a bank. This is not legal advice."
- [ ] Disclosure of work done before 30 Oct 2026 is in the submission text (T-135, T-081).
- [ ] Blog post and Social Blitz post are public, with their links in the form (T-036, T-093 (b)).

## Final check

- [ ] `npm run check:ci` is green on the submitted commit (owner run and CI).
- [ ] The full independent review has run and the verdict is on file (D112).
- [ ] Proof screenshots are saved under `docs/evidence/kiro-usage/` (T-113, due 29 Nov).
