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
- The server functions in `netlify/functions`.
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

## More detail

Our threat model is in [docs/SECURITY.md](docs/SECURITY.md).
