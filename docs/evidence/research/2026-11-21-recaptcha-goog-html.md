# Research: the 'goog#html' policy and reCAPTCHA Enterprise (task 5.2, step 1, reopened)

Date read: 2026-11-21. Researcher: crystal-ball. Research only. No code, test, pack or other file was changed.
This file adds to `2026-11-19-recaptcha-trusted-types.md`. That file was read and not edited.

Labels: "from source" is what a page or file says. "inference" is my reading of what follows. "not found" means the
sources read do not say.

## Live evidence (owner, dev deploy, 21 Nov 2026, Chrome Incognito)

1. Console: creating a Trusted Types policy named `goog#html` violates the CSP directive
   `trusted-types clawback firebase-js-sdk-policy default`.
2. Console, after that: "default policy: HTML from strings is not allowed", from `recaptcha__en.js`.
3. Network: no App Check token exchange request. `appCheckReady()` times out and the cloud call never starts.
4. Remote Config has no `ai_kill_switch`.

## Sources read (all official, date read 2026-11-21)

| # | Source | URL | Owner |
| --- | --- | --- | --- |
| S1 | Closure Library `base.js` (function `goog.createTrustedTypesPolicy`) | https://raw.githubusercontent.com/google/closure-library/master/closure/goog/base.js | Google, open source |
| S2 | Closure Library `html/trustedtypes.js` (policy name define) | https://raw.githubusercontent.com/google/closure-library/master/closure/goog/html/trustedtypes.js | Google, open source |
| S3 | Closure Library `html/safehtml.js` (how the policy is used) | https://raw.githubusercontent.com/google/closure-library/master/closure/goog/html/safehtml.js | Google, open source |
| S4 | W3C Trusted Types draft | https://w3c.github.io/trusted-types/dist/spec/ | W3C |
| S5 | W3C Trusted Types wiki FAQ | https://github.com/w3c/trusted-types/wiki/FAQ | W3C |
| S6 | MDN `TrustedTypePolicyFactory.defaultPolicy` | https://developer.mozilla.org/en-US/docs/Web/API/TrustedTypePolicyFactory/defaultPolicy | MDN |
| S7 | reCAPTCHA FAQ (searched for "Trusted Types": no match) | https://docs.cloud.google.com/recaptcha/docs/faq | Google Cloud |
| S8 | Firebase App Check, "custom resource" page (how `getToken` reports failure) | https://firebase.google.com/docs/app-check/web/custom-resource | Firebase |
| S9 | Pages read on 2026-11-19 (reCAPTCHA FAQ, website integration, troubleshooting; App Check reCAPTCHA Enterprise provider) | see the 19 Nov file | Google Cloud, Firebase |

Not read: the web.dev Trusted Types article (a search for `goog#html` there found nothing). The Firebase JS SDK
source for the App Check provider was not read. The minified `recaptcha__en.js` was not read. A Stack Overflow
thread about `goog#html` appeared in search. It is not an official source, so I did not open it and nothing below
depends on it.

## Q1. Does reCAPTCHA Enterprise or Closure create 'goog#html'? What for? What if CSP blocks it?

- From source (S2): the Closure Library has a setting for the Trusted Types policy name used by its Safe HTML
  types. Its default is the global policy name plus the suffix `#html`. If the global name is empty, Closure does
  not use Trusted Types at all.
- From source (S1): `goog.createTrustedTypesPolicy(name)` calls `trustedTypes.createPolicy` with `createHTML`,
  `createScript` and `createScriptURL` set to a function that returns its input. The code comment says the policy
  "just blesses any string" as a Trusted Type, and that the allowed names should be restricted by an HTTP header.
- From source (S1): the call sits in a try/catch. On failure the error message is written to the console and the
  function returns `null`. The comment says the code then falls back to regular Safe Types.
- From source (S3): `createSafeHtmlSecurityPrivateDoNotAccessOrElse` uses the policy when it exists
  (`policy.createHTML(html)`), and otherwise keeps the plain string.
- From source (S4): `createPolicy` fails with a `TypeError` when the name is not in the `trusted-types` list. This
  is the error Closure catches.
- Inference: `goog#html` is the Closure default (`goog` + `#html`). So the name in the console matches Closure
  Safe HTML code inside Google's script. The sources do not state that `recaptcha__en.js` bundles that code. The
  match of name and behaviour is strong, but it is an inference. The Closure policy is created by Google code, not by
  our code.
- Answer: when CSP blocks the policy, creation is not silent. It logs a message (the first console line), then
  continues without a policy. Closure keeps working with plain strings. It does not fail at that point.
- Inference (chain): with no `goog#html` policy, Closure hands plain strings to DOM sinks. The browser sends each
  plain string to our `default` policy (S4, section 2.3.5). Our `createHTML` throws, and S4 says errors thrown in a
  policy go back to the calling code. This matches the second console line.
  So the two console lines may be one cause: `goog#html` is not allowed, so the HTML reaches `default` as a string.
  The sources do not prove this. The sink and the input are not shown (see Q2).

## Q2. What input does reCAPTCHA send to createHTML?

**not found.** No official page read states the string, or the sink (for example `innerHTML`). The Closure code
(S1 to S3) shows how Closure builds HTML in general, not what reCAPTCHA builds.

- From source (S4): the default policy is called with the string, the Trusted Type name and the sink name. A
  temporary logging default policy would show the sink and the string, but that would be a code change and is
  not part of this step. The owner can also read the CSP violation report, which holds the sink and the first 40
  characters of the sample (S4 section 4.2.4, from the 19 Nov file).

## Q3. Does Google document a trusted-types value that reCAPTCHA Enterprise or App Check needs?

**not found.** The reCAPTCHA FAQ has no "Trusted Types" match (S7). The pages read on 19 Nov (S9) have no
Trusted Types text either. None of them names `goog#html`, `allow-duplicates` or any other value.

- From source (S1): the only Google statement about the Closure name is the code comment, which says allowed names
  should be restricted by an HTTP header.
- From source (S4): `allow-duplicates` is only needed when the same name is created more than once. Closure keeps
  a cached policy (S2) and catches duplicate errors (S1), so nothing read suggests `allow-duplicates` is needed.
  This is inference, not a Google statement.

## Q4. If createHTML throws, does the token flow fail or continue? Is the missing token exchange from this error?

- From source (S4): an error thrown inside a policy function is passed to the code that wrote to the sink.
- From source (S8): `getToken` rejects when no token could be obtained, and the caller must handle the error.
  This shows how failure is reported. It says nothing about Trusted Types.
- **Not found:** no official page says whether reCAPTCHA Enterprise continues after a failed HTML write.
- Evidence (owner's test): the `createHTML` throw happened, and no token exchange request appeared.
- Inference: an uncaught throw inside the reCAPTCHA script, before it sends its request, would explain a missing
  request. It is a plausible cause, but the sources do not show which line threw or what code ran afterwards.
- Other causes are not excluded by anything read: the reCAPTCHA key and domain setup, the App Check provider
  setup, a blocked `connect-src`, or a script-load failure. This step did not test them.
- A test that would separate the causes (not run, not a recommendation): allow the policy in a build the owner
  controls and check whether a token request appears. Option E below is the narrowest way to do that.

## Q5. Options, with trade-offs

Option D (pass the string through) is not allowed (R20.1) and is not listed.
R20 is in `.kiro/specs/evidence-extractor/requirements.md`, requirement 20, items 1 to 7.

| R20 option | What it would be here | Evidence for it | Risk and cost |
| --- | --- | --- | --- |
| **A. Keep throwing** | No change. `default` refuses all HTML. | Matches S4 advice for strict default policies. Matches R20.6 when nothing narrower is supported. | Q4 inference says App Check may keep failing. The app uses the manual path and `E-KILL-SWITCH`. The cloud path stays unproven. |
| **B. Constant empty string, exact input only** | `createHTML` returns `''` only when the input (and sink) equal what reCAPTCHA sends, and throws otherwise. | Q2 is "not found", so there is nothing to match. | Unsupported today. It needs the exact input from the owner's browser first. A vendor change can break it. |
| **C. Constant empty string, any input** | `createHTML` returns `''` for every string. | None in the sources. S4 warns against lax default policies. | Hides every other library's HTML fault. Cannot be tested for what reCAPTCHA needs. Weaker than B. |
| **E1. Add the vendor name `goog#html` to the CSP list** (the default policy keeps throwing) | The Closure policy can be created. Closure then sends Trusted HTML objects to the sinks, so strings no longer reach `default` (Q1 chain, inference). | The name is shown in the owner's console. S1 and S2 show the policy is created by Google's code with a pass-through rule. | Changes R16.1 and test P18, needs the owner's written yes (R20.4, security steering). The rule is Google's, not ours, and S1 says it "blesses any string". It is a policy we cannot review. It is not "owned by us" as the R20 table describes E. It would pass Google-built HTML into the page, which is the risk R20.1 tries to avoid for our own policy. It does not need `allow-duplicates` (Q3, inference). |
| **E2. Add a new name owned by us** | A policy named by us. | None. No source says reCAPTCHA calls a name we choose. Only `default` is called implicitly (S4). | Would not help: reCAPTCHA creates `goog#html` by itself and does not use our names. |

Notes:
- E1 combined with A keeps R20.1 to R20.3 true for our own `default` policy. The combined risk sits in the CSP list.
- A fully safe path with a working token is not shown by any official source. Google has not documented Trusted
  Types support for reCAPTCHA Enterprise (Q3).
- Whatever is chosen, R20.7 still holds: the owner's browser check in a build with no debug token must show a token
  issued and no Trusted Types error. Nothing in this file proves that.

## What the owner could supply (data, not a decision)

- The sink and first 40 characters of the violation sample, from the browser console or a CSP report. That would
  decide if option B can match anything (Q2).
- A check whether a token request appears after the CSP change in a build the owner controls (Q4).
- Optionally a question to Firebase or Google Cloud support: does reCAPTCHA Enterprise support a strict
  `trusted-types` list, and with which names (Q3).

## Request to the owner

Pick one of A, B, C or E (E1 or E2). The sources support A (no change) and, as the only option that addresses
the logged `goog#html` violation, E1. B needs more data. C and E2 have no support. I have not decided for you.

Content was rephrased for compliance with licensing restrictions.
