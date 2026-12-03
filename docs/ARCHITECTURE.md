# Architecture

Truth pass, 22 Nov 2026. Status words: **Built** means the named path exists in this repository. **Planned** means it does not exist. A diagram line that names a path is checked against the repository. CI was green on PR #62 (3125 unit tests, 161 e2e tests; owner report). Offline and install behaviour is tested in CI, and on 30 Nov 2026 the installed app opened in airplane mode, resumed the case and opened the dialer for Call 1930 (owner report, [record](evidence/2026-11-30-owner-checks.md)).

The Mermaid C4 syntax is experimental in Mermaid. The `hygiene` stage checks that the required diagram blocks exist, so look at the rendered page on GitHub once.

## Why no login and no database

The case lives on the device as an append-only log of events. Each event carries the SHA-256 of the one before it. No case data is stored on any server. Built: `packages/core/src/append-event.ts`, `apps/web/src/ritual/case-store.ts`.

## 1. System context (C4 level 1)

```mermaid
C4Context
  title Clawback Hour: system context
  Person(victim, "Person who was targeted", "Uses the app on a phone")
  System(app, "Clawback Hour", "Installable web app. The case stays on the device")
  System_Ext(helpline, "Official channels", "1930, cybercrime.gov.in, the bank's official number")
  System_Ext(ai, "Firebase AI Logic", "Optional cloud model, only after the person agrees. Masked text only")
  System_Ext(host, "Netlify", "Serves static files over HTTPS")
  Rel(victim, app, "Follows steps")
  Rel(victim, helpline, "Calls or reports; the person sends it, not the app")
  Rel(app, ai, "Masked text, after consent")
  Rel(host, app, "Delivers files")
```

## 2. Containers (C4 level 2)

```mermaid
C4Container
  title Clawback Hour: containers
  Person(victim, "Person who was targeted")
  System_Boundary(device, "Device") {
    Container(web, "Web app (apps/web)", "React, Vite, PWA", "Built: screens, service worker, install button")
    Container(core, "Core (packages/core)", "TypeScript, no I/O", "Built: event log, hash chain, reducer, state machine, masking")
    Container(packs, "Packs (packages/packs)", "JSON data", "Built: in.json, us.json, gb.json, a validator and a registry. Bundled with the app")
    ContainerDb(store, "Local case store", "Browser storage", "Built: apps/web/src/ritual/case-store.ts")
    Container(aiAdapter, "AI adapter (apps/web/src/ai)", "TypeScript", "Built: the only place AI is called")
  }
  System_Ext(ai, "Firebase AI Logic", "Optional cloud model with App Check and Remote Config")
  Rel(victim, web, "Uses")
  Rel(web, core, "Calls")
  Rel(web, packs, "Loads the pack for the chosen country")
  Rel(web, store, "Saves and restores the case")
  Rel(web, aiAdapter, "Masked text only")
  Rel(aiAdapter, ai, "Schema-checked calls over HTTPS, after consent")
```

## 3. Components of core (C4 level 3)

```mermaid
C4Component
  title Core (packages/core/src): components
  Container_Boundary(core, "@clawback/core") {
    Component(prim, "Primitives", "sha256-hex.ts, canonical-json.ts, result.ts, core-error.ts", "Hash, canonical JSON, Result, error codes")
    Component(log, "Event log", "case-event.ts, validate-draft.ts, append-event.ts, event-hash.ts, read-event.ts, verify-chain.ts, head-hash.ts, parse-log.ts", "Typed events chained by hash")
    Component(reducer, "Reducer", "reduce-case.ts, case-state.ts", "Folds a log into the case state")
    Component(machine, "State machine", "case-transitions.ts, decide.ts, machine-config.ts, select-helpline.ts, next-step.ts, is-bound.ts, ritual-progress.ts, ritual-timer.ts", "Phases, guards, helpline, progress, timer")
    Component(action, "Action entry point", "apply-action.ts", "Validate, check duplicate id, decide, append")
    Component(rules, "Dates and masking", "civil-date.ts, deadline-rule.ts, compute-deadline.ts, validate-ref.ts, mask-sensitive.ts", "Deadlines from the pack, reference checks, masking of secrets")
  }
  Rel(log, prim, "Uses")
  Rel(reducer, log, "Verifies the chain with")
  Rel(reducer, machine, "Replays through")
  Rel(action, reducer, "Reduces with")
  Rel(action, machine, "Asks decide")
  Rel(action, log, "Appends with")
```

## 4. Data flows

Flow A: the case on the device. Built: `packages/core/src/apply-action.ts`, `packages/core/src/reduce-case.ts`, `apps/web/src/ritual/case-store.ts`. Exporting a sealed copy to another phone is Planned.

```mermaid
flowchart LR
  subgraph Device["Device (trust boundary)"]
    UI["Web app (apps/web)"] --> Act["applyAction (packages/core)"]
    Act --> Log[("Event log with hash chain")]
    Log --> Red["reduceCase (packages/core)"]
    Red --> UI
    Log --> Store[("Local case store (case-store.ts)")]
    Log -.-> Exp["Export file (planned)"]
  end
  Server["No case data is stored on any server"]
  Device -.- Server
```

Flow B: the hybrid AI path. Built: `apps/web/src/ai/`. Pasted text is masked on the device before it is cut or sent. The on-device model (Gemini Nano in Chrome) is tried first. The cloud model is used only after the person taps "Use cloud help for this message". The cloud call goes through Firebase AI Logic with App Check, and Remote Config holds the kill switch and the model name. If AI is off, slow or invalid, the person fills the fields by hand: plain steps. Every answer is shown as Proposed until the person confirms it. A real-browser check of this path is pending.

```mermaid
flowchart TD
  subgraph Device["Device (trust boundary)"]
    Paste["Pasted text"] --> Mask["maskSensitive, then cut (packages/core)"]
    Mask --> Gate{"AI on and not killed?"}
    Gate -- "No, or error, or over 8 s" --> Manual["Plain steps: person fills the fields"]
    Gate -- "Yes" --> Local["On-device Gemini Nano (Chrome Prompt API)"]
    Local -- "Ready" --> Check["Schema check and cite-or-drop"]
    Local -- "Not ready" --> Consent{"Person taps Use cloud help?"}
    Consent -- "No" --> Manual
    Consent -- "Yes" --> Adapter["AI adapter (apps/web/src/ai)"]
    Check --> Proposed["Shown as Proposed"]
    Proposed --> Confirm["Person confirms"]
    Confirm --> Event["New event in the log"]
  end
  subgraph Firebase["Firebase (external)"]
    AC["App Check"] --> Cloud["Cloud model via Firebase AI Logic"]
    RC["Remote Config: kill switch, model name"]
  end
  Adapter -- "one App Check token before any cloud call" --> AC
  Adapter -- "kill switch and model name read at start" --> RC
  Cloud --> Check
```

Flow C: the app shell. Built: `apps/web/security-headers.mjs`, `apps/web/src/register-worker.ts`, `apps/web/src/trusted-types.ts`. The host sends a strict Content-Security-Policy with no inline scripts, `require-trusted-types-for 'script'` and a short list of named Trusted Types policies, and a Permissions-Policy that turns off camera, microphone and location. The service worker caches the shell, the bundled packs and the first steps, so the 1930 call button and the first steps load with no network. The offline tests pass in CI; a real-browser check is pending.

```mermaid
flowchart LR
  Host["Netlify: static files and headers (CSP, Trusted Types, Permissions-Policy)"] --> Browser
  subgraph Device["Device (trust boundary)"]
    Browser["PWA shell"] --> SW["Service worker cache: shell, packs, first steps"]
    SW --> Offline["Offline: 1930 button and first steps render"]
  end
```

Flow D: the Family-mode link is Planned and not built. No path for it exists in this repository.
