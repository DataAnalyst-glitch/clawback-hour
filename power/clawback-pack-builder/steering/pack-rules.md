# Pack rules (Clawback Hour)

1. **Official sources only:** government, regulator, police, central bank or national cyber-crime portal pages. No blogs, news, forums or AI answers.
2. **Every fact is sourced:** each contact, step and deadline carries `source.url` and `source.asOf` (YYYY-MM-DD).
3. **Unsourced = left out:** list it as "Unverified" in the chat reply; never guess a number, phone line or deadline.
4. **Same shape as `in.json`:** keep field names, keep ids in snake_case, keep `meta.version`, `meta.lastVerified`, `meta.license` (CC0).
5. **Bank step is critical:** the step that asks the victim's bank to block or recall money keeps `"critical": true`.
6. **No identifiers:** packs never contain a real person's phone, account, UPI or card number; only official helpline numbers.
7. **Deadlines are labelled:** a deadline worked out from a rule is labelled `"calculated"`; one quoted from a source is labelled `"official"`.
8. **Validator must pass** before the safety review; the safety review must PASS before merge.
9. **Plain language keys:** user-facing text goes through `reasonKey` / i18n keys, never hard-coded sentences in the pack.
