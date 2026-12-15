---
name: done
description: Mark the current chat session as done by prefixing its title with "✓ " and setting its status to completed. Use for /done, when the user says this chat is finished, or when another skill asks to mark the session done.
---

0. If the prompt has a `[done]` hook line, follow it and skip the steps below.
1. Read `title` and `titleSetByUser` in one call: `cat ~/.kiro/sessions/*/<Session ID>/session.json` (Session ID is in the system prompt; `~` is the home directory from the system prompt, so in a WSL shell on Windows use its `/mnt/c/Users/<user>` form; on a Windows shell, `%USERPROFILE%\.kiro\sessions\*\<Session ID>\session.json`). Don't `find` first.
2. If `session.json` isn't found, use a title of about 6 words describing the chat's task.
3. If the title already starts with `✓ `, reply that the session is already marked and stop.
4. If `titleSetByUser` is false and the title is a single word or too generic to tell later what this chat did (e.g. "Debug Recurring Issue"), replace it with about 6 words naming the chat's actual task, keeping a leading `→ `. Otherwise keep the title as is.
5. Call `update_session_information` directly if it's in your tool list; otherwise load `tool::update_session_information` with `load_resource` first and run it through `tool_call`. Call it with only `title: "✓ <title>"` and `status: "completed"`; never pass `description`.
6. If `titleSetByUser` is true, Kiro keeps the user's title: tell the user to rename the session to `✓ <title>` by hand.
7. Reply in one line.
