import { interactive } from "@ai-hero/sandcastle";
import { noSandbox } from "@ai-hero/sandcastle/sandboxes/no-sandbox";
import { devin, devinEnv } from "./devin";

await interactive({
  agent: devin("swe-2", { env: devinEnv() }),
  sandbox: noSandbox(),
  promptFile: "./.sandcastle/prompt.md",
});
