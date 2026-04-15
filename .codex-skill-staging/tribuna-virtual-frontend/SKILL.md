---
name: tribuna-virtual-frontend
description: Frontend skill for Tribuna Virtual. Use for React UI, session screens, client state, navigation, and recording UX. Do not use for backend-only changes.
---

# Tribuna Virtual Frontend

Use this skill for frontend work in Tribuna Virtual.

Before changing session UI, read `oral-examiner-session-core` and preserve the session flow.

## Use When

- Editing `artifacts/tribuna-virtual`.
- Changing session page states, navigation, or report UI.
- Working on microphone, recording, or turn submission behavior in the browser.

## Do Not Use When

- The issue is purely backend or database.
- The task is only mapping impact without editing.

## Workflow

1. Preserve the LENDO -> GRAVANDO -> ENVIANDO flow.
2. Keep microphone cleanup and timer resets intact.
3. Confirm any backend contract dependencies.
4. Make the UI change as narrowly as possible.

## Output

- Mention the components or routes changed.
- Call out any session lifecycle risk.
- Keep the result concise.
