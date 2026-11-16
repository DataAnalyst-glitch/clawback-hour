# Lessons from the 2025 Kiroween winners

Recorded 16 Nov 2026 by ghost-scribe from the owner's message (not seen by Kiro). Nothing here was run or verified.
This file builds on D80 in `docs/DECISIONS.md` (lessons from the 2025 winners). It adds no feature and no scope (D102).

## Where this comes from

- Two reviews of 2025 winning entries were given to the owner: Kiro InteractionKit (grand prize) and Faxi (Best Resurrection, and Influencer Judges' Choice).
- Both reviews are AI-written, qualitative and not official. They are not Devpost or organiser text.
- Source links: unknown (the owner supplied the reviews in chat). The owner adds the links here if they want them.
- This file keeps only the lessons and where they came from. It does not store the third-party review text.

## Lessons and what we do with each

| # | Lesson | What it means for Clawback Hour | Where it lands |
| --- | --- | --- | --- |
| 1 | Tell the story in one sentence | "Claw back from scams in the golden hour." Say it in the first 20 seconds of the video (D80) | video, README top line |
| 2 | Show the full path from start to end, plus one failure case | The hero flow end to end, then one failure: AI down, so the user fills the fields by hand (E-AI-TIMEOUT, manual entry) | Failure Drill (D68), T-090, e2e `ritual-failure` (task 4.3) |
| 3 | No over-claiming | Never say "guaranteed", "fraud-proof", "100% recovery" or "risk-free". Say "These steps give you the best chance" (tone.md, legal-safety.md rule 3) | copy-lint banned list (T-160), `lint_copy` (D114) |
| 4 | AI input is untrusted | A pasted scam message can try to instruct the model (prompt injection). Rules: schema validation on every AI answer, output that does not match is dropped, and the user confirms every AI value before it counts | evidence-extractor spec on 19 Nov must state this as a requirement (T-161); T-090 (d); D48 cite-or-drop |
| 5 | No credentials or keys in Devpost, README or video | One 2025 entry showed an admin password in a code comment. We have no login and no server key (D81c, D100(b)), so we keep it that way and scan for it | secret scan, `docs/SUBMISSION_CLEANUP.md` |
| 6 | Keep a small, real MCP server | An MCP server that Kiro actually calls is a judged Kiro feature. Keep it small and make the agents use it | D114, T-126 |
| 7 | One foundation, two demos | One core and one pack format, shown with the India pack plus one data-only pack (GB or US) | D8, country-packs, video plan |
| 8 | Depth of Kiro use | Specs, hooks, steering, custom agents, a workflow and MCP, each with evidence from real runs | `docs/KIRO_USAGE.md`, D90, D97(e) |

## Limits of this note

- The reviews are opinion. Each lesson is a prompt for our own check, not a fact about the judging.
- Lesson 5 is about one entry in the reviews. We did not check it.
