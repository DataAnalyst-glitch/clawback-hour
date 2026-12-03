# Hybrid AI: how it works and where to see it

Clawback Hour uses AI to suggest the fields of a pasted scam message. It runs on the device first. A cloud model is used only after the person taps to allow it, and it sees only masked text. Every AI value has to quote the person's own text, and the person confirms each value. If AI is off, slow or wrong, the person fills the fields by hand.

Why hybrid: the full message stays on the device, the helper works with weak or no network, and the cloud sees only masked text, after consent ([`DECISIONS.md`](DECISIONS.md), D100 and D124).

This page stands on its own. You do not need the README to follow it.

Status words follow [`KIRO_USAGE.md`](KIRO_USAGE.md): **Configured** means the code exists. **Verified** means a CI run covers it. A live check is listed separately where it has not been done. Done on 4 Dec 2026 ([record](evidence/2026-12-03-owner-checks.md)): the final judge-demo run, a rollback drill, and an uptime monitor on the home page (owner report). Owner checks of 30 Nov 2026 are in [`evidence/2026-11-30-owner-checks.md`](evidence/2026-11-30-owner-checks.md).

## 60-second path

Live site: <https://clawback-hour.netlify.app>

1. Open `/?drill=ai-down`. Start the case and reach the details step. You should see the fields stay open for you to fill by hand, and the 1930 button stay on screen.
2. Open the live site without a drill. On the details step, paste this made-up message: `Your parcel is held. Pay 499 to ref 123456789012 today.` You should see the helper try on the device first.
3. If your browser has no ready on-device model, you should see the panel "Use cloud help for this message?" with the exact masked text that would be sent. Nothing leaves the device until you tap "Use cloud help for this message".
4. After the answer, you should see each AI value marked "Suggested. Please check it.", with a line saying where it was filled ("on-device AI" or "cloud AI") and the time it took. Nothing counts until you confirm it.

Use only made-up text. Never paste a real OTP, PIN or card number.

## Live evidence

Each row is one dated report from the Owner, who ran the check by hand. Each is labelled "owner report". The CI row is the Owner's reading of a CI run, not a check the Owner ran by hand.

| Label | Date | What the Owner saw | Result |
| --- | --- | --- | --- |
| Owner report | 25 and 26 Nov 2026 | Gemini Nano answered on the device in the Owner's Chrome | Answers took 14.7 to 17.7 s |
| Owner report | 28 Nov 2026 | On-device AI on the live site, in Chrome | The fields were filled in 17.1 s |
| Owner report | 26 Nov 2026 | Production cloud answer through Firebase AI Logic, with App Check (reCAPTCHA Enterprise) | Answer took 3.1 s |
| Owner report | 28 Nov 2026 | Live `/?drill=ai-down` | The manual path showed |
| Owner report | 28 Nov 2026 | Remote Config `ai_kill_switch=true` on the live site | The app showed "The helper is not available now..." The Owner set it back to `false` |
| Owner report | 28 Nov 2026 | Offline readiness in real Chrome: service worker active, 26 precached files covering every page asset, a `tel:1930` link | Found as listed. The airplane-mode check was done on 30 Nov 2026 (next row) |
| Owner report | 30 Nov 2026 | Android Chrome, installed PWA, airplane mode: the app opened, the case resumed, and Call 1930 opened the dialer | Passed |
| Owner report | 30 Nov 2026 | Android Chrome, live site: no on-device model, so the consent panel showed. After the tap, the cloud fill took 3.1 s | Cloud fallback worked on a phone |
| Owner report | 30 Nov 2026 | A confirmed amount survived an app restart and reached the call script | Passed |
| Owner report | 28 Nov 2026 | The live site served `index-Rxi1YLTI.js`. A reload moved an old bundle to the new one | The update path worked |
| Owner report | 28 Nov 2026 | An injected Netlify script on the page, in real Chrome | The Trusted Types CSP blocked it |
| Owner report | 29 Nov 2026 | Cloud answer on the live site, with the Network tab open in Edge DevTools | One request after the tap, with masked text. The app showed "Filled by cloud AI (masked text) in 2.3 s". Details in "What left the device" |
| Owner report | 28 Nov 2026 | CI run 46165256364 on PR #74 | 3307 tests in 269 files and 174 e2e tests passed. Entry JavaScript 80.40 kB gzip. Budgets PASS. No Lighthouse score is claimed |

## How one request flows

```mermaid
sequenceDiagram
    actor P as Person
    participant M as Mask (on device)
    participant D as On-device model
    participant C as Consent panel
    participant L as Cloud model (Firebase AI Logic)
    participant K as Cite check
    P->>M: Paste message
    M->>M: Mask OTP, PIN, card and account numbers
    M->>D: Masked text
    alt Device model is ready
        D-->>K: Proposed fields
    else Device model not ready
        D->>C: Show exact masked text
        C->>P: Use cloud help for this message?
        alt Person taps to allow
            P->>C: Allow
            C->>L: Masked text only (App Check token, kill switch and model name from Remote Config)
            L-->>K: Proposed fields
        else Person declines, AI off, slow or invalid
            C-->>P: Manual fields, 1930 button stays
        end
    end
    K->>K: Keep a value only if it quotes the input
    K->>P: Proposed values with source badge
    P->>P: Person confirms each value
```

## Rules and where to see them

| Rule | Code | How to see it on the live site | Status |
| --- | --- | --- | --- |
| Masking runs on the device before any AI call | [`apps/web/src/ai/mask-before-cut.test.ts`](../apps/web/src/ai/mask-before-cut.test.ts), [`apps/web/src/ai/build-request.ts`](../apps/web/src/ai/build-request.ts), [`apps/web/src/ai/pipeline.ts`](../apps/web/src/ai/pipeline.ts) | The consent panel shows the masked text, with digits hidden, before anything is sent. The Lab on `/judge` has a prompt-injection case ("A line that asks for your OTP") and a Telugu-digits case ("Digits written in Telugu"), both defined in [`apps/web/src/judge/lab-presets.ts`](../apps/web/src/judge/lab-presets.ts) | Verified in CI (unit and property tests) |
| Firebase AI Logic is imported and called at runtime | [`apps/web/src/ai/firebase-runtime.ts`](../apps/web/src/ai/firebase-runtime.ts) imports `firebase/ai` and calls `getGenerativeModel` and `generateContent`. [`apps/web/src/ritual/ai-ports.ts`](../apps/web/src/ritual/ai-ports.ts) loads it with `import()` on the first AI request, so the SDK is not in the first load. Test: [`apps/web/src/ritual/ai-ports-lazy.test.ts`](../apps/web/src/ritual/ai-ports-lazy.test.ts) | After a paste, a cloud answer is marked "Filled by cloud AI (masked text) in N s" on the details step. The marker is text, not a visual badge | Verified in CI (unit tests); live check passed once (owner report, cloud answer in 3.1 s on 26 Nov 2026) |
| On-device first, cloud as the fallback | [`apps/web/src/ai/consent.ts`](../apps/web/src/ai/consent.ts) (`inferenceModeFor`: `only_on_device` before consent, `prefer_on_device` after). [`firebase-runtime.ts`](../apps/web/src/ai/firebase-runtime.ts) reads `inferenceSource` on each answer. Warm-up: [`apps/web/src/ai/warm-device.ts`](../apps/web/src/ai/warm-device.ts) | An answer made on the device is marked "Filled by on-device AI in N s". This needs Chrome with the Prompt API and a downloaded model | Verified in CI for the logic. Owner report: Gemini Nano answers ran in the owner's Chrome on 25 and 26 Nov 2026, in 14.7 to 17.7 s, and on 28 Nov 2026 on-device AI filled the fields in 17.1 s |
| Ask before cloud | [`consent.ts`](../apps/web/src/ai/consent.ts) (`recordCloudConsent`, in memory for this page only). [`ai-ports.ts`](../apps/web/src/ritual/ai-ports.ts) (`grantCloudConsent`). Texts: `ritual.cloud.*` in [`en.json`](../apps/web/locales/en.json). Test: [`details-body.consent.test.tsx`](../apps/web/src/ritual/details-body.consent.test.tsx) | The panel "Use cloud help for this message?" shows the masked text that would be sent. Nothing goes to the cloud without the tap | Verified in CI |
| App Check protects cloud calls | [`firebase-runtime.ts`](../apps/web/src/ai/firebase-runtime.ts) (`startApp` with the reCAPTCHA Enterprise provider; `appCheckReady` gets a token before a cloud call). The debug token is loaded only in dev through [`dev-debug-token.ts`](../apps/web/src/ai/dev-debug-token.ts) | No screen shows App Check. It shows only as a cloud call that works or fails. Owner report: the production cloud answer took 3.1 s through Firebase AI Logic with App Check | Executed; live check on production passed once (owner report, 26 Nov 2026) |
| Remote Config kill switch and model name | [`firebase-runtime.ts`](../apps/web/src/ai/firebase-runtime.ts) (`REMOTE_KEYS.killSwitch`, read once at start, bounded to 3 s, defaults in code). Acts on the value in [`firebase-port.ts`](../apps/web/src/ai/firebase-port.ts). Test: [`firebase-runtime-start.test.ts`](../apps/web/src/ai/firebase-runtime-start.test.ts) | When the switch is on, the app shows "The helper is not available now. Please fill these fields yourself." Owner report: seen on the live site on 28 Nov 2026, then switched back off | Verified in CI; live check done once (owner report) |
| Every AI value quotes the person's text, or it is dropped | [`apps/web/src/ai/cite.ts`](../apps/web/src/ai/cite.ts), [`validate-answer.ts`](../apps/web/src/ai/validate-answer.ts), [`schema.ts`](../apps/web/src/ai/schema.ts). Evals: [`apps/web/src/ai/evals/run-evals.ts`](../apps/web/src/ai/evals/run-evals.ts) | A proposed value you cannot find in your own message does not appear | Verified in CI (property tests) |
| The person confirms | The details step shows AI values as "Suggested. Please check it." until the person confirms each one | Tap to confirm a value. Unconfirmed values are not used | Verified in CI |
| AI off, slow or wrong: manual path | [`ai-ports.ts`](../apps/web/src/ritual/ai-ports.ts) (`createUnavailablePort`, drill ports). Time limit 8 s in [`firebase-runtime.ts`](../apps/web/src/ai/firebase-runtime.ts). E2E: [`e2e/ritual-failure.spec.ts`](../e2e/ritual-failure.spec.ts) | Open `/?drill=ai-down` (AI returns an invalid answer) or `/?drill=slow` (AI never answers). The fields stay editable and the 1930 button stays on screen. Owner report: `/?drill=ai-down` showed the manual path on the live site on 28 Nov 2026 | Verified in CI (e2e); live check done once for `ai-down` (owner report) |

Failure codes and what each one does are in [`RELIABILITY.md`](RELIABILITY.md) (E-AI-NO-DEVICE, E-AI-INVALID, E-KILL-SWITCH). The diagram of the whole system is in [`ARCHITECTURE.md`](ARCHITECTURE.md), flow B.

## What left the device

Owner report, 29 Nov 2026. The owner watched the Network tab in Edge DevTools on the live site while using a made-up paste. Nothing here is a CI result, and Kiro did not see the traffic. No token and no request header is published here.

| Moment | What the owner saw |
| --- | --- |
| Before the consent tap | No `generateContent` request had been sent |
| After the tap on "Use cloud help for this message" | One POST to `firebasevertexai.googleapis.com`, path ending `/gemini-3.5-flash-lite:generateContent` |
| What the request carried | The pasted text with the code masked: "... OTP 482913." went out as "... OTP ••••". The text was sent as data, not as instructions |
| What the request asked for | A response schema with `additionalProperties` set to `false` |
| What the app showed | "Filled by cloud AI (masked text) in 2.3 s" |

What this shows: masking ran before the request, the request waited for the tap, and the model was asked for a closed JSON shape. What it does not show: how the provider handles the masked text afterwards (see [`PRIVACY.md`](PRIVACY.md)), or that every identifier format is caught (see Limits).

The model name in the request is `gemini-3.5-flash-lite`, which is also the code default (`DEFAULT_MODEL_NAME` in [`firebase-runtime.ts`](../apps/web/src/ai/firebase-runtime.ts)). [`D100`](DECISIONS.md) (m) had named `gemini-3.8-flash`. [`D148`](DECISIONS.md) keeps `gemini-3.5-flash-lite` for the release because it was tested live (2.3 s on 29 Nov 2026), the Gemini API deprecations page lists no shutdown date for it, and Google lists it among the recommended current models (the last two are the owner's reading of Google's pages). No code or Remote Config change was made. The name can still be set in Remote Config (`ai_model_name`).

## Limits

- On-device answers need Chrome with the Prompt API and a downloaded model. Many browsers have none, so the cloud panel or the manual path is what they see.
- The cloud model sees masked text only, after the person taps. Masking is pattern based and cannot promise to catch every identifier.
- AI never decides. Rules and the person do.

The safety rules behind this are in [`PRIVACY.md`](PRIVACY.md) and [`SECURITY.md`](../SECURITY.md). Clawback Hour is not a law firm or a bank. This is not legal advice.

## Goals

Each goal names the decision or ADR it comes from.

- The full message stays on the device, the helper works with weak or no network, and the cloud sees only masked text, after consent ([D124](DECISIONS.md) (a)).
- AI proposes, rules decide, the person approves. Every claim quotes the input or is dropped ([ADR 0004](adr/0004-ai-proposes-validators-decide.md)).
- AI is optional. When it fails, times out or is switched off, the person uses the manual form and the helpline stays in reach ([ADR 0003](adr/0003-ai-only-in-one-client-adapter.md)).
- All AI calls live in one adapter, `apps/web/src/ai/`, and no AI key sits on any server ([D100](DECISIONS.md) (a), (b), [ADR 0003](adr/0003-ai-only-in-one-client-adapter.md)).
- Every AI output shows a source badge with measured latency, and a consent screen shows the exact masked text before any cloud call ([D124](DECISIONS.md) (b)).
- The Firebase SDK and the AI code load lazily and never sit in the entry chunk ([D124](DECISIONS.md) (e)).

## Non-goals

- AI does not produce helpline numbers, links, amounts or dates. Those come from the country packs or from the person's input ([D100](DECISIONS.md) (l)). Dates, deadlines and amounts are computed by pure code in `packages/core` ([ADR 0004](adr/0004-ai-proposes-validators-decide.md)).
- AI does not do the masking. Masking is deterministic code that runs on the device before any cloud call ([D100](DECISIONS.md) (k)).
- AI does not run in `packages/core`, and no server function calls AI ([ADR 0003](adr/0003-ai-only-in-one-client-adapter.md)).
- There is no server-side spend cap, because no server calls AI. Limits come from Firebase quota settings and the Remote Config kill switch ([ADR 0003](adr/0003-ai-only-in-one-client-adapter.md)).
- The on-device model is not promised in every browser. A judge's browser may lack it, so the cloud path and the manual path must each work and have a test ([D100](DECISIONS.md) (d), [ADR 0003](adr/0003-ai-only-in-one-client-adapter.md)).
- The helper does not decide anything about the case. Where the AI is unsure or a check fails, a fixed template or the manual form is shown ([ADR 0004](adr/0004-ai-proposes-validators-decide.md)).

## Alternatives considered

Only what [`DECISIONS.md`](DECISIONS.md) and the [ADRs](adr/) record is used here.

| Alternative | What the records say | Why it was not chosen |
| --- | --- | --- |
| Cloud only | D124 (a) gives the reason for hybrid: the full message stays on the device, the app works with weak or no network, the cloud sees only masked text after consent. D100 (d) keeps the cloud as the fallback and requires a test for it | A cloud-only helper would send every paste off the device and would do nothing offline. The cloud stays as the fallback only |
| On-device only | ADR 0003: judges' browsers may lack the on-device model, so the cloud path must always work. On-device answers were measured at several seconds on the owner's machine. D100 (d): no Nano means cloud | Many browsers have no model, so on-device only would leave them with the manual form. The device is tried first, and the cloud is used after the person's tap |
| Own server proxy | D100 (a) and (b): no other provider and no AI key on any server. ADR 0003: an AI key on a server is a secret to protect and a bill to cap. tech.md: no backend in this build | A proxy would need a secret and a spend cap. The cost accepted instead: no server-side spend cap, with limits from Firebase quota and a kill switch |
| Regex only | D100 (k): masking is deterministic code and stays so. ADR 0003 context: the app needs help with messy pasted text. No decision text records a regex-only field extractor as a measured option | Regex is used where it must be exact (masking, validators). It is not used to read free-form messages. The manual path is the fallback when the AI is not available. No accuracy comparison between regex and AI is recorded, so none is claimed |

## The math, from the code

Three rules hold the design together. Each is written once as a formula, then linked to the code and the test that checks it. A test passing means the rule holds on the cases the test generates. It is not a proof.

### 1. Case Seal: any edit to the log is detected

Let an event be $e_i = (v, i, \mathit{id}_i, \mathit{at}_i, \mathit{type}_i, \mathit{payload}_i, p_i)$, where $p_i$ is the stored `prevHash`. Let $G$ be the genesis hash (64 zeros), and let $\mathrm{canon}$ be the canonical JSON of the event without its hash. The event hash is

$$h_i = \mathrm{SHA256}\big(\texttt{clawback-hour/event/v1} \,\Vert\, \texttt{LF} \,\Vert\, \mathrm{canon}(e_i)\big), \qquad h_{-1} = G .$$

`verifyChain` accepts a log $L = (e_0, \dots, e_{n-1})$ exactly when, for every $i$ with $0 \le i < n$,

$$\mathrm{seq}_i = i \;\wedge\; p_i = h_{i-1} \;\wedge\; \mathrm{hash}_i = h_i \;\wedge\; \mathrm{id}_i \notin \{\mathrm{id}_0, \dots, \mathrm{id}_{i-1}\} .$$

The first three terms give E-CHAIN-BROKEN at the first bad index. A repeated id gives E-EVENT-INVALID at its second occurrence. Changing any field of event $j$ changes $h_j$, so the check fails at $j$ or earlier, unless a SHA-256 collision is found. The empty log is valid, and its head is $G$.

Here `LF` is the line feed after the version prefix. Limit: a log cut at the tail is still a valid chain. The head hash (which is $G$ for the empty log and the last event hash otherwise) changes when the tail is cut or grown, so something that stores the head can tell.

- Code: [`packages/core/src/event-hash.ts`](../packages/core/src/event-hash.ts), [`packages/core/src/verify-chain.ts`](../packages/core/src/verify-chain.ts)
- Property test: [`packages/core/src/verify-chain.prop.test.ts`](../packages/core/src/verify-chain.prop.test.ts) (R11.3: any field change, reorder, delete or insert is detected; R8.9: the head hash changes when the tail is cut or grown)

### 2. Cite or drop: a value survives only if it quotes the paste

Let $p$ be the masked paste, $V$ the values the model proposes, and $N$ the normal form: Unicode NFKC, every decimal digit mapped to its ASCII value, white space, zero-width marks and commas removed, lower case. The kept set is

$$K = \{\, v \in V \;:\; N(v) \neq \varepsilon \;\wedge\; N(v) \sqsubseteq N(p) \,\},$$

where $\sqsubseteq$ means "is a substring of". A value that normalises to nothing is never kept. Every value in $V \setminus K$ is dropped. A kept value is still only proposed until the person confirms it.

- Code: [`apps/web/src/ai/cite.ts`](../apps/web/src/ai/cite.ts), [`apps/web/src/ai/normalise.ts`](../apps/web/src/ai/normalise.ts)
- Property test: [`apps/web/src/ai/cite.prop.test.ts`](../apps/web/src/ai/cite.prop.test.ts) (evidence-extractor R7.1: for any value and paste, `isCited` equals an independent reference; a value from a disjoint alphabet is never cited; the script of the digits does not matter)

### 3. Routing: the cloud is reachable only after the person's tap

Let $c \in \{0, 1\}$ be cloud consent and $k \in \{0, 1\}$ the Remote Config kill switch. Consent starts at $0$, is set to $1$ only by the person's tap on "Use cloud help for this message", lives in page memory and is never stored or sent. The inference mode is

$$\mathrm{mode}(c) = \begin{cases} \texttt{only\_on\_device} & c = 0 \\ \texttt{prefer\_on\_device} & c = 1 \end{cases}$$

and a request may reach the cloud only when

$$\mathrm{cloud\_call} \;\Rightarrow\; c = 1 \;\wedge\; k = 0 .$$

With $c = 0$ and no ready device model, the request ends with E-AI-NO-DEVICE before any model call. With $k = 1$ it ends with E-KILL-SWITCH, even when the device is offline.

- Code: [`apps/web/src/ai/consent.ts`](../apps/web/src/ai/consent.ts) (`inferenceModeFor`, `recordCloudConsent`), [`apps/web/src/ai/firebase-port.ts`](../apps/web/src/ai/firebase-port.ts) (kill switch checked first, then the consent gate)
- Tests: [`apps/web/src/ai/firebase-port.test.ts`](../apps/web/src/ai/firebase-port.test.ts) (evidence-extractor R9.1 and R9.2). These are example tests, not a property test: they fix the two mode strings, the consent toggle, "before consent generate runs on-device only", and "the kill switch wins even when the device is offline". There is no generated-input property test for this rule yet.

## The SDK boundary

- [`apps/web/src/ai/firebase-runtime.ts`](../apps/web/src/ai/firebase-runtime.ts) is the only non-test file that imports `firebase/ai`. A search of `apps`, `packages`, `scripts`, `netlify` and `mcp` on 28 Nov 2026 found that import there and in test files only. The mentions in `consent.ts` and `firebase-errors.ts` are comments. `consent.ts` holds the two mode strings as plain constants so it stays out of the SDK chunk.
- [`apps/web/src/ritual/ai-ports.ts`](../apps/web/src/ritual/ai-ports.ts) loads the runtime with `import()` on the first AI request, so the SDK is not in the first load.
- [`apps/web/src/ai/entry-graph.test.ts`](../apps/web/src/ai/entry-graph.test.ts) (evidence-extractor R9.5) walks the static imports from `main.tsx` and fails if any `firebase` package or `firebase-runtime.ts` is reachable. It also fails if `recaptcha-trusted-types.ts` is reachable, and it checks that `firebase-runtime.ts` is the only file that imports that policy. The CI run of 28 Nov 2026 measured the entry JavaScript at 80.40 kB gzip against the 200 KB budget (owner report).

## Built during #BuildHybridAI (11 to 30 Nov 2026)

This project was built in the submission period. One commit came before 11 Nov: the scope-lock kit, dated 7 Nov 2026, was drafted outside Kiro. The app code, the Firebase AI Logic hybrid layer, App Check, Remote Config, the tests and the CI were built after 11 Nov 2026.
