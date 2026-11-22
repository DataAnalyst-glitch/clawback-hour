# Research: reCAPTCHA Enterprise and Trusted Types (task 5.2, step 1)

Date read: 2026-11-19. Researcher: crystal-ball. Research only. No code, test or pack was changed.

Labels: "from source" means a statement the page makes. "inference" means my reading of what follows from it.

## Question

`apps/web/src/recaptcha-trusted-types.ts` installs a Trusted Types policy named `default`. Its `createHTML` and `createScript` always throw. Its `createScriptURL` accepts only URLs under `https://www.google.com/recaptcha/` and `https://www.gstatic.com/recaptcha/`. The CSP list is `trusted-types clawback firebase-js-sdk-policy default` with `require-trusted-types-for 'script'`. The owner's live test shows reCAPTCHA Enterprise calling `createHTML`, and the browser reports "HTML from strings is not allowed". What do official sources say we may safely do?

## Sources read (all official)

1. https://docs.cloud.google.com/recaptcha/docs/faq (read in full; the old cloud.google.com address redirects here)
2. https://docs.cloud.google.com/recaptcha/docs/instrument-web-pages (website integration, read in full)
3. https://docs.cloud.google.com/recaptcha/docs/troubleshoot-recaptcha-issues (read in full)
4. https://firebase.google.com/docs/app-check/web/recaptcha-enterprise-provider (read in full)
5. https://w3c.github.io/trusted-types/dist/spec/ (W3C Trusted Types draft; read the default policy, createPolicy, get-compliant-string, process-with-default-policy and `trusted-types` directive sections)

Not read: the developers.google.com/recaptcha pages (they cover the older reCAPTCHA; no Enterprise page was needed once the Cloud pages above were read). A web search for "Trusted Types" with reCAPTCHA returned one Stack Overflow thread. It is not an official source, so I did not open it and nothing below depends on it.

## Findings per source

### 1. reCAPTCHA FAQ (Cloud docs)
- From source: the page's CSP answer recommends a nonce-based CSP3 approach and says it also works with `strict-dynamic`. As an alternative it lists `script-src` `https://www.google.com/recaptcha/` and `https://www.gstatic.com/recaptcha/`, `frame-src` `https://www.google.com/recaptcha/` and `https://recaptcha.google.com/recaptcha/`, and `connect-src` `https://www.google.com/recaptcha/`.
- From source: `www.recaptcha.net` can replace `www.google.com` where Google is not reachable.
- From source: the page does not mention Trusted Types, `createHTML` or a policy name.
- Inference: the two script prefixes in our `createScriptURL` match this list. The FAQ gives no basis for allowing any HTML or script string.

### 2. Website integration page
- From source: the page loads `https://www.google.com/recaptcha/enterprise.js?render=KEY_ID` from a script tag and calls `grecaptcha.enterprise.execute()`.
- From source: it does not mention Trusted Types, a CSP, `createHTML` or a policy name.

### 3. Troubleshooting page
- From source: it lists key, migration, frame, localhost and `BROWSER_ERROR` problems. It does not mention Trusted Types or CSP.

### 4. Firebase App Check, reCAPTCHA Enterprise provider (web)
- From source: setup uses `initializeAppCheck` with `ReCaptchaEnterpriseProvider` and a score-based key. The page has no CSP or Trusted Types section.
- From source: it does not name any policy the SDK creates.
- Inference: App Check docs give no list of Trusted Types names to allow. The name `firebase-js-sdk-policy` in our CSP comes from the project's own notes, not from this page.

### 5. W3C Trusted Types specification
- From source: a policy named `default` is called by the browser when a plain string reaches an injection sink. It receives the string, the trusted type name and the sink name.
- From source: if the default policy is missing, or the matching `create*` function returns `null` or `undefined`, the result is a CSP violation. In enforcing mode an error is thrown.
- From source: errors thrown inside a policy are passed on to the calling code.
- From source: the default policy is meant for a transition period. The spec says it needs very strict rules, and that a lax no-op default policy removes the benefit of Trusted Types.
- From source: `createPolicy` fails with a `TypeError` if the name is not in the `trusted-types` list, or if the name is reused without `'allow-duplicates'`.
- From source: the `trusted-types` directive lists allowed policy names. The name `default` in that list refers to the default policy, and every string sent to a sink then goes through it. The `*` wildcard allows any unique name.
- From source: the factory has `emptyHTML` and `emptyScript` values, each holding an empty string.
- Inference: a `createHTML` that returns an empty string is not `null` or `undefined`, so by the spec's algorithm it would count as a valid result and the sink would receive an empty value.
- Inference: only the policy named `default` is called implicitly. A policy under another name is used only when code calls it directly. The spec text I read does not describe any other implicit call.

## Exact input reCAPTCHA sends to createHTML

**not found.** None of the five official pages states what string reCAPTCHA Enterprise passes to `createHTML`, or which sink receives it. The owner's live test shows the call happens, but the browser message does not give the input in these sources.

## Does reCAPTCHA Enterprise support Trusted Types?

**Not stated in the official pages read.** None of the three Cloud pages or the App Check page says that reCAPTCHA Enterprise supports or does not support Trusted Types. None gives a policy name or a CSP setup for it. The only CSP guidance (FAQ) concerns `script-src`, `frame-src` and `connect-src`.

- Inference: no supported Trusted Types setup is documented. Any rule we write for reCAPTCHA's `createHTML` call would rest on our own observation, not on Google's documentation.

## Options against the findings

| Option | What it does | Fit with the sources |
| --- | --- | --- |
| A. Keep throwing | `createHTML` and `createScript` stay refused. | Matches the spec advice for strict default policies (from source). Matches the documented reCAPTCHA CSP, which needs no HTML from strings (inference). Cost: reCAPTCHA's `createHTML` call fails, as seen in the live test, so App Check may not get a token (inference from the owner's test). |
| B. Return an empty string only for the exact input found, throw otherwise | Narrow allow rule. | **Unsupported.** The exact input is "not found". A rule needs a known input to match. Writing one from a guess would be a guess. |
| C. Return an empty string for any input | Every HTML string becomes empty. | Not supported by the sources. The spec warns against lax default policies (from source). An empty result is inert for HTML (inference), but it would silently swallow every other library's HTML and hide real faults, and it may not give reCAPTCHA what it expects (inference). |
| E. Add a new policy name to the CSP list (needs owner yes) | Allows another named policy. | Not supported as a fix. No official page names a policy that reCAPTCHA Enterprise creates or uses (from source: not found). Only `default` is called implicitly (inference), so a new name would not catch reCAPTCHA's string call unless reCAPTCHA calls that name itself, which no source says. |

Option D (pass the string through) was not considered, as instructed.

## Narrowest safe rule the sources support

**Option A stays.** No official source gives the exact `createHTML` input, so B has nothing to match. C and E are not supported by any source read. Per R20.6, with no narrow safe rule supported, `createHTML` and `createScript` keep throwing.

## What could change this

These are open items, not decisions:
- The owner's browser console may show the exact sink and the sample text of the violation (the `trusted-types-sink` report holds the first 40 characters, from source: spec section 4.2.4). If the owner records that text, a later research step can check whether B can match it exactly. This is a request for owner data, not a recommendation.
- The Firebase team or Google Cloud support could be asked whether reCAPTCHA Enterprise supports Trusted Types, and under which policy name.

## Request to the owner

Please pick one of A, B, C or E. The sources support only A. I have not decided for you.

---

Gate check
- Calendar day and master-plan step: 2026-11-19, "evidence-extractor spec and the AI adapter (T-073, T-074, T-076)" per the Locked calendar (read only through a text search of docs/TODO.md)
- T-IDs: T-074 (named in the source file's comment), T-073, T-076, T-240 (browser check pending)
- Decisions checked (latest D in docs/DECISIONS.md and scope lock D102): not fully checked. I did not open docs/DECISIONS.md D100 to D109 this session; I used the steering text only. Research adds no scope. Please confirm no conflict with D124 and D100b.
- Kiroween requirement and criterion helped: Technical execution (strict Trusted Types, no unsafe default policy); also Hybrid AI track support for the Firebase AI Logic adapter
- Hybrid AI track link: T-073, T-074
- Master cut order: ok (research only; Tier 1 AI adapter work, no lower-priority item started)
- Files touched: docs/evidence/research/2026-11-19-recaptcha-trusted-types.md
- Sources read this session: docs/TODO.md (text search only), apps/web/src/recaptcha-trusted-types.ts, and the five official web pages listed above

Model: Auto (underlying model not shown) (sub-agent crystal-ball)
