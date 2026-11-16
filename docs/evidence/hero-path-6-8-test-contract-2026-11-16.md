# Hero path tasks 6.1 to 8.2: test contract

- Date: 2026-11-16
- Written by: web-weaver. Model: Auto (underlying model not shown), sub-agent web-weaver.
- **Nothing was run.** No test, no `npm`, no shell command. Every statement here is "as read". The owner runs the tests.
- Commit hash: none (no commit was made).
- Specs read: `.kiro/specs/hero-path/{requirements,design,tasks}.md`, `docs/PROMPT_STANDARD.md`, and the source files named in the task.

The tests were written first. The files they import do not exist yet. Until pumpkin-smith writes them, every test
below fails at import (red). The signatures are chosen to be minimal and follow the design. pumpkin-smith writes
exactly these names.

## Exact exports the tests import (new folder `apps/web/src/case/`)

```ts
// deadline-rows.ts
export type DeadlineOutcome =
  | { kind: 'asap' }
  | { kind: 'unknown' }
  | { kind: 'due'; dueDate: string; dateText: string }          // dueDate YYYY-MM-DD
  | { kind: 'error'; code: 'E-CONFIG-INVALID' };
export interface DeadlineRow {
  id: string; messageKey: string;
  sourceUrl: string | null;            // pack source.url, null when there is none (marker)
  asOf: string;                        // pack source.asOf
  outcome: DeadlineOutcome;
}
export function deadlineRows(pack: Pack, incidentDate: string | null, locale: AppLocale): readonly DeadlineRow[];

// case-card.ts
export type NextStep = { kind: 'step'; id: string; titleKey: string } | { kind: 'none' };
export function cardView(input: { pack: Pack; nextStepId: string | null; incidentDate: string | null; locale: AppLocale }):
  { next: NextStep; rows: readonly DeadlineRow[] };
export function incidentDateOf(details: Details): string | null;   // confirmed incidentTime that is a real YYYY-MM-DD

// case-card.tsx
export function CaseCard(props: { t: Translate; locale: AppLocale; pack: Pack; helpline: Helpline;
  nextStepId: string | null; incidentDate: string | null; onOpenPacket: () => void; onOpenSeal: () => void }): JSX.Element;

// packet-rows.ts
export interface PacketEntry { portalField: string; caseField: string; value: string | null }
export function packetRows(pack: Pack, details: Details, ackRef: string | undefined): readonly PacketEntry[];

// copy-port.ts
export type CopyResult = { ok: true } | { ok: false; code: 'E-COPY-FAILED' };
export function copyText(text: string, clipboard: { writeText: (text: string) => Promise<void> } | undefined): Promise<CopyResult>;

// packet-screen.tsx
export function PacketScreen(props: { t: Translate; pack: Pack; helpline: Helpline; rows: readonly PacketEntry[];
  copied: string | null; failed: string | null;      // caseField of the last copy that worked / failed
  onCopy: (caseField: string) => void; onBack: () => void }): JSX.Element;

// seal-view.ts
export interface SealView { head: string; count: number; code: 'OK' | 'E-CHAIN-BROKEN' | 'E-EVENT-INVALID' }
export function sealView(log: CaseLog): SealView;         // exactly these three keys

// tamper-copy.ts
export function tamperCopy(log: CaseLog): CaseLog;        // structuredClone, first event `at` + 1; empty log -> equal empty log
export type TamperDemo = { kind: 'empty' } | { kind: 'done'; copyPasses: boolean; originalPasses: boolean };
export function runTamperDemo(log: CaseLog): TamperDemo; // pure; empty -> {kind:'empty'}; else {done, copyPasses:false, originalPasses: verifyChain(log).ok}

// seal-screen.tsx
export function SealScreen(props: { t: Translate; pack: Pack; helpline: Helpline; view: SealView; checked: boolean;
  demo: TamperDemo | null; onCheck: () => void; onDemo: () => void; onBack: () => void }): JSX.Element;
```

Changes to existing files the tests expect:

- `apps/web/src/app-screen.ts`: `Route` gains `'card' | 'packet' | 'seal'`; `chooseScreen` input gains optional `bound?: boolean`.
  Rule: not full flow -> `preview`; opened and bound and route is card/packet/seal -> that route; opened otherwise -> `ritual`;
  not opened -> card/packet/seal fall back to `gate`, the other routes as today. The 12 existing rows are unchanged.
- `apps/web/src/ritual/ritual-app.tsx`: one optional prop `onOpenCard?: () => void`. A button with `t('card.open.cta')`
  shows in the finale only when `view.bound` and the prop is given.
- `apps/web/src/read-aloud/what-to-read.ts`: `ReadScreen` gains `{id:'card'} | {id:'packet'} | {id:'seal'}`; titles are
  `card.title`, `packet.title`, `seal.title`; instruction and action are other catalog keys of your choice.
- `apps/web/src/hero-app.tsx`: routes `card`, `packet`, `seal`. `HeroApp` renders these screens instead of `RitualApp`
  (so the screens draw their own `HelplineBar`; a second bar would break the "one helpline bar" tests). The copy goes
  through `copyText(value, browserShareHost().clipboard)` from `help/share-adapter.ts`.
- `apps/web/locales/en.json` and `te.json`: the 31 keys listed in `case-hygiene.test.ts` (`EXPECTED_EN`), exact English text.
  The Telugu text must have the same `{placeholders}`.

## Design choices made by the tests (assumptions)

1. With a missing or unreal incident date, `deadlineRows` still lists every pack deadline. `asap` rows keep `asap`; all others are `unknown`.
   Only `kind` in `asap | unknown` is asserted for `asap` rows without a date; `report-1930` on the bundled pack gives `asap` with a date.
2. With a real date, only deadlines active for it (`activeDeadlines`) are listed, in pack order.
3. `bank-notice` and `claim` anchors always give `unknown` for `workingDays` and `months`.
4. The due date is counted from the calendar day of the incident date. The pack `utcOffsetMinutes` must not move it (tested for -720 to 840).
5. `dateText` is `new Intl.DateTimeFormat(`${locale}-${pack.meta.country}`, { timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d)))`
   with no other options. This pins the format (design, "Deadline rows").
6. A core error (bad holiday or offset) gives `{kind:'error', code:'E-CONFIG-INVALID'}` for that row, even for an `asap` rule (core checks the context first).
7. `packetRows` returns `null` for a sensitive value (`isSensitiveValue`), a missing value, a status other than `confirmed`, and
   any case field that is not an own key of the six known fields (`__proto__`, `constructor`, empty string). A confirmed empty
   string is not generated in the property test (the session refuses it).
8. `copyText` never throws or rejects. It does not itself refuse sensitive text; `packetRows` is the filter (R4.4).
9. The screens are presentational. State (`copied`, `failed`, `checked`, `demo`) lives in the caller.
10. `incidentDateOf` returns null unless the value is `confirmed` and a real `YYYY-MM-DD` (the confirmed `incidentTime` is free text up to 64 characters today).
11. The packet's portal link is `reportOnline(pack).url` (`help/report-online.ts`), visible text `packet.portal.link`.
12. Copy button visible text is `t('packet.copy', { field: portalField })`. If an `aria-label` is used it must start with that text.
13. The card shows the bank-notice message with its count ("within 3 working days"), so the screen formats the pack message with the same `count` param that `deadlineViews` uses.
14. The "one helpline bar" tests count `data-testid="helpline"` and `button-primary` (at most one: the helpline call link). The new buttons are secondary.

## Test files written (all new; no existing test was edited)

| File | Tasks |
| --- | --- |
| `apps/web/src/case/deadline-rows.test.ts`, `deadline-rows.prop.test.ts` | 6.1 (P3) |
| `apps/web/src/case/case-card.test.ts`, `case-card.test.tsx` | 6.1, 6.2 |
| `apps/web/src/case/finale-card-button.test.tsx` | 6.2 (finale button only when bound) |
| `apps/web/src/case/packet-rows.test.ts`, `packet-rows.prop.test.ts` | 7.1 (P4) |
| `apps/web/src/case/copy-port.test.ts`, `copy-port.prop.test.ts` | 7.1 (includes the scan: no `navigator` in `case/`) |
| `apps/web/src/case/packet-screen.test.tsx` | 7.2 |
| `apps/web/src/case/seal-view.test.ts`, `seal-view.prop.test.ts` | 8.1 |
| `apps/web/src/case/seal-screen.test.tsx` | 8.1, 8.2 |
| `apps/web/src/case/tamper-copy.test.ts`, `tamper-copy.prop.test.ts` | 8.2 (P5, storage spy) |
| `apps/web/src/app-screen-case.test.ts` | wiring: routes only when bound |
| `apps/web/src/read-aloud/what-to-read-case.test.ts` | wiring: Read aloud table |
| `apps/web/src/case-hygiene.test.ts` | hygiene and catalog parity (card., packet., seal.) |
| `e2e/hero-path.spec.ts` (appended; existing tests untouched) | e2e, axe, 360 px, normal and largest text |

## What pumpkin-smith must do that the tests cannot check

- Add the E-COPY-FAILED row to `docs/RELIABILITY.md` (see below). No test reads that file's rows, so this is not tested.
- Add `read-aloud` script keys (instruction and action) for the three screens; the tests only check they are non-empty catalog text.
- CSS for the new screens (classes, spacing). The tests only forbid inline style and fixed `px` widths in the `.tsx` files.
- Use `Object.hasOwn` for every key lookup (the `__proto__` and `constructor` cases).
- Do not read the clock in `case/` (`Date.now`, `new Date()`, `Math.random` are scanned).
- Telugu text of the 31 keys is an AI draft (T-162); the tests only check presence, non-empty text and placeholders.
- The HeroApp wiring itself (state for `copied`, `failed`, `checked`, `demo`; the new routes) has only the static markup tests
  and the e2e. HeroApp is not unit-tested after a click, because the repo has no DOM test library.
- `lint_copy` (MCP) on the new English strings, as the plan says.

## RELIABILITY.md row to add (pumpkin-smith or the owner; web-weaver may not edit `docs/RELIABILITY.md`)

Under "Core error codes" style table of UI states:

```
| E-COPY-FAILED (UI state, no log line) | The clipboard is missing or refuses the write; the value stays on screen as text | `copy-port.test.ts`, `copy-port.prop.test.ts`, `packet-screen.test.tsx`: titles `hero-path R4.3`; e2e `hero-path.spec.ts`: "hero-path R4.3: when copying fails ..." | Planned (written, awaiting owner run) |
```

## Ambiguities in the spec and what the tests assumed

1. **Button text.** The design table says `card.open.cta` is "Case card". The task brief says "See your case card". The tests use the brief: "See your case card".
2. **`chooseScreen` for a case route with no opened case.** The spec only says "only when bound". The tests assume it falls back to `gate`.
3. **Deadline rows with no date** (assumption 1 above). The spec says every date row is "Not known yet." but does not say what happens to `asap` rows.
4. **`deadlineRows` for `effectiveFrom`.** Followed `activeDeadlines`; with no usable date the filter cannot run, so all deadlines are listed.
5. **Where the helpline bar is drawn.** The spec says every new screen has it; the tests put it inside each new screen.
6. **Seal check code names.** `verifyChain` can return `E-CHAIN-BROKEN` or `E-EVENT-INVALID`; `SealView.code` adds `'OK'`.
   Only `E-CHAIN-BROKEN` is generated by the tests (a repeated event id cannot be built through core's own append API).
7. **Tamper demo result type.** The design names `tamperCopy` only. `runTamperDemo` is added so the idempotency and "empty log" rules can be tested without a DOM.
8. **Plural of "{count} events".** The catalog text has no plural form, so "1 events" is not tested; the tests use 0 and 3.
9. **`Check the seal` text on the tamper screen.** After the demo the e2e taps "Check the seal" again to prove the original passes.

## Commands the owner must run (agents run nothing)

1. Wait for pumpkin-smith to write the source files above. Before that, every new test is red on import.
2. `npm run format` then `npm run check` (format, lint, typecheck, hygiene, unit tests). Paste each failure; each is traced to a root cause on the test side or the source side with evidence before any change.
3. A quick focused run, if wanted: `npx vitest run apps/web/src/case apps/web/src/case-hygiene.test.ts apps/web/src/app-screen-case.test.ts apps/web/src/read-aloud/what-to-read-case.test.ts`.
4. `npm run check:ci` for `e2e/hero-path.spec.ts` and axe.

## Kiroween evidence this step produced

- Property tests with requirement IDs and D105 edge values: `deadline-rows.prop.test.ts` (P3), `packet-rows.prop.test.ts` (P4), `copy-port.prop.test.ts`, `seal-view.prop.test.ts`, `tamper-copy.prop.test.ts` (P5).
- e2e and axe additions: `e2e/hero-path.spec.ts`.
- Test-author agent evidence (web-weaver): this note. Not proven until a run is pasted.
