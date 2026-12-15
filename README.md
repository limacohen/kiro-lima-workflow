# kiro-lima-workflow

`/done`, `/undone` and `/handoff` for Kiro IDE chat sessions, plus a small extension that opens the next session for you when you hand off.

- `/done` marks the current session done: its title gets a `✓ ` prefix and its status becomes completed, so finished chats stand out in the Sessions sidebar.
- `/undone` removes the `✓ `.
- `/handoff` writes the conversation's state to `%TEMP%\kiro-handoffs\<slug>.md` and marks the session done. The handoff launcher extension then starts a new session in the same workspace with the same model and sends it `Continue from the handoff at <file>`. The new session titles itself `→ <old title>`.

## Contents

| Path | What it is |
| --- | --- |
| `skills/done`, `skills/undone`, `skills/handoff` | Kiro skills. Type `/done`, `/undone` or `/handoff` in chat. |
| `extension/handoff-launcher` | Kiro IDE extension that polls `%TEMP%\kiro-handoffs` every 3 s and starts a session for each new handoff whose `Workspace:` line matches the window's folder. |
| `scripts/checks/prompt/10-session-titles.py` | Optional prompt check for [kiro-lima-hooks](https://github.com/limacohen/kiro-lima-hooks). It computes the exact title calls from `session.json`, so `/done` needs no file reads and the agent never guesses the title. |

## Install

Skills:

```powershell
Copy-Item -Recurse -Force skills\* $env:USERPROFILE\.kiro\skills\
```

Extension (Windows PowerShell 5.1 or later; packs a VSIX without `vsce` and installs it with `kiro --install-extension`):

```powershell
powershell -ExecutionPolicy Bypass -File extension\handoff-launcher\install.ps1
```

A new extension activates in every open Kiro window; an updated one needs **Developer: Reload Window**.

With kiro-lima-hooks installed, add the prompt check:

```powershell
Copy-Item scripts\checks\prompt\10-session-titles.py $env:USERPROFILE\.kiro\scripts\checks\prompt\
```

Without it, the skills read `session.json` themselves.

## How the launcher works

Kiro has no API for extensions to start a chat, so the launcher calls internal, undocumented commands from the Kiro agent extension:

1. `kiro.agentModels.setLastSelectedModel` with the old session's `modelId` (read from its `session.json`), so the new session uses the same model.
2. `kiroAgent.sessions.create`, then `kiroAgent.viewSession`.
3. `kiroAgent.sessions.sendPrompt` with `Continue from the handoff at <file>`.

Each handoff file is claimed in the extension's global storage, so only one window launches it; the same file can be resent after an hour. Effort level isn't copied: Kiro has no command to set it ([kirodotdev/Kiro#12806](https://github.com/kirodotdev/Kiro/issues/12806)). These commands can change in any Kiro release.

Log: **Output** panel > **Handoff Launcher**.

## Credits

- `skills/handoff` is adapted from [mattpocock/skills](https://github.com/mattpocock/skills) (MIT, see `skills/handoff/LICENSE`).
- The session commands were found in [cargom98/kiro-cron](https://github.com/cargom98/kiro-cron), and the PowerShell-only VSIX packing follows [zouyunxiao/kiro-ghost-button](https://github.com/zouyunxiao/kiro-ghost-button).
