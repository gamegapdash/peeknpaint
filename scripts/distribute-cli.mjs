#!/usr/bin/env node
/**
 * Interactive store build.
 *
 *   bun run dist
 *   bun run dist -- ios release
 *   bun run dist -- android internal
 */
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

import { select } from "@inquirer/prompts";

import { loadProjectEnv, resolvePathKeys } from "./load-app-env.mjs";

const COLORS = {
  cyan: (s) => `\x1b[36m${s}\x1b[0m`,
  green: (s) => `\x1b[32m${s}\x1b[0m`,
  magenta: (s) => `\x1b[35m${s}\x1b[0m`,
  red: (s) => `\x1b[31m${s}\x1b[0m`,
};

const PLATFORMS = ["ios", "android"];
const ACTIONS = {
  ios: [
    { value: "release", name: "release — archive + TestFlight" },
    { value: "build", name: "build — IPA only" },
    { value: "upload", name: "upload — existing IPA to TestFlight" },
  ],
  android: [
    {
      value: "release",
      name: "release — APK + Firebase App Distribution",
    },
    { value: "internal", name: "internal — AAB + Play internal testing" },
    { value: "build", name: "build — AAB only" },
    { value: "apk", name: "apk — release APK only" },
    {
      value: "upload_internal",
      name: "upload_internal — existing AAB to Play",
    },
  ],
};

function hasBundle(cwd, env) {
  return (
    spawnSync("bundle", ["exec", "fastlane", "--version"], {
      cwd,
      env,
      stdio: "ignore",
    }).status === 0
  );
}

function run(command, args, { cwd, env }) {
  console.log(COLORS.cyan(`\n→ ${[command, ...args].join(" ")}\n`));
  const result = spawnSync(command, args, { cwd, env, stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

async function main() {
  console.log(COLORS.magenta("\nPeekNPaint distribute\n"));

  let platform = process.argv[2];
  let action = process.argv[3];

  if (!PLATFORMS.includes(platform)) {
    platform = await select({
      message: "Select platform",
      choices: PLATFORMS.map((value) => ({ value, name: value })),
    });
  }

  const actionChoices = ACTIONS[platform];
  if (!actionChoices.some((c) => c.value === action)) {
    action = await select({
      message: "Select action",
      choices: actionChoices,
    });
  }

  const { root, env: loaded, hasEnvFile } = loadProjectEnv();
  if (!hasEnvFile) {
    throw new Error(
      "Missing .env — copy .env.example and follow the Certificates section in the README.",
    );
  }
  const env = resolvePathKeys(loaded, root);
  env.NODE_ENV = env.NODE_ENV || "production";

  console.log(
    COLORS.cyan(
      `📦 ${env.EXPO_PUBLIC_PACKAGE_ID || "au.com.sourcecode.peeknpaint"}`,
    ),
  );
  console.log(COLORS.cyan(`📱 ${platform} / ${action}\n`));

  const needsNativeBuild = action !== "upload" && action !== "upload_internal";
  if (needsNativeBuild) {
    run("node", [resolve(root, "scripts/sync-app-version.mjs")], {
      cwd: root,
      env,
    });
    run(
      "node",
      [resolve(root, "scripts/prebuild-env.mjs"), platform, "--clean"],
      { cwd: root, env },
    );
  }

  const useBundle = hasBundle(root, env);
  if (useBundle) {
    run("bundle", ["exec", "fastlane", platform, action], { cwd: root, env });
  } else {
    console.log(
      COLORS.cyan(
        "bundle exec fastlane is unavailable — using fastlane on PATH",
      ),
    );
    run("fastlane", [platform, action], { cwd: root, env });
  }

  console.log(COLORS.green("\nDone.\n"));
}

main().catch((err) => {
  console.error(COLORS.red(err?.message || String(err)));
  process.exit(1);
});
