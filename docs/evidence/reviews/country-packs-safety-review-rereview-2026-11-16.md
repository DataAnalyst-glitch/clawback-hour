Relayed copy saved by the orchestrator, verbatim, the reviewer agent has no write tool.

# Country packs safety re-review T-145 (as read)

- Date: 2026-11-16
- Commit: 1741062, branch kiro/country-packs
- Reviewer: did not write the change.
- Files read in full: packages/packs/in.json, gb.json, us.json; docs/facts.json; docs/evidence/reviews/country-packs-safety-review-2026-11-16.md.
- Files read in part: docs/DECISIONS.md (D106 and its 16 Nov amendment only).
- Rules: steering files as supplied in session context (not opened on disk).
- Not read: packages/packs/src/, packages/packs/test/, app locale catalogs.
- Line numbers: none given; locations are JSON ids and keys.

Verdict as read, not run; a green CI run is still required.

## Checklist
1. No unsourced legal-sounding or absolute claim in en/te/hi: PASS. Every fact.* card in IN and GB, and the US techSupport/taskJob cards, is neutral ("These signs can point to a scam. Check with your bank or an official channel before you act."). The only remaining absolute sentence is us.json fact.govImpersonation, which cites the official FTC URL (F13, verified-official).
2. India (ready): official source URL on every helpline contact: PASS. helpline-1930 and ncrp-portal (PIB, F1), own-bank (RBI, F5), chakshu (F9), upi-dispute (F11), tele-manas (F6). lastVerified 2026-11-06 is within 90 days.
3. GB and US are draft: PASS. gb.json meta.status is now "draft"; us.json was already "draft".
4. needs-official-url markers kept where unsourced: PASS. They remain on India steps tell/evidence/confirm/save-ack, deadline report-1930, all India scripts and packetFieldsSource; on GB call-159, bank-159, police-scotland, spam-7726, deadline bankContact and all scripts; on US call-bank, own-bank, wire-recall and four scripts.
5. No official URL added that is absent from docs/facts.json: PASS. IN uses F1, F5, F6, F9, F11. GB uses F38, F15, plus F39 and F14 as industry-body secondaries. US uses F41 and F13.
6. "Check with your bank" beside deadlines: PASS (IN deadline.bankZeroLiability, GB deadline.appClaim, and te/hi).
7. deadline.bankZeroLiability matches F5 and does not claim every case: PASS. It says the window is "in RBI rules for unauthorised transactions caused by a third-party breach", "You may want to tell your bank within {count} working days of its message", and "Check with your bank whether it applies to your case". te and hi carry the same scope.
8. te and hi add no claim absent from en: PASS. Compared sentence by sentence. A few are shorter than en (ownBank.purpose drops "and record the fraud"; chakshu.purpose drops "or message"), which adds no claim. They are still AI drafts needing native review (T-020, T-143).
9. No "must", no recovery promise, no "safe" as an assurance: PASS. "safe account" appears only as a quoted scam phrase in the GB red-flag list.
10. No identifiers: PASS. Only official helplines and portals (1930, 159, 101, 7726, 14416, 0300 123 2040).
11. Bank step critical: PASS. in.json bank-block, gb.json call-159 and us.json call-bank all have critical: true.
12. Tone calm and blame-free; no graveyard imagery: PASS.

## Status of F-01 to F-08
- F-01 (in fact.digitalArrest, en): CLOSED. Text is neutral. The marker and F12 needs-official-url stay for the release gate.
- F-02 (te legal assertion): CLOSED. te text is neutral and matches en.
- F-03 (India "never" claims in en/te/hi): CLOSED.
- F-04 (GB fact.safeAccount): CLOSED for the text. The source is still marker plus industry-body secondary. The owner decision on industry-body pages (F10, F14, F39 notes) is open and belongs to T-147.
- F-05 (US techSupport, taskJob, grandparent): CLOSED. techSupport and taskJob are neutral. govImpersonation is sourced (F13). grandparent is now an instruction, not an absolute claim (see Minor 2).
- F-06 (ready status): CLOSED under the D106 amendment. GB is draft. IN stays ready under the three amended criteria. The "-draft" version string and the markers on India critical steps belong to the T-147 release gate.
- F-07 (GB 159/101/7726 unsourced): CLOSED for app-showing, because GB is draft. The numbers stay unsourced until T-147.
- F-08 (RBI scope): CLOSED.

## Findings
### Blocker
None.
### Major
None.
### Minor
1. in.json deadline.report1930 (marker stays; F7 is needs-official-url). The golden-hour claim behind "Acting in the next few minutes helps most" has no official URL yet. Carry-over of F-09. Resolve before the release gate.
2. us.json fact.grandparent. This is calm practical advice, not a legal claim. Its script source is still a needs-official-url marker. Source it from an FTC page at the gate.
3. us.json fact.govImpersonation. The sentence is an absolute "never" but is sourced (F13). The card text does not name the FTC as the source. Consider attributing it.
4. in.json own-bank source. The RBI zero-liability circular does not strictly support "block your card or UPI". The purpose text is neutral, so this is a note.
5. Real brand and agency names as red-flag keywords (FedEx, CBI, Microsoft support, AnyDesk, IRS, no PayPal). Carry-over of F-11. Owner call. No logos appear.
6. te and hi are AI drafts needing native review (T-020, T-143). Their fact.* and deadline.* texts add no claim.
7. in.json meta.version is "0.2.0-draft" while status is "ready". The D106 amendment allows this. The T-147 release gate must clear it, along with all markers.

Verdict as read, not run; a green CI run is still required.

PASS

Reasons:
- The unsourced absolute "never" claims from F-01 to F-05 are replaced by neutral wording in en, te and hi. The one remaining absolute sentence (US fact.govImpersonation) cites an official FTC page.
- India is ready and meets the D106 amendment: every contact has an official URL, lastVerified is within 90 days, and every claim is sourced or neutral.
- GB and US are draft, and every needs-official-url marker is retained.
- No URL appears that is absent from docs/facts.json.
- deadline.bankZeroLiability states the F5 scope and gives "check with your bank" beside the deadline.
- te and hi add nothing beyond the English text. No "must", no recovery promise, no "safe" as an assurance, no identifiers, and the bank step stays critical.
- Open items go to the T-147 release gate and to owner decisions: the industry-body source policy, the markers, and the draft version string. This verdict is as read only, and a green CI run is still required.
