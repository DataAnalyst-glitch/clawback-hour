# Architecture

Foundation spec task 9.1 (foundation R16.1 to R16.7). Written 14 Nov 2026.
Status words: **built** means a file exists in this repository. **planned** means it does not exist yet.
Nothing here claims a CI run or a screenshot. The Mermaid C4 syntax is experimental in Mermaid, and no tool in
this repository parses it. The `hygiene` stage only checks that the required blocks exist, so look at the
rendered page on GitHub once.

## Why no login and no database

The case lives on the device as an append-only log of events. Each event carries the SHA-256 of the one before
it. No case data is stored on any server. See `docs/DECISIONS.md` (D81c, D82b).

## 1. System context (C4 level 1)

```mermaid
C4Context
  title Clawback Hour: system context
  Person(victim, "Person who was targeted", "Uses the app on a phone")
  Person(guardian, "Family guardian", "Read-only link (planned)")
  System(app, "Clawback Hour", "Installable web app. The case stays on the device")
  System_Ext(helpline, "Official channels", "1930, cybercrime.gov.in, the bank's official number")
  System_Ext(ai, "AI provider (Firebase AI Logic)", "Optional, called from the device (planned, D100b)")
  System_Ext(host, "Netlify", "Serves static files over HTTPS")
  Rel(victim, app, "Follows steps")
  Rel(guardian, app, "Reads a shared snapshot (planned)")
  Rel(victim, helpline, "Calls or reports; the person sends it, not the app")
  Rel(app, ai, "Masked text only (planned)")
  Rel(host, app, "Delivers files")
```

## 2. Containers (C4 level 2)

```mermaid
C4Container
  title Clawback Hour: containers
  Person(victim, "Person who was targeted")
  System_Boundary(device, "Device") {
    Container(web, "Web shell (apps/web)", "React, Vite, PWA", "Built: empty installable shell")
    Container(core, "Core (packages/core)", "TypeScript, no I/O", "Built: event log, hash chain, reducer, state machine")
    ContainerDb(store, "Device storage", "Browser storage", "Planned: the case log")
    Container(aiAdapter, "AI adapter (apps/web/src/ai)", "TypeScript", "Planned: the only place AI is called")
  }
  Container(packs, "Packs (packages/packs)", "JSON data", "Written, not yet run: schema-v1 data files, a validator, a mapper to the core machine config, and a registry (spec country-packs). Imports @clawback/core. Many sources are still needs-official-url markers")
  System_Ext(ai, "AI provider (Firebase AI Logic)", "Optional, called from the device")
  Rel(victim, web, "Uses")
  Rel(web, core, "Will call (planned: the shell does not import core yet)")
  Rel(web, store, "Saves and restores (planned)")
  Rel(web, packs, "Will load a machine config and pass it to core (planned)")
  Rel(packs, core, "Imports types, dates and Result from (written, not yet run; spec country-packs)")
  Rel(web, aiAdapter, "Masked text only (planned)")
  Rel(aiAdapter, ai, "Schema-checked calls over HTTPS (planned)")
```

## 3. Components of core (C4 level 3)

```mermaid
C4Component
  title Core (packages/core/src): components
  Container_Boundary(core, "@clawback/core") {
    Component(prim, "Primitives", "sha256-hex.ts, canonical-json.ts, result.ts, core-error.ts", "Hash, canonical JSON, Result, error codes")
    Component(log, "Event log", "case-event.ts, validate-draft.ts, append-event.ts, event-hash.ts, read-event.ts, verify-chain.ts, head-hash.ts, parse-log.ts", "Typed events chained by hash")
    Component(reducer, "Reducer", "reduce-case.ts, case-state.ts", "Folds a log into the case state")
    Component(machine, "State machine", "case-transitions.ts, decide.ts, machine-config.ts, select-helpline.ts", "Phases, guards, helpline")
    Component(action, "Action entry point", "apply-action.ts", "Validate, check duplicate id, decide, append")
  }
  Rel(log, prim, "Uses")
  Rel(reducer, log, "Verifies the chain with")
  Rel(reducer, machine, "Replays through")
  Rel(action, reducer, "Reduces with")
  Rel(action, machine, "Asks decide")
  Rel(action, log, "Appends with")
```

## 4. Data flows

Flow A: the case on the device (built in core; storage, export and import screens are planned).

```mermaid
flowchart LR
  subgraph Device["Device (trust boundary)"]
    UI["Web shell (apps/web), not wired to core yet (planned)"] -.-> Act["applyAction (packages/core)"]
    Act --> Log[("Event log with hash chain")]
    Log --> Red["reduceCase (packages/core)"]
    Red -.-> UI
    Log --> Store[("Device storage (planned)")]
    Log --> Exp["Export file (planned)"]
    Exp --> Imp["parseLog on import (packages/core)"]
    Imp --> Log
  end
  Server["No case data is stored on any server"]
  Device -.- Server
```

Flow B: the AI path (planned). Pasted text is masked on the device first. The AI adapter in `apps/web/src/ai/`
calls Firebase AI Logic and checks the answer against a schema, all on the device (D100b). The answer is shown as
Proposed until the person confirms it. Updated 15 Nov 2026 (wave 12 CA12-21): this flow used to run through a
Netlify function, which D100(b) replaced.

```mermaid
flowchart LR
  subgraph Device["Device (trust boundary)"]
    Paste["Pasted text"] --> Mask["maskSensitive (planned)"]
    Mask --> Adapter["AI adapter (apps/web/src/ai): 8 s timeout, rate limit (planned)"]
    Model --> Schema["JSON schema check (planned)"]
    Schema --> Proposed["Shown as Proposed"]
    Proposed --> Confirm["Person confirms (planned)"]
    Confirm --> Event["New event in the log"]
  end
  subgraph AIProvider["Firebase AI Logic (external)"]
    Model["Model call"]
  end
  Adapter --> Model
  None["No case data is stored on any server"]
  Device -.- None
```

Flow C: the Family-mode link (planned). A redacted, encrypted snapshot sits in the URL fragment. The fragment
never reaches the server.

```mermaid
flowchart LR
  subgraph Device["Parent's device (trust boundary)"]
    Snap["Redacted snapshot (planned)"] --> Enc["Encrypt (planned)"]
    Enc --> Link["Link with #fragment"]
  end
  Link --> Share["Device share sheet"]
  subgraph Guardian["Guardian's device (trust boundary)"]
    Open["Open link, decrypt, read only (planned)"]
  end
  Share --> Open
  Host["Server sees the path only, never the fragment"]
  Link -.- Host
```
