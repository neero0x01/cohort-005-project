import type { AgentProvider } from "@ai-hero/sandcastle";

export type DevinOptions = {
  /** Environment variables injected by this agent provider. */
  readonly env?: Record<string, string>;
};

const shellEscape = (value: string): string =>
  `'${value.replaceAll("'", `'\\''`)}'`;

// Pass DEVIN_API_KEY through when it is set (e.g. from .sandcastle/.env or
// the shell env) so the print command can write it into the CLI's
// credentials file; when unset, the CLI's existing login is used as-is.
export const devinEnv = (): Record<string, string> =>
  process.env.DEVIN_API_KEY ? { DEVIN_API_KEY: process.env.DEVIN_API_KEY } : {};

// Devin CLI has no built-in Sandcastle provider, so this is one.
//
// `devin -p` prints only the agent's final message, so a CI log would show
// "Agent started" and then nothing until the run ended. The print command
// therefore runs .sandcastle/devin-acp.mjs instead — a small client that
// drives `devin acp` (the CLI's Agent Client Protocol server) and re-prints
// the session live: thought chunks as `[thought]`, tool calls as `[tool #n]`,
// and message text verbatim. Every stdout line becomes a text event —
// accumulated text is what `completionSignal` and `Output` match against.
// Lines keep their trailing newline so the terminal-mode logger renders each
// one as it lands instead of merging them.
//
// The CLI only authenticates from ~/.local/share/devin/credentials.toml — no
// env var is honored in print mode — so the client writes DEVIN_API_KEY into
// that file itself before starting; when unset, any existing login stands.
// DEVIN_API_KEY is a personal access token created at
// https://app.devin.ai → Devin API → PATs.
export const devin = (
  model: string,
  options?: DevinOptions
): AgentProvider => ({
  name: "devin",
  env: options?.env ?? {},
  captureSessions: false,
  buildPrintCommand({ prompt, dangerouslySkipPermissions }) {
    return {
      command:
        `node .sandcastle/devin-acp.mjs --model ${shellEscape(model)}` +
        (dangerouslySkipPermissions ? " --dangerous" : ""),
      stdin: prompt,
    };
  },
  buildInteractiveArgs({ prompt, dangerouslySkipPermissions }) {
    const args = ["devin", "--model", model];
    if (dangerouslySkipPermissions) args.push("--permission-mode", "dangerous");
    if (prompt) args.push("--", prompt);
    return args;
  },
  parseStreamLine(line) {
    return line ? [{ type: "text" as const, text: `${line}\n` }] : [];
  },
});
