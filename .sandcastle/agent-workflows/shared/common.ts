import * as fs from "node:fs";
import * as path from "node:path";
import { devin } from "../../devin";

export const outputDir = (): string => process.env.OUTPUT_DIR ?? "/tmp";

export const required = (name: string): string => {
  const value = process.env[name];
  if (!value) {
    console.error(`Missing required env var: ${name}`);
    process.exit(1);
  }
  return value;
};

export const writeJson = (filename: string, value: unknown): void => {
  fs.mkdirSync(outputDir(), { recursive: true });
  fs.writeFileSync(
    path.join(outputDir(), filename),
    JSON.stringify(value, null, 2)
  );
};

// The one agent every factory workflow runs. It authenticates with a Devin
// personal access token passed as DEVIN_API_KEY; the provider writes it into
// the CLI's credentials file before each run, so nothing has to log in first.
export const devinAgent = () =>
  devin("swe-2", {
    env: {
      DEVIN_API_KEY: required("DEVIN_API_KEY"),
    },
  });
