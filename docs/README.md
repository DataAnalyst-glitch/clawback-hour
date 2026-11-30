# Docs map

Where to find what. Start with the first row that matches your question. Clawback Hour is not a law firm or a bank. This is not legal advice.

## Start here

| If you want | Read |
| --- | --- |
| The pitch, the numbers and a 2-minute try-out | [`../README.md`](../README.md) |
| Judging criteria with an evidence link for each | [`../JUDGES.md`](../JUDGES.md) |
| How the hybrid AI works, its goals, alternatives and invariants | [`HYBRID_AI.md`](HYBRID_AI.md) |
| Made-up pastes, what to expect and the drill URLs | [`SAMPLE_DATA.md`](SAMPLE_DATA.md) |
| What changed in each release | [`../CHANGELOG.md`](../CHANGELOG.md) |

## How it is built

| Topic | Read |
| --- | --- |
| System context, containers and flows | [`ARCHITECTURE.md`](ARCHITECTURE.md) |
| Locked decisions (D1 to D148) | [`DECISIONS.md`](DECISIONS.md) |
| Short decision records | [`adr/`](adr/) |
| Official facts with sources and dates | [`facts.json`](facts.json) |
| Licence checks for bundled data | [`LICENCE_CHECKS.md`](LICENCE_CHECKS.md) |
| Ideas that are not built | [`ROADMAP.md`](ROADMAP.md) |

## How it behaves

| Topic | Read |
| --- | --- |
| Failure modes, error codes and test status | [`RELIABILITY.md`](RELIABILITY.md) |
| What data is kept and where | [`PRIVACY.md`](PRIVACY.md) |
| Accessibility statement and its limits | [`ACCESSIBILITY.md`](ACCESSIBILITY.md) |
| Threat model and how to report a problem | [`../SECURITY.md`](../SECURITY.md) and [`SECURITY.md`](SECURITY.md) |
| Deploy, rollback and kill switch steps | [`RUNBOOK.md`](RUNBOOK.md) |
| Incident write-ups | [`postmortems/`](postmortems/) |

## How Kiro was used

| Topic | Read |
| --- | --- |
| The judge-facing account, with evidence and status words | [`KIRO_USAGE.md`](KIRO_USAGE.md) |
| Daily journal, including files drafted outside Kiro | [`kiro-journal.md`](kiro-journal.md) |
| Friction we hit, with causes | [`FRICTION_LOG.md`](FRICTION_LOG.md) |
| Product feedback for Kiro | [`KIRO_FEEDBACK.md`](KIRO_FEEDBACK.md) |
| The Coven agent team | [`COVEN.md`](COVEN.md) |
| Review reports, research notes and run records | [`evidence/`](evidence/) |
| Brand assets | [`brand/`](brand/) |

## Screenshots

Ten frames from the demo video, in [`screenshots/`](screenshots/). The README shows 02, 03, 05 and 08. Frame content is described only where it was checked.

| File | What it is |
| --- | --- |
| [`01-problem-pib-number.jpg`](screenshots/01-problem-pib-number.jpg) | The problem, with the PIB number |
| [`02-on-device-ai-17s.jpg`](screenshots/02-on-device-ai-17s.jpg) | The badge "Filled by on-device AI in 17.1 s" |
| [`03-cite-and-confirm.jpg`](screenshots/03-cite-and-confirm.jpg) | AI values marked "Suggested. Please check it." with Confirm buttons |
| [`04-1930-call-script.jpg`](screenshots/04-1930-call-script.jpg) | The 1930 call script |
| [`05-one-tap-helpline.jpg`](screenshots/05-one-tap-helpline.jpg) | The Call 1930 and Report online bar beside the phone dialer and cybercrime.gov.in |
| [`06-after-the-first-hour.jpg`](screenshots/06-after-the-first-hour.jpg) | After the first hour |
| [`07-also-built-in.jpg`](screenshots/07-also-built-in.jpg) | Also built in |
| [`08-hybrid-ai-design.jpg`](screenshots/08-hybrid-ai-design.jpg) | Diagram: mask on the device, Gemini Nano on the device, the person taps to allow, the cloud model sees masked text |
| [`09-why-hybrid.jpg`](screenshots/09-why-hybrid.jpg) | Why hybrid |
| [`10-engineering-depth.jpg`](screenshots/10-engineering-depth.jpg) | Engineering depth |

## Reading the status words

- **Verified (CI)**: a test exists and a CI run covers it.
- **Owner report**: the owner saw it by hand, for example in Chrome. Kiro did not run or see it.
- **Pending** or **open**: not done yet. Open items on 30 Nov 2026: the final judge-demo run, the rollback drill, the health check and uptime alert, and a full screen-reader audit. The demo video is linked from the README.
