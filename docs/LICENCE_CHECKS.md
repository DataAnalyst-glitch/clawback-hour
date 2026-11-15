# Third-party data licence checks

| Data | Use | Licence | Decision | Checked |
| --- | --- | --- | --- | --- |
| Phishing.Database (github.com/Phishing-Database/Phishing.Database) | D77 offline "known dangerous link" snapshot | MIT | **Use.** Keep the MIT notice in `NOTICE`; bundle a compact snapshot (hashed or filtered list; the full list is about 650k domains, too big for the PWA), refreshed by a CI script, never fetched at runtime. | 2026-11-13 |
| URLhaus (abuse.ch) | Malware URLs | Terms changed (Spamhaus is now the primary licensee; terms updated Oct 2026) | **Do not use** for now; re-check only if needed. | 2026-11-13 |
| OpenPhish community feed | Phishing URLs | "Available free of charge"; no clear redistribution licence | **Do not bundle.** | 2026-11-13 |

Rule (D35, D77): no scraping, no runtime calls to blocklist services, and a miss never says "safe".

## Development dependencies

| Package | Version | Licence | Use | Why | Checked |
| --- | --- | --- | --- | --- | --- |
| tsx | 4.23.15 | MIT | Dev-only; never imported by `apps/web/src` or `packages/*/src`, never in the production bundle | Runs the TypeScript core in `scripts/seed-demo.mjs` (`node --import tsx`) | 2026-11-15 |

Owner decision, 15 Nov 2026: approved as an exact-pinned root devDependency.
