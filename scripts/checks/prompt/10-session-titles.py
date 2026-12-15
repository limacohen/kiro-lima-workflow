"""UserPromptSubmit check for the kiro-lima-hooks prompt dispatcher: exact session titles for
/done, /handoff and sessions started from a handoff.

/done and /handoff get a [done] line with the update_session_information call that marks the
session done ("✓ <title>", status completed), computed from session.json so the agent doesn't
have to read it. /done then stops the later prompt checks. "Continue from the handoff at
<file>.md", the handoff auto-start extension's prompt, gets a [handoff] line titling the new session
"→ <heading>" from the handoff file's first "# " heading.
"""

import json
import re
from pathlib import Path

import kiro_session

HANDOFF_PROMPT = re.compile(r"\s*Continue from the handoff at (.+?\.md)\s*$", re.IGNORECASE)
COMMAND = re.compile(r"\s*/(done|handoff)\b")
HANDOFF_PREFIX = "\u2192 "
DONE_PREFIX = "\u2713 "
TITLE_TOOL = (
    "Call `update_session_information` directly if it's in your tool list, else load "
    "`tool::update_session_information` first;"
)


def done_hint(command, session_id):
    file = kiro_session.session_file(session_id, "session.json")
    if not file:
        return None
    try:
        session = json.loads(Path(file).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
    title = str(session.get("title", "")).strip()
    if not title:
        return None
    is_done = command == "done"
    lead = "[done]" if is_done else "[done] For the skill::done step at the end of the handoff:"
    if title.startswith(DONE_PREFIX):
        return f"{lead} The session title already starts with \u2713. Make no tool calls for it; say it is already marked."
    new_title = json.dumps(DONE_PREFIX + title, ensure_ascii=False)
    hint = (
        f"{lead} Don't load skill::done or read session.json. {TITLE_TOOL} call it with title {new_title} "
        f"and status \"completed\"."
    )
    if session.get("titleSetByUser"):
        hint += f" The user renamed this session, so Kiro ignores agent titles: tell them to rename it to {new_title} by hand."
    else:
        keep = HANDOFF_PREFIX if title.startswith(HANDOFF_PREFIX) else ""
        hint += (
            f" Exception: if {json.dumps(title, ensure_ascii=False)} is a single word or too generic to tell later "
            f"what this chat did (e.g. \"Debug Recurring Issue\"), use \"{DONE_PREFIX}{keep}<about 6 words naming "
            f"this chat's actual task>\" instead."
        )
    if is_done:
        hint += " No other tool calls. Reply in one line."
    return hint


def handoff_title_hint(path):
    try:
        text = Path(path).read_text(encoding="utf-8")
    except OSError:
        return None
    match = re.search(r"(?m)^#\s+(.+?)\s*$", text)
    heading = match.group(1) if match else ""
    while heading.startswith((DONE_PREFIX, HANDOFF_PREFIX)):
        heading = heading[len(DONE_PREFIX):].lstrip()
    if heading:
        title = json.dumps(HANDOFF_PREFIX + heading, ensure_ascii=False)
        return f"[handoff] {TITLE_TOOL} call it with only title {title}, then continue with the handoff."
    source = json.dumps(Path(path).stem.replace("-", " "), ensure_ascii=False)
    return (
        f"[handoff] {TITLE_TOOL} call it with only title \"{HANDOFF_PREFIX}<about 6 words naming the task>\", "
        f"based on {source}, then continue with the handoff."
    )


def check(payload):
    prompt = str(payload.get("prompt") or "")
    command = COMMAND.match(prompt)
    if command:
        hint = done_hint(command.group(1), str(payload.get("session_id") or ""))
        return hint, bool(hint) and command.group(1) == "done"
    handoff = HANDOFF_PROMPT.match(prompt)
    if handoff:
        return handoff_title_hint(handoff.group(1)), False
    return None, False
