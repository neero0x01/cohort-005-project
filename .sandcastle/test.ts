import { run } from "@ai-hero/sandcastle";
import { docker } from "@ai-hero/sandcastle/sandboxes/docker";
import { devin, devinEnv } from "./devin";

await run({
  agent: devin("swe-2", { env: devinEnv() }),
  sandbox: docker(),
  prompt: "Hello, how are you?",
});
