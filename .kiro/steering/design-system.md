---
inclusion: fileMatch
fileMatchPattern: "{apps/web/**,packages/ui-kit/**}"
---

# Design system (Halloween in costume only)

Every spooky element must map to a function. If it maps to nothing, remove it.

| Function | Metaphor |
| --- | --- |
| Countdown | candle (US/UK) or diya (India) burning down, calm amber |
| Ordered steps | ritual circle; one candle lit per step |
| Case reference seal (SHA-256) | Case Seal sigil drawn from the hash |
| Case Board lanes | Watch (cyber cell), Vault (bank), Tribunal (escalation); plain names always shown |
| Current position | planchette pointer plus a you-are-here label |
| Deadlines | soft ghost near the lane; text equivalent "Due in N days" |
| Escalation | staircase; locked steps show their opening date |
| Guardian | lantern, read-only |
| Sharing | one diya lighting another; anonymous pattern card |
| Scam Alert Card (D87) | "Wanted: this trick" poster describing the trick, never a person; plain title always shown |
| Guide (non-panic screens only) | small original lantern spirit that points to the next step |
| Low-bandwidth mode | Spirit Pages: 40x24 text pages, 3-digit numbers (never use the names Ceefax or Teletext) |

Rules: no graveyards, tombstones, gore or death words. No third-party logos, characters or music.
Tokens: Ink #0E1021, Moon #E8E6F2, Flame #F2B84B, Ember #E07A3F, Mist #8C90B3, Safe #6FCF97
(verify contrast 4.5:1 in CI). Min body 16 px, tap targets 48 px. Mobile first (D88): 360 px layout, one main action per screen, helpline within 2 taps, initial JS under 200 KB gzipped. Respect prefers-reduced-motion.
Case Board: list is canonical; the ring is a view generated from the same state.
