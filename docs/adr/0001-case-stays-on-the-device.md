# ADR 0001: The case stays on the device

Status: accepted. Source: D3, D81(c), D82 in [DECISIONS.md](../DECISIONS.md).

## Context

The person using Clawback Hour may have just lost money and may be in distress. A case holds reference numbers, dates and step states. A server copy of that data would be a target for theft, and it would be one more thing the person has to trust. An account or login would add a step at the worst moment.

## Decision

- Start with no login and no account.
- Keep no database and no server-side case storage. The case lives on the device.
- Offer "Delete my case", which wipes the case, its seal and cached data from the device.
- Offer a sealed export file, so a person can move the case to another device. The seal is checked again on import, and a tampered file is rejected.
- Family mode (not built) would carry only a redacted, encrypted snapshot in the URL fragment, which never reaches a server.

## Consequences

- There is no victim data on any server to leak. Nothing about a case can be handed over, because we do not hold it.
- Losing the device storage loses the case. The app asks the browser for persistent storage and nudges the person to save a backup file after key steps.
- The recovery point is the last completed step (autosave). The recovery time is one import.
- There are no server rate limits for case data, because there is no server path for it.
- Features that need a shared server view, such as a live guardian dashboard, are out of scope in this build.

Evidence: [PRIVACY.md](../PRIVACY.md), [RUNBOOK.md](../RUNBOOK.md), [SECURITY.md](../SECURITY.md).
