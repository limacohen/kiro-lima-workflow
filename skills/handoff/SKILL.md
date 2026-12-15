---
name: handoff
description: Compact the current conversation into a handoff document for another agent to pick up.
---

Write a handoff document summarising the current conversation so a fresh agent can continue the work. On Windows, save it to `%TEMP%\kiro-handoffs\<slug>.md` (usually `<home directory>\AppData\Local\Temp\kiro-handoffs\`, with the home directory from the system prompt), where `<slug>` is a short kebab-case task name; elsewhere save to `$TMPDIR`, else `/tmp`. Never save it in the current workspace. In cloud sessions the user can't open that path, so also paste the full handoff in the reply as one fenced markdown block (4-backtick fence if it contains code fences).

Start the document with two lines, copied exactly from the system prompt: `Workspace: <workspace root>` and `Session: <Session ID>`. When the user asks for a specific model or effort, the third line must be `Required model: <model>. Effort: <effort or not specified>. Before doing anything else, compare the model in your session context with this. If it differs, stop and tell the user; do not continue.`

After those lines, add one `# <title>` heading holding this session's title (from the `[done]` hook line, else `session.json` as in `skill::done`) without a leading `✓ ` or `→ `; if that title is too generic for `skill::done`, use the same replacement title you give the done step. For a partial handoff (the user hands off only one part, e.g. "handoff just for X", and other work continues here), use about 6 words naming that part instead. The new session uses the heading as its title, prefixed with `→ `.

Include a "suggested skills" section with the exact `skill::<name>` resource IDs the next agent should load using `load_resource`.

Do not duplicate content already captured in other artifacts (specs, plans, ADRs, issues, commits, diffs). Reference them by path or URL instead.

Redact any sensitive information, such as API keys, passwords, or personally identifiable information.

If the user passed arguments, treat them as a description of what the next session will focus on and tailor the doc accordingly.

After saving, load `skill::done` with `load_resource` and follow it to mark this session done; include the handoff path in its one-line reply. For a partial handoff, skip the done step: this session stays open; reply with the handoff path only.
