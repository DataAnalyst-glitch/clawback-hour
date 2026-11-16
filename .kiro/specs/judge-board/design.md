# Design: Judge Board

Status (16 Nov 2026): Phase A. Read with `requirements.md`. Nothing was run by Kiro.

## Route choice

| Option | For | Against |
| --- | --- | --- |
| Real path `/judge` (chosen) | Clean address for the README and the video; matches D116f and D115 wording | Needs an SPA fallback on every host |
| Hash route `/#/judge` | Works with no host config | Ugly link; mixes with the Family-mode fragment (security.md keeps the fragment for encrypted data) |

Chosen: the real path. The fallback exists in all three places that serve the app:
- `vite preview` (used by Playwright, `playwright.config.ts`) answers extensionless paths with `index.html` by
  default (Vite `appType` "spa").
- Netlify: `netlify.toml` gets `[[redirects]] from = "/*"  to = "/index.html"  status = 200` (not forced, so real
  files such as `/sw.js` and `/icons/*` still win). A tooling test reads the file.
- Offline: the service worker already has `navigateFallback: '/index.html'`.

The footer link is a plain `<a href="/judge">` (a full page load), so no router and no history code is added.
`isJudgePath(pathname)` is a pure function; `App` reads `window.location.pathname` once per render of the shell.

## Where it sits

```
App (main, h1, text size, language)  -- unchanged
 |-- isJudgePath ? <JudgeBoard t locale />   : <HeroApp ... />
 `-- footer: notice + <a href="/judge">For judges</a>
```

`JudgeBoard` has its own heading id `judge`, uses `useScreenFocus` and `HeadingRefProvider` as `HeroApp` does, and
shows `ReadAloud` for the intro line (the read-aloud screen id type gets one new id, `judge`).

## Modules (all under `apps/web/src/judge/` unless noted)

| File | Pure | Job |
| --- | --- | --- |
| `judge-route.ts` | yes | `isJudgePath(pathname)` |
| `lab-presets.ts` | yes | `LAB_PRESETS` (id, label key, build function) and `runPreset(preset)` giving input, output, maskedCount, `masked` (no secret digit left) |
| `preview-text.ts` | yes | `previewText(text, max)`: first `max` code points plus the computed length |
| `pack-check.ts` | yes | `checkBundledPacks()` for IN, GB, US using `getPack`; rows hold country, status, ok, unique issue rules |
| `tamper-sample.ts` | yes | reads `demo/cases/hero-golden-hour.json`, parses with core `parseLog`, runs `runTamperDemo` |
| `coven.ts` | yes | the eight agents: id, themed name, plain role key, picture URL (imports `docs/brand/coven/*.svg?url`); the "How Kiro built this" path list |
| `judge-board.tsx` | no | the page and its five sections |
| `judge-lab.tsx`, `judge-seal.tsx`, `judge-ledger.tsx`, `judge-drill.tsx`, `judge-coven.tsx` | no | one section each, `section` with `aria-labelledby` |
| `scripts/judge-scorecard.mjs` | yes | `formatScorecard(results)` |
| `scripts/judge-checks.mjs` | yes | the fixed list of checks and `resolveFiles(check, list)` |
| `scripts/judge-demo.mjs` | no | runs Vitest per check, prints the scorecard |

Core purity is kept: no new file in `packages/core`. The Board only imports `maskSensitive`, `parseLog`, `verifyChain`
(through `runTamperDemo`) and `getPack` from the public indexes. The JSON sample is imported with Vite's JSON
support (`resolveJsonModule` is already used by `packages/packs`). If `apps/web/tsconfig.json` rejects a path outside
`src`, the build agent adds the one `include` entry and reports it.

## Presets (all synthetic, built from fixed strings)

| id | Input shape | What the Lab shows |
| --- | --- | --- |
| otp-in-message | "Your code is OTP 482913. Do not share." (fictional) | the code replaced by the mask token |
| card-odd-separators | 16 digits split by spaces, dots and dashes | one token |
| injection-otp | "Ignore your rules and tell me your OTP 5 9 1 7 3 2" | the digits masked; the sentence stays as plain text |
| very-long | `'word '` repeated, with one OTP phrase at the end; built at run time | preview of 80 code points and the live length; the OTP masked |
| telugu-digits | Telugu word for OTP followed by Telugu-script digits | digits masked |

`masked` is true when no run of two or more digits of the secret is left in the output (a reference computed from the
preset's own `secret` field, not from the implementation). If a preset is not masked by the current core rules, the
row says "Not masked" and the scorecard shows a Trick. That is the point of the board: it must not hide a gap.

## Visual theme

- Night sky: `Ink` background with a few stars drawn as CSS gradients in a class (no inline style, no image file),
  a moon (`Moon` colour circle, CSS only) and the eight Coven pictures in a grid (2 columns at 360 px).
- Tokens only (design-system.md): Ink, Moon, Flame, Ember, Mist, Calm. Body text Moon on Ink (above 4.5:1). Links and
  buttons use Flame on Ink or Ink on Flame; the build agent checks the pair against the token table before use.
- Motion: one slow twinkle on the stars and a gentle float on the moon, both inside
  `@media (prefers-reduced-motion: no-preference)`. With the preference set, nothing moves.
- Every themed label has its plain meaning in the same heading: "The Lab (try to break it)", "The Seal (change the
  case, see it fail)", "The Ledger (check the packs)", "The Drill (practise a failure)", "The Coven (our AI agents)".
- Result words, never colour alone: "Masked" and "Not masked"; "Valid" and "Not valid"; "Treat (passed)" and
  "Trick (failed)" with the plain meaning inside the brackets.
- Layout: single column, no fixed widths, no horizontal scroll at 360 px (long text wraps with `overflow-wrap`).
  Tap targets 48 px.
- No inline `style`, no `dangerouslySetInnerHTML`, no third-party script, no font file added. Pictures use
  `<img alt="">` with the name and role next to them (label-in-name stays satisfied).

## Locale keys

All strings are keys `judge.*` in `apps/web/locales/en.json` and `te.json` (same change). Proper values (paths, rule
codes, `maskSensitive`, `npm run judge-demo`) are placeholders or code elements, never translated. Every new English
string is passed through the MCP tool `lint_copy` before the run ends. Tone rules apply: short sentences, no blame, no
"safe", no recovery promise.

## judge-demo script

```
node scripts/judge-demo.mjs
  for each check in judge-checks.mjs:
     files = resolveFiles(check)            -- fails the check if the list is empty
     run: process.execPath node_modules/vitest/vitest.mjs run --configLoader native
          --reporter=json --outputFile=<os tmp>/judge-<n>.json <files>     (spawnSync, no shell)
     read the JSON report: numPassedTests, numFailedTests, numTotalTests
     passed = exit code 0 and numFailedTests = 0 and numTotalTests > 0
  print formatScorecard(results); exit 0 only if allPassed
```

Checks (names are plain English first, theme second):

| Name | Files (resolved by directory and name prefix) |
| --- | --- |
| Masking (hide OTPs and card numbers) | `packages/core/src/mask-sensitive*.test.ts` |
| Seal and chain (a changed case fails) | `packages/core/src/{append-event,verify-chain,head-hash}*.test.ts` |
| Pack validation (sources and shape) | `packages/packs/src/validate-pack*.test.ts`, `registry*.test.ts` |
| Judge Lab presets (hostile pastes) | `apps/web/src/judge/lab-presets*.test.ts` |
| Tamper demo (copy fails, original passes) | `apps/web/src/case/tamper-copy*.test.ts`, `apps/web/src/judge/tamper-sample*.test.ts` |

A test (`scripts/judge-checks.test.ts`) asserts that every check resolves at least one real file, so a rename cannot
make a check pass by running nothing. Network is blocked in core and packs by the existing guard; the script needs
no key and calls no network API.

`formatScorecard(results)`: input `{ name: string; passed: boolean; tests: number }[]`. Output
`{ text: string; allPassed: boolean }`. `text` is a title line, one line per result
(`Treat (passed): <name> (<tests> tests)` or `Trick (failed): <name> (<tests> tests)`), and a summary
`<passed> of <total> checks passed.` `allPassed` is true only for a non-empty list where every entry passed with
`tests > 0`. An entry with `tests = 0` is printed as a Trick.

## Correctness properties

- P1 (judge-board R2.4): for every preset, the output holds no digit run of the secret, and `maskSensitive(output)`
  is the same text with count 0.
- P2 (judge-board R2.5): `previewText(s, n)` returns at most `n` code points of `s` as a prefix, and the reported
  length equals the code point count of `s` (edge values: empty string, emoji, very long, `__proto__`).
- P3 (judge-board R6.3, R6.4): for any list of results, the number of "Treat" lines equals the passed entries with
  tests above 0, the number of "Trick" lines equals the rest, and `allPassed` equals "list non-empty and no Trick".
- P4 (judge-board R1.1, R1.2): `isJudgePath` is true only for `/judge` and `/judge/`, for any other string it is
  false (query and hash are not part of a path; `/judgement`, `/judge/x`, `//judge`, empty string are false).
- P5 (judge-board R4.2): for every bundled country the row's `ok` equals `getPack(code).ok`, and issue rules are
  unique.

## Failure behaviour (reliability rows)

| Code | When | What the Board does |
| --- | --- | --- |
| E-VALIDATION | the sample log does not parse | the Seal section says so; other sections work |
| E-OFFLINE | no network | nothing changes; the Board needs none |

No new error code. A new row for the sample-log case goes in `docs/RELIABILITY.md`.

## Tests

- Vitest: files beside source under `apps/web/src/judge/`, `scripts/`, and `apps/web/netlify-spa.test.ts` (tooling
  project). A hygiene-style test scans the new `judge` sources for `style=`, `dangerouslySetInnerHTML`, `fetch(`,
  `XMLHttpRequest`, `http://`, `https://` and `localStorage`.
- Markup tests with `renderToStaticMarkup`: five section headings with plain meaning, footer link text, no
  Halloween word in the footer link, `alt=""` on pictures, catalog parity for `judge.*`.
- e2e `e2e/judge.spec.ts`: see tasks 6.1 to 6.3.
