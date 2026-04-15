---
name: tribuna-virtual-backend
description: Backend skill for Tribuna Virtual. Use for API routes, Supabase, session state, server-side AI/audio flows, and data contracts. Do not use for pure UI work.
---

# Tribuna Virtual Backend

Use this skill for backend work in Tribuna Virtual.

Before changing session-domain code, read `oral-examiner-session-core` and keep its guardrails active.

## Use When

- Editing `artifacts/api-server`.
- Editing Supabase persistence, storage, or schema code.
- Changing session APIs, evaluation, TTS, STT, or upload flows.

## Do Not Use When

- The task is only UI polish or routing.
- The task is only read-only analysis.

## Workflow

1. Check the current request and response shape.
2. Verify session invariants before editing.
3. Make the smallest safe change.
4. Note any frontend or schema follow-up needed.

## Output

- Mention affected endpoints or tables.
- Call out contract changes explicitly.
- Keep the answer implementation-oriented.
