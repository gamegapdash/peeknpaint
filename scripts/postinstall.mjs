#!/usr/bin/env node
/**
 * Pull secrets when they are missing, then generate ios/ and android/.
 * This app cannot run in Expo Go.
 * Skip everything with SKIP_POSTINSTALL=1.
 * Skip secrets with SKIP_KEYS_PULL=1. Skip native projects with SKIP_PREBUILD=1.
 */
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

if (process.env.SKIP_POSTINSTALL === "1") {
  console.log("[postinstall] skipped (SKIP_POSTINSTALL=1)");
  process.exit(0);
}

function warnMissing(rel, hint) {
  if (!existsSync(resolve(root, rel))) {
    console.warn(`[postinstall] missing ${rel}${hint ? ` — ${hint}` : ""}`);
  }
}

function pullKeys() {
  if (process.env.SKIP_KEYS_PULL === "1") {
    console.log("[postinstall] keys:pull skipped (SKIP_KEYS_PULL=1)");
    return;
  }

  const hasLocal =
    existsSync(resolve(root, ".env")) && existsSync(resolve(root, "certs"));
  if (hasLocal && process.env.FORCE_KEYS_PULL !== "1") {
    console.log("[postinstall] local .env + certs present — skip keys:pull");
    return;
  }

  console.log("[postinstall] keys:pull…");
  const result = spawnSync("node", [resolve(root, "scripts/keys-pull.mjs")], {
    cwd: root,
    stdio: "inherit",
    env: process.env,
  });
  if (result.status !== 0) {
    console.warn(
      "[postinstall] keys:pull failed. Continue, then follow README → Certificates.",
    );
  }
}

function prebuildNative() {
  if (process.env.SKIP_PREBUILD === "1") {
    console.log("[postinstall] prebuild skipped (SKIP_PREBUILD=1)");
    return;
  }

  console.log("[postinstall] generating ios/ and android/…");
  const result = spawnSync(
    process.execPath,
    [resolve(root, "scripts/prebuild-env.mjs"), "--no-clean"],
    { cwd: root, stdio: "inherit", env: process.env },
  );
  if (result.status !== 0) {
    console.error(
      "[postinstall] native projects were not generated. Fix the error above, then run: bun run prebuild",
    );
    process.exit(result.status ?? 1);
  }
}

function patchSpeech() {
  const from = resolve(root, "patches/expo-speech/SpeechModule.kt");
  const to = resolve(
    root,
    "node_modules/expo-speech/android/src/main/java/expo/modules/speech/SpeechModule.kt",
  );
  if (!existsSync(from) || !existsSync(to)) return;
  copyFileSync(from, to);
  console.log("[postinstall] patched expo-speech so words play when media volume is 0");
}

console.log("[postinstall] PeekNPaint");
patchSpeech();
pullKeys();
warnMissing(".env", "the age key in .sops.yaml is required before keys:pull");
warnMissing("certs", "bun run keys:pull");
prebuildNative();
console.log(
  "[postinstall] done. App: bun run ios · bun run android. Store: bun run dist",
);
