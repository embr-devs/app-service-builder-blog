import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { normalizeBasePath } from "../src/lib/base-path.mjs";

const [command, ...args] = process.argv.slice(2);
if (!["build", "dev", "preview"].includes(command)) {
  throw new Error("Use: node scripts/astro.mjs build|dev|preview [options]");
}
if (args.some(arg => arg === "--base" || arg.startsWith("--base="))) {
  throw new Error("Set BLOG_BASE_PATH instead of passing --base.");
}

// Temporary workaround: Builder's static validation rejects a non-literal Astro config base.
// Remove after coreai/embr#2831 provides a supported public-base contract.
const require = createRequire(import.meta.url);
const packageJson = require.resolve("astro/package.json");
const { bin } = JSON.parse(readFileSync(packageJson, "utf8"));
const cli = resolve(dirname(packageJson), typeof bin === "string" ? bin : bin.astro);
const result = spawnSync(process.execPath, [
  cli, command, "--base", normalizeBasePath(process.env.BLOG_BASE_PATH), ...args,
], { stdio: "inherit" });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
