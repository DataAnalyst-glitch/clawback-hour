# country-packs task 7.1: night-watch safety review (as read, 15 Nov 2026)

Provenance: night-watch is read-only and cannot save files, so the orchestrator saved its reply here. The text below is a condensed relay, not word for word. Nothing was run by the reviewer or by Kiro. A PASS or FAIL here means "as read" only. This is not the final verdict: count-architect and grim-judge come after the owner's `npm run check` (factory-line step 5).

Verdict of the reviewer: FAIL. Reasons: 1 Blocker, 2 Major, several Minor (listed below).

| # | Severity | Finding | What the orchestrator did |
| --- | --- | --- | --- |
| 1 | Blocker | `in.json` step `bank-block` had `critical: false`; D4 says the bank step is critical | Changed to `critical: true` (the decision wins over the starter data). Needs owner confirmation; revert is one word |
| 2 | Major | Brand names used as red-flag keywords: FedEx (IN), Microsoft support, AnyDesk, IRS (US), no PayPal (GB); Telegram and WhatsApp recruiter (Minor) | Not changed; owner decision (keywords are matching terms, not logos or fixtures) |
| 3 | Major | Contact `name` and the India `own-bank` `value` are English-only text, `refFormats[].label` and `packetFields[].portalField` too (i18n rule 1) | Not changed; the schema has no message keys for them; owner decision, follow-up spec |
| 4 | Minor | Many claims carry only the `needs-official-url` marker (steps tell, evidence, confirm, save-ack, report-1930, five India fact cards, packetFieldsSource, most US and GB scam cards and contacts). Allowed in build mode; release mode rejects them | Left, by decision 3 |
| 5 | Minor | `status: ready` with `-draft` versions and markers; `meta.lastVerified` (2026-11-06) is older than several `asOf` dates; `asOf` mixes publication dates (2017-07-06 RBI circular, 2026-02-11 PIB) and read dates; the 2017 RBI circular may be superseded | Left; recorded |
| 6 | Minor | GB: `bank-159` name embeds "159"; `spam-7726` is typed `phone` but is an SMS short code; `helplineContact` is Report Fraud phone while the first critical step is 159; 0300 123 2040 to re-verify; "safe account" in a quoted scam phrase needs a copy-lint allowance | Left; recorded |
| 7 | Minor | Telugu and Hindi drafts (non-native read): chakshu purpose drops "or message"; ownBank purpose drops "and record the fraud"; te digital-arrest says "not in law"; te Tele-MANAS word is stronger than "overwhelmed"; te "receipt number" for acknowledgement number; red-flag lists differ between languages | Left; native review T-020 |
| 8 and 9 | Info | No "safe" claim, no recovery promise, no "must", no blame, no identifiers; numbers only through placeholders; industry bodies only as labelled secondary links; US has no FTC contact and no helpline; no validator path prints a pack value | none |
