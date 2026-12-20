// Print-mode driver for the Devin CLI over ACP (Agent Client Protocol).
//
// `devin -p` only prints the agent's final message — Sandcastle shows "Agent
// started" and then nothing until the run ends. `devin acp` is a JSON-RPC
// server on stdio that streams the session live: thought chunks, tool calls
// with their output, and message chunks. This client reads the prompt from
// stdin, runs one turn, and re-prints all of it as plain lines so the CI log
// shows what the agent is doing while it does it.
//
// Usage: node .sandcastle/devin-acp.mjs --model <model> [--dangerous]
//   stdin: the prompt
//   stdout: one line per event — `[thought]`, `[tool #n]`, `[plan]`, and the
//           agent's own message text verbatim (structured-output tags live in
//           it, so it must not be re-wrapped).
//   stderr: the CLI's own diagnostics; Sandcastle surfaces them on failure.

import { spawn } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

const args = process.argv.slice(2);
const model = args[args.indexOf("--model") + 1] || "swe-2";
const dangerous = args.includes("--dangerous");

// The CLI only authenticates from credentials.toml — no env var is honored in
// print/ACP mode — so a DEVIN_API_KEY in the environment is written into that
// file first; when unset, any existing login stands. Doing it here (not in a
// shell preamble) keeps the print command runnable on any shell.
if (process.env.DEVIN_API_KEY) {
  const dir = path.join(os.homedir(), ".local", "share", "devin");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, "credentials.toml"),
    [
      `windsurf_api_key = "${process.env.DEVIN_API_KEY}"`,
      'api_server_url = "https://server.codeium.com"',
      'devin_webapp_host = "https://app.devin.ai"',
      'devin_api_url = "https://api.devin.ai"',
      "",
    ].join("\n")
  );
}

const prompt = await new Promise((resolve) => {
  let data = "";
  process.stdin.on("data", (chunk) => (data += chunk));
  process.stdin.on("end", () => resolve(data));
  process.stdin.on("error", () => resolve(data));
});

const fail = (message) => {
  process.stderr.write(`devin-acp: ${message}\n`);
  process.exit(1);
};

// Message text goes out verbatim; tracking midLine lets bracketed status
// lines break onto their own line when a message chunk had no newline.
let midLine = false;
let thoughtBuf = "";
let settled = false;
let nextId = 0;
let toolSeq = 0;
const toolIds = new Map();
const toolContent = new Map();
const pending = new Map();

const child = spawn("devin", ["acp", "--model", model], {
  stdio: ["pipe", "pipe", "pipe"],
});
child.on("error", (error) =>
  fail(`cannot start \`devin acp\`: ${error.message}`)
);
child.stderr.on("data", (chunk) => process.stderr.write(chunk));
child.on("exit", (code) => {
  if (!settled) fail(`devin acp exited early with code ${code}`);
});
process.on("SIGINT", () => child.kill("SIGINT"));
process.on("SIGTERM", () => child.kill("SIGTERM"));

const write = (s) => process.stdout.write(s);

const flushThought = () => {
  if (!thoughtBuf) return;
  if (midLine) {
    write("\n");
    midLine = false;
  }
  for (const thoughtLine of thoughtBuf.replace(/\n+$/u, "").split("\n")) {
    write(`[thought] ${thoughtLine}\n`);
  }
  thoughtBuf = "";
};

const statusLine = (s) => {
  flushThought();
  if (midLine) {
    write("\n");
    midLine = false;
  }
  write(`${s}\n`);
};

const messageText = (text) => {
  if (!text) return;
  flushThought();
  write(text);
  midLine = !text.endsWith("\n");
};

const contentTexts = (update) =>
  (update.content ?? [])
    .map((part) => part.content?.text ?? part.content?.resource?.text ?? "")
    .filter(Boolean);

const cap = (text, max = 15) => {
  const lines = text.split("\n");
  const shown = lines.slice(0, max).map((l) => `  ${l}`);
  if (lines.length > max) shown.push(`  … (${lines.length - max} more lines)`);
  return shown.join("\n");
};

const send = (rpc) => child.stdin.write(`${JSON.stringify(rpc)}\n`);
const request = (method, params) =>
  new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    send({ jsonrpc: "2.0", id, method, params });
  });

const onUpdate = (update) => {
  switch (update.sessionUpdate) {
    case "agent_thought_chunk":
      thoughtBuf += update.content?.text ?? "";
      break;
    case "agent_message_chunk":
      messageText(update.content?.text ?? "");
      break;
    case "tool_call": {
      toolSeq += 1;
      toolIds.set(update.toolCallId, toolSeq);
      statusLine(`[tool #${toolSeq}] ${update.title ?? update.kind ?? "call"}`);
      for (const text of contentTexts(update)) write(`${cap(text)}\n`);
      break;
    }
    case "tool_call_update": {
      // Output arrives on in_progress updates (cumulatively), not the
      // terminal one — keep the latest and print it when the call lands.
      const latest = contentTexts(update).join("\n");
      if (latest) toolContent.set(update.toolCallId, latest);
      const { status } = update;
      if (status !== "completed" && status !== "failed") break;
      const n = toolIds.get(update.toolCallId) ?? "?";
      statusLine(`[tool #${n}] ${status}`);
      const output = toolContent.get(update.toolCallId);
      if (output) write(`${cap(output)}\n`);
      toolContent.delete(update.toolCallId);
      break;
    }
    case "plan":
      for (const entry of update.entries ?? []) {
        statusLine(
          `[plan] ${entry.status ?? ""} ${entry.content ?? ""}`.trimEnd()
        );
      }
      break;
    default:
      break; // usage_update, session_info_update, *_commands_update — noise here.
  }
};

const onRequest = (rpc) => {
  if (rpc.method === "session/request_permission") {
    const options = rpc.params?.options ?? [];
    const wanted = dangerous ? "allow" : "reject";
    const pick = options.find((o) => o.kind?.includes(wanted)) ?? options[0];
    statusLine(
      `[permission] ${rpc.params?.toolCall?.title ?? "request"} -> ${pick?.name ?? "?"}`
    );
    send({
      jsonrpc: "2.0",
      id: rpc.id,
      result: { outcome: { outcome: "selected", optionId: pick?.optionId } },
    });
    return;
  }
  // We advertise no client capabilities, so other agent→client requests
  // should never arrive; refuse unknown ones instead of hanging.
  send({
    jsonrpc: "2.0",
    id: rpc.id,
    error: { code: -32601, message: `client does not implement ${rpc.method}` },
  });
};

let buf = "";
child.stdout.on("data", (d) => {
  buf += d;
  let idx;
  while ((idx = buf.indexOf("\n")) >= 0) {
    const raw = buf.slice(0, idx).trim();
    buf = buf.slice(idx + 1);
    if (!raw) continue;
    let rpc;
    try {
      rpc = JSON.parse(raw);
    } catch {
      continue;
    }
    if (rpc.method === "session/update") {
      onUpdate(rpc.params?.update ?? {});
    } else if (rpc.method && rpc.id !== undefined && !pending.has(rpc.id)) {
      onRequest(rpc);
    } else if (rpc.id !== undefined && pending.has(rpc.id)) {
      const { resolve, reject } = pending.get(rpc.id);
      pending.delete(rpc.id);
      if (rpc.error) reject(new Error(rpc.error.message));
      else resolve(rpc.result);
    }
  }
});

await request("initialize", {
  protocolVersion: 1,
  clientCapabilities: {
    fs: { readTextFile: false, writeTextFile: false },
    terminal: false,
  },
  clientInfo: { name: "sandcastle", version: "0" },
}).catch((error) => fail(`initialize failed: ${error.message}`));

const session = await request("session/new", {
  cwd: process.cwd(),
  mcpServers: [],
}).catch((error) => fail(`session/new failed: ${error.message}`));

const sessionId = session.sessionId;
statusLine(`[session] ${sessionId}`);

if (dangerous) {
  await request("session/set_mode", { sessionId, modeId: "bypass" }).catch(
    (error) =>
      process.stderr.write(
        `devin-acp: set_mode bypass failed: ${error.message}\n`
      )
  );
}

const done = await request("session/prompt", {
  sessionId,
  prompt: [{ type: "text", text: prompt }],
}).catch((error) => fail(`session/prompt failed: ${error.message}`));

settled = true;
flushThought();
if (midLine) write("\n");
statusLine(`[done] stopReason: ${done?.stopReason ?? "unknown"}`);

child.stdin.end();
setTimeout(() => child.kill(), 2000).unref();
child.once("exit", () => process.exit(0));
setTimeout(() => process.exit(0), 5000).unref();
