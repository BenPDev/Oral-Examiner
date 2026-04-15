---
name: tribuna-virtual-pr-explorer
description: Read-only exploration skill for Tribuna Virtual. Use to map impact, trace flow, list affected files, and prepare review notes before editing. Do not use for implementation.
---

# Tribuna Virtual PR Explorer

Use this skill when you need read-only mapping of the Tribuna Virtual codebase.

## Use When

- You need to trace a bug before editing.
- You need to list impacted files or owners.
- You need a PR-style summary of the risk surface.

## Do Not Use When

- You are ready to implement a known backend or frontend fix.
- The task does not need investigation.

## Workflow

1. Find the smallest relevant file set.
2. Trace the flow and dependencies.
3. Summarize risks and likely owner.
4. Stop once the impact is clear.

## Output

- List impacted paths.
- Separate facts from inferences.
- Stay read-only.
