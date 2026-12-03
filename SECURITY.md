# Security policy

Thank you for helping keep Clawback Hour safe. People use it on a bad day, so we take reports seriously.

## How to report

Please report privately. Do not open a public issue.

1. Open the **Security** tab of this repository on GitHub.
2. Choose **Report a vulnerability**.
3. Describe what you found and how to reproduce it.

We read every report. We cannot promise a response time or an outcome.

## What is in scope

- The web app in `apps/web`.
- The country packs in `packages/packs`.
- The core logic in `packages/core`.

## What is not in scope

- Third-party sites, services and apps, including government, police and bank portals.
- Social engineering of maintainers or users.
- Findings that need a rooted or already-compromised device.

## Please do not include

- Real victim data of any kind.
- Real phone numbers, account numbers, UPI IDs or names.
- Passwords, keys, tokens or the contents of any `.env` file.

Use clearly fake data in your examples. If you found a secret by accident, tell us where it is, not what it is.

## About this project

Clawback Hour is a prototype. It accepts no real victim data.
It is independent: it is not affiliated with any government, bank or police body.

## Threat model and controls

The technical controls (secrets handling, the AI boundary, Content-Security-Policy and Trusted Types, rate limits,
redaction on the device, read-only guardian links) are written in
[.kiro/steering/security.md](.kiro/steering/security.md).
Victim-facing safety rules are in [.kiro/steering/safety.md](.kiro/steering/safety.md).
Legal limits are in [.kiro/steering/legal-safety.md](.kiro/steering/legal-safety.md).

### STRIDE summary (D82d)

Each row names one threat, one control, where to read it in this repository, and one limit we know about.
This is a summary and does not promise protection. A test file that exists has not been run by the writer of this page; the Owner's
Check run is the proof.

| Letter                 | Threat (plain words)                                      | Control                                                                                                | Evidence path                                                                          | Known limit                                                                  |
| ---------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Spoofing               | Someone else's app calls the AI helper as if it were us.  | The cloud helper waits for an App Check token before it answers.                                       | `apps/web/src/ai/firebase-port.ts`                                                     | App Check lowers abuse. It does not stop every automated caller.             |
| Tampering              | A saved case is edited after the fact.                    | Each event holds the SHA-256 of the one before it. A check finds any break in the chain.               | `packages/core/src/verify-chain.ts`, `packages/core/src/verify-chain.prop.test.ts`     | The chain shows a change. It does not stop someone with the device editing.  |
| Repudiation            | A step is later said not to have happened.                | The case is an append-only log. New events are added at the end only.                                  | `packages/core/src/append-event.ts`, `packages/core/src/append-event.prop.test.ts`     | The log lives on the device. No server keeps a second copy.                  |
| Information disclosure | A pasted OTP, PIN or card number reaches the AI or a log. | Sensitive values are masked on the device before anything else sees the text.                          | `packages/core/src/mask-sensitive.ts`, `packages/core/src/mask-sensitive.prop.test.ts` | Masking follows known patterns. An unusual format may slip through.          |
| Denial of service      | The AI helper is slow, refused or over its quota.         | Slow, refused and over-quota replies map to calm error codes. The person continues on the manual path. | `apps/web/src/ai/firebase-errors.ts`, `apps/web/src/ai/firebase-errors.test.ts`        | No server-side rate limit exists (see the note below).                       |
| Elevation of privilege | Injected script runs with the page's power.               | The Content-Security-Policy requires Trusted Types and allows no inline scripts.                       | `apps/web/trusted-types-csp.test.ts`, `apps/web/security-headers.mjs`                  | In real Chrome the Trusted Types CSP blocked an injected Netlify script (28 Nov 2026, owner report). |

Also in place: the AI answer must match a fixed JSON schema or it is dropped
(`apps/web/src/ai/validate-answer.ts`, `apps/web/src/ai/validate-answer.test.ts`).

Not verified: server-side rate limits per IP and per case. There are no server functions in this build (no
`netlify/functions` folder exists in this repository), so no server rate limits exist yet and none is claimed here. The
read-only guardian link is Tier 1.5 and not built (D115), so it is not claimed here either.
