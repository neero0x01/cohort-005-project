# Driving the Devin CLI

How the factory's provider (`.sandcastle/devin.ts`) talks to the `devin`
binary, and what each output mode actually emits.

## Output modes

- `devin -p` (prompt on stdin) prints only the agent's final message, once,
  when the process exits. A five-minute run stays silent until the end, and
  `--verbosity` does not change that.
- `devin acp` is a JSON-RPC server on stdio (Agent Client Protocol). It
  streams `session/update` notifications live: `agent_thought_chunk`
  (thinking), `agent_message_chunk` (reply text), `tool_call` and
  `tool_call_update` (status and output), `plan`, permission requests, and the
  prompt's `stopReason`.
- `devin --export <file>.atif.json` dumps the finished session as ATIF JSON —
  after the run, not during.

## The ACP client

`.sandcastle/devin-acp.mjs` is the provider's front end. It reads the prompt
on stdin, runs `initialize` → `session/new` → `session/set_mode` (`bypass`,
matching the old `--permission-mode dangerous`) → `session/prompt`, and
re-prints the session as plain log lines: `[thought]`, `[tool #n]` with the
command and capped output, `[plan]`, `[permission]`, `[done]`. Agent message
text prints verbatim so `runWithExtraction`'s structured-output tags survive.

When `DEVIN_API_KEY` is set the client writes
`~/.config/devin/credentials.toml` (`windsurf_api_key`) itself — one `node`
invocation with no shell preamble, so it also works under `cmd.exe`.

## Auth and trust

- The CLI authenticates from `credentials.toml` — no env var is honored in
  print/ACP mode.
- `acp` does not enforce the workspace-trust prompt that `-p` needed
  `--respect-workspace-trust false` for — verified in an untrusted directory.
  If a checkout ever trips on it anyway, a `skip_workspace_trust` user-config
  entry is the escape hatch.

## Flags

`devin acp --model <slug>` selects the model (`-p` takes `--model` too).
`devin list` opens an interactive TUI — do not run it in a non-TTY shell.
