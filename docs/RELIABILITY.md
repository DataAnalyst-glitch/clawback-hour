# Reliability: failure modes and how they are handled

Each row: what fails, what the user sees, what the system does, and the test that proves it. Status is **Planned** until the test exists and passes.

| Failure | User sees | System does | Covering test | Status |
| --- | --- | --- | --- | --- |
| No network during triage | Cached steps + 1930 button | Serves offline cache; queues sync | e2e: failure-drill offline | Planned |
| AI timeout | Manual fields with a calm note | Falls back; no retry storm | e2e: failure-drill ai-down | Planned |
| AI returns invalid JSON | Same as timeout | Discards output; logs code only | unit: ai-contract schema | Planned |
| Prompt injection in pasted SMS | Normal extraction, no instructions obeyed | Text treated as data; schema-only output | eval suite: injection fixtures | Planned |
| Slow 3G, weak phone | Hero flow still completes | Lightweight shell; deferred assets | e2e: hero under throttling | Planned |
| Page refresh / back button | Same step, data intact | Autosave + restore | e2e: refresh-offline-back | Planned |
| Storage full / private mode | Export case card prompt | Keeps case in memory | unit: storage adapter | Planned |
| Wrong device clock | Correct deadlines | Core receives `now`; dates from user input | property: deadline order | Planned |
| Edited sealed case | "Not genuine" on verify | Hash mismatch | property: seal tamper | Planned |
| Identifier in share text | Redacted preview | redactForShare | property: redaction | Planned |
| Spend cap hit / AI key fails | Demo/manual mode banner | Kill switch flips adapters | integration: kill-switch | Planned |
| Site down during judging | Uptime alert to owner | Rollback per `RUNBOOK.md` | manual drill | Planned |
| Script tags or fake links in a paste | Plain text, links inert | Escape and sanitise; never render pasted HTML | e2e: hostile-input | Planned |
| Canary account number in demo data | Never shown in outputs | Redaction on every share path and log | property: canary never leaks | Planned |
| Trusted Types policy setup fails (E-TRUSTED-TYPES) | App and 1930 helpline still render | `safeInstall` catches, logs the code only, continues without a policy | unit: apps/web/src/main.test.ts | Planned |
| Service worker registration fails (E-SW-REGISTER) | App works online; offline cache may be missing | Registration result is reported as a code; app keeps running | unit: register-worker (test not written yet, see T-070) | Planned |
