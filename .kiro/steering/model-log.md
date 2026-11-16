---
inclusion: always
---

# Model log rule

- Every final answer ends its credit line with: "Model: <the value shown in the Kiro model selector for this chat, for example Auto, Claude Sonnet, Claude Opus>". If the selector shows Auto, write "Model: Auto (underlying model not shown)". Never guess or invent the underlying model.
- Every line an agent adds to docs/kiro-journal.md, docs/KIRO_USAGE.md or docs/FRICTION_LOG.md includes the same "Model: ..." field.
- When a sub-agent runs, write the selector value of the parent chat and add the sub-agent name, for example "Model: Auto (sub-agent pumpkin-smith)".
- If the model value is not visible to the agent, write "Model: unknown".
