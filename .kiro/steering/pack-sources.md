---
inclusion: fileMatch
fileMatchPattern: "packages/packs/**"
---

# Pack sources

- Every contact, step and deadline has `source.url` on an official domain (government, regulator, police,
  bank-of-record) and `source.asOf`. No blogs, news or commercial sites as sources.
- `meta.lastVerified` must be within 90 days at release.
- Deadlines that change by date use `effectiveFrom`.
- Paid cases must contain at least one `critical` step.
- Never put an OTP, card or account pattern in a pack.
- The starter packs contain draft sources (for example taxguru, signaltools, zemplerbank) that must be
  replaced with official sources before release. UK and US contacts must be re-verified on official sites.
