#!/usr/bin/env node
/**
 *   bun run setup
 *   bun run setup -- --keys
 *   bun run setup -- --bundle
 *   bun run setup -- --prebuild
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const wantKeys = args.includes("--keys");
const wantBundle = args.includes("--bundle");
const wantPrebuild = args.includes("--prebuild");

function run(command, cmdArgs) {
  console.log(`\n→ ${[command, ...cmdArgs].join(" ")}\n`);
  const result = spawnSync(command, cmdArgs, {
    cwd: root,
    stdio: "inherit",
    env: process.env,
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

console.log("PeekNPaint setup\n");

if (
  wantKeys ||
  !existsSync(resolve(root, ".env")) ||
  !existsSync(resolve(root, "certs"))
) {
  const result = spawnSync("node", [resolve(root, "scripts/keys-pull.mjs")], {
    cwd: root,
    stdio: "inherit",
    env: process.env,
  });
  if (result.status !== 0) {
    console.error(
      "\nkeys:pull did not finish. Create the private secrets repo and the certificates first.\n" +
        "The steps are in the README under Certificates.\n",
    );
    if (wantKeys) process.exit(result.status ?? 1);
  }
}

if (!existsSync(resolve(root, ".env"))) {
  console.error("Missing .env. Run: cp .env.example .env");
  process.exit(1);
}

if (wantBundle) run("bundle", ["install"]);
if (wantPrebuild)
  run("node", [resolve(root, "scripts/prebuild-env.mjs"), "--clean"]);

console.log("\nSetup checks passed.");
if (!wantPrebuild) console.log("Tip: bun run setup -- --prebuild");
if (!wantBundle) console.log("Tip: bun run setup -- --bundle");
console.log("Keys: bun run keys:pull | bun run keys:push");
