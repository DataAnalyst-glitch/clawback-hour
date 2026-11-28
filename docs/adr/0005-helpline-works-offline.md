# ADR 0005: The helpline and first steps work with no network

Status: accepted. Source: D68, D69, D79 in [DECISIONS.md](../DECISIONS.md).

## Context

The first hour after a scam is when acting helps most. The person may be on a weak connection, or the helper may be down. A failure must never stop them from reaching the official helpline.

## Decision

- The 1930 call button and the first golden-hour steps render from the offline cache. They need no network, no AI and no server.
- The app is an installable PWA with a service worker. It shows an update prompt and never reloads silently.
- The case is saved to the device after every step and restored on reload.
- Every failure maps to an error code and a calm message in English and Telugu that ends with something the person can do.
- Network calls use a timeout and at most two retries with backoff, then fall back.
- A Failure Drill switch (AI down, offline, slow network) lets a reviewer see each fallback. Each mode has an end-to-end test.

## Consequences

- Every new failure path needs a row in `docs/RELIABILITY.md` and a covering test.
- Offline support limits what the first screens may load, so the initial script budget is strict (under 200 KB gzipped).
- Offline answers show saved pack data. A pack can be out of date until the next visit, so each pack step carries an official source and an as-of date.
- The airplane-mode check on a real phone is an owner check and is not yet recorded as done.

Evidence: [RELIABILITY.md](../RELIABILITY.md), [RUNBOOK.md](../RUNBOOK.md), `e2e/`.
