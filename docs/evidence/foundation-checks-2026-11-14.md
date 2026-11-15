# Foundation checks, 14 Nov 2026

Run outside the sandbox by the human, branch `kiro/foundation`. Numbers read from `.lighthouseci/lhr-*.json` with a Node one-liner. Raw reports stay local (`.lighthouseci/` is git-ignored).

## Playwright e2e (`npm run e2e`, PW_CHROME_CHANNEL=chrome)
- 7 of 7 passed, including R13.8 offline reload and axe (no violations).

## Unit (`npx vitest --run apps/web/security-headers.test.ts`)
- 10 of 10 passed.

## Lighthouse CI (`npm run lhci`, 3 runs, http://localhost:4173/, CLAWBACK_LHCI=1)
- All assertions passed.

| Run | Performance | Accessibility | Interactive (ms) | LCP (ms) | CLS | Total byte weight (B) |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 0.98 | 1.00 | 2013.52 | 2013.52 | 0 | 75632 |
| 2 | 0.98 | 1.00 | 2008.645 | 2008.645 | 0 | 75632 |
| 3 | 0.98 | 1.00 | 2007.143 | 2007.143 | 0 | 75632 |
| Median | 0.98 | 1.00 | 2008.645 | 2008.645 | 0 | 75632 |

Notes:
- Lighthouse throttling profile: not recorded here (not available).
- Interactive and LCP are equal in every run, as reported by the audits.
