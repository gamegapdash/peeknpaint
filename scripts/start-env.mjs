#!/usr/bin/env node
/** Load .env, then run expo start / run:ios / run:android. */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { networkInterfaces } from "node:os";
import { resolve } from "node:path";

import { loadProjectEnv, resolvePathKeys } from "./load-app-env.mjs";

const command = process.argv[2] || "start";
const passthrough = process.argv.slice(3);

const { root, env: loaded, hasEnvFile } = loadProjectEnv();
const env = resolvePathKeys(loaded, root);
const expectedPackage =
  env.EXPO_PUBLIC_PACKAGE_ID || "au.com.sourcecode.peeknpaint";

function lanIpv4() {
  const nets = networkInterfaces();
  for (const entries of Object.values(nets)) {
    for (const net of entries ?? []) {
      if (net.family !== "IPv4" && net.family !== 4) continue;
      if (net.internal) continue;
      if (net.address.startsWith("169.254.")) continue;
      return net.address;
    }
  }
  return null;
}

function ensurePackagerHostname() {
  if (env.REACT_NATIVE_PACKAGER_HOSTNAME) return;
  const wantsDevice =
    passthrough.includes("--device") ||
    passthrough.some((a) => a.startsWith("--device"));
  if (command !== "start" && !wantsDevice && command !== "android") return;
  const ip = lanIpv4();
  if (!ip) return;
  env.REACT_NATIVE_PACKAGER_HOSTNAME = ip;
  console.log(`[start-env] REACT_NATIVE_PACKAGER_HOSTNAME=${ip}`);

  const xcodeEnvLocal = resolve(root, "ios/.xcode.env.local");
  if (!existsSync(resolve(root, "ios"))) return;
  let text = existsSync(xcodeEnvLocal)
    ? readFileSync(xcodeEnvLocal, "utf8")
    : "";
  if (/^export REACT_NATIVE_PACKAGER_HOSTNAME=/m.test(text)) {
    text = text.replace(
      /^export REACT_NATIVE_PACKAGER_HOSTNAME=.*$/m,
      `export REACT_NATIVE_PACKAGER_HOSTNAME=${ip}`,
    );
  } else {
    text =
      `${text.trimEnd()}\nexport REACT_NATIVE_PACKAGER_HOSTNAME=${ip}\n`.replace(
        /^\n/,
        "",
      );
  }
  writeFileSync(xcodeEnvLocal, text.endsWith("\n") ? text : `${text}\n`);
}

function assertNativeId(platform) {
  if (platform === "ios") {
    const pbx = resolve(root, "ios/PeekNPaint.xcodeproj/project.pbxproj");
    if (!existsSync(pbx)) return;
    const text = readFileSync(pbx, "utf8");
    const match = text.match(/PRODUCT_BUNDLE_IDENTIFIER = ([^;]+);/);
    const nativeId = match?.[1]?.trim().replace(/^"(.*)"$/, "$1");
    if (nativeId && nativeId !== expectedPackage) {
      console.error(`
[start-env] Native iOS bundle is "${nativeId}", but the app expects "${expectedPackage}".

Regenerate the native project:

  bun run prebuild
`);
      process.exit(1);
    }
    return;
  }

  const gradle = resolve(root, "android/app/build.gradle");
  if (!existsSync(gradle)) return;
  const text = readFileSync(gradle, "utf8");
  const match =
    text.match(/applicationId\s+['"]([^'"]+)['"]/) ||
    text.match(/namespace\s+['"]([^'"]+)['"]/);
  const nativeId = match?.[1]?.trim();
  if (nativeId && nativeId !== expectedPackage) {
    console.error(`
[start-env] Native Android applicationId is "${nativeId}", but the app expects "${expectedPackage}".

  bun run prebuild
`);
    process.exit(1);
  }
}

ensurePackagerHostname();

if (!hasEnvFile) {
  console.warn(
    "[start-env] no .env — using app.config.ts defaults. cp .env.example .env before a store build.",
  );
}

console.log(`[start-env] expo ${command} (package=${expectedPackage})`);

const args =
  command === "start"
    ? ["expo", "start", ...passthrough]
    : command === "ios"
      ? ["expo", "run:ios", ...passthrough]
      : command === "android"
        ? ["expo", "run:android", ...passthrough]
        : null;

if (!args) {
  console.error(
    "Usage: node scripts/start-env.mjs [start|ios|android] [expo args]",
  );
  process.exit(1);
}

if (command === "ios" || command === "android") {
  assertNativeId(command);
}

const result = spawnSync("bunx", args, { cwd: root, env, stdio: "inherit" });
process.exit(result.status ?? 1);
