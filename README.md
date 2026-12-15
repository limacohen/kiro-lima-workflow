# 🍋‍🟩 kiro-lima-workflow

`/done`, `/undone` and `/handoff` for Kiro IDE chat sessions, plus a small extension that opens the next session for you when you hand off. The goal is to tell finished chats apart at a glance and to move a long chat into a fresh session without copying anything by hand.

## Features

- Mark Kiro chat sessions as done in the Sessions sidebar and Agent Focus: `/done` adds a `✓ ` prefix to the session title and sets its status to completed. Generic titles like "Debug Recurring Issue" are replaced with a short description of what the chat did.
- Undo it with `/undone`, which removes the `✓ `.
- Hand off a long chat to a new session when the context window fills up: `/handoff` writes a handoff summary to `%TEMP%\kiro-handoffs\<slug>.md` and marks the old session done.
- Continue automatically in a new chat: the handoff auto-start extension opens a new session in the same project with the same model and sends it `Continue from the handoff at <file>`, so you don't copy and paste anything.
- See where a session came from: the new session titles itself `→ <old title>`.
- Works with several Kiro windows and Agent Focus open: only the window whose folder matches the handoff starts the new session.

## Contents

| Path | What it is |
| --- | --- |
| `skills/done`, `skills/undone`, `skills/handoff` | Kiro skills. Type `/done`, `/undone` or `/handoff` in chat. |
| `extension/handoff-auto-start` | Kiro IDE extension that polls `%TEMP%\kiro-handoffs` every 3 s and starts a session for each new handoff whose `Workspace:` line matches the window's folder. |
| `scripts/checks/prompt/10-session-titles.py` | Optional prompt check for [kiro-lima-hooks](https://github.com/limacohen/kiro-lima-hooks). It computes the exact title calls from `session.json`, so `/done` needs no file reads and the agent never guesses the title. |

## Install

Skills:

```powershell
Copy-Item -Recurse -Force skills\* $env:USERPROFILE\.kiro\skills\
```

Extension (Windows PowerShell 5.1 or later; packs a VSIX without `vsce` and installs it with `kiro --install-extension`):

```powershell
powershell -ExecutionPolicy Bypass -File extension\handoff-auto-start\install.ps1
```

A new extension activates in every open Kiro window; an updated one needs **Developer: Reload Window**.

With kiro-lima-hooks installed, add the prompt check:

```powershell
Copy-Item scripts\checks\prompt\10-session-titles.py $env:USERPROFILE\.kiro\scripts\checks\prompt\
```

Without it, the skills read `session.json` themselves.

## Auto-start limits

- Only one window starts a session for each handoff file; the same file can be resent after an hour.
- The new session gets the old session's model but not its effort level, because Kiro has no command to set it ([kirodotdev/Kiro#12806](https://github.com/kirodotdev/Kiro/issues/12806)).
- The extension uses undocumented Kiro commands (`kiro.agentModels.setLastSelectedModel`, `kiroAgent.sessions.create`, `kiroAgent.sessions.sendPrompt`), which can change in any Kiro release.

Log: **Output** panel > **Handoff Auto-Start**.

## Credits

- `skills/handoff` is adapted from [mattpocock/skills](https://github.com/mattpocock/skills) (MIT, see `skills/handoff/LICENSE`).
- The session commands were found in [cargom98/kiro-cron](https://github.com/cargom98/kiro-cron), and the PowerShell-only VSIX packing follows [zouyunxiao/kiro-ghost-button](https://github.com/zouyunxiao/kiro-ghost-button).
