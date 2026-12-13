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
// `devin -p` reads the prompt from stdin and prints plain text, so every line
// of stdout is forwarded as a text event — accumulated text is what
// `completionSignal` and `Output` match against.
//
// The CLI only authenticates from ~/.local/share/devin/credentials.toml — no
// env var is honored in -p mode — so when DEVIN_API_KEY is present it is
// written into that file first; when unset, any existing login stands.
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
        `if [ -n "\${DEVIN_API_KEY:-}" ]; then mkdir -p "$HOME/.local/share/devin" && ` +
        `printf 'windsurf_api_key = "%s"\\napi_server_url = "https://server.codeium.com"\\ndevin_webapp_host = "https://app.devin.ai"\\ndevin_api_url = "https://api.devin.ai"\\n' ` +
        `"$DEVIN_API_KEY" > "$HOME/.local/share/devin/credentials.toml"; fi; ` +
        `devin -p --model ${shellEscape(model)} --respect-workspace-trust false` +
        (dangerouslySkipPermissions ? " --permission-mode dangerous" : ""),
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
    return line ? [{ type: "text" as const, text: line }] : [];
  },
});
