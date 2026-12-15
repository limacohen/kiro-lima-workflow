---
name: undone
description: Reverse /done on the current chat session by removing the "✓ " prefix from its title. Use for /undone, or when the user says this chat is not finished after all.
---

1. Read `title` and `titleSetByUser` in one call: `cat ~/.kiro/sessions/*/<Session ID>/session.json` (Session ID is in the system prompt; `~` is the home directory from the system prompt, so in a WSL shell on Windows use its `/mnt/c/Users/<user>` form; on a Windows shell, `%USERPROFILE%\.kiro\sessions\*\<Session ID>\session.json`). Don't `find` first.
2. If `session.json` isn't found or the title doesn't start with `✓ `, reply that the session isn't marked done and stop.
3. Call `update_session_information` directly if it's in your tool list; otherwise load `tool::update_session_information` with `load_resource` first and run it through `tool_call`. Call it with only `title` set to the title without the leading `✓ `. Omit `status`; the tool can't set it back, and Kiro returns the session to in progress when the user sends the next message.
4. If `titleSetByUser` is true, Kiro keeps the user's title: tell the user to remove the `✓ ` by hand.
5. Reply in one line.
