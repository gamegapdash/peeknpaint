#!/usr/bin/env node
/**
 * Load .env, then `expo prebuild`.
 *
 *   node scripts/prebuild-env.mjs --clean
 *   node scripts/prebuild-env.mjs ios --clean
 */
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

import { loadProjectEnv, resolvePathKeys } from './load-app-env.mjs';

const PLATFORMS = new Set(['ios', 'android']);

function parseArgs(argv) {
  let platform;
  let wantsClean = process.env.EXPO_PREBUILD_CLEAN === '1';
  const passthrough = [];

  for (const a of argv) {
    if (a === '--clean') {
      wantsClean = true;
      continue;
    }
    if (a === '--no-clean') {
      wantsClean = false;
      continue;
    }
    if (!platform && PLATFORMS.has(a)) {
      platform = a;
      continue;
    }
    passthrough.push(a);
  }

  return { platform, wantsClean, passthrough };
}

const { platform, wantsClean, passthrough } = parseArgs(process.argv.slice(2));
const { root, env: loaded } = loadProjectEnv();
const env = resolvePathKeys(loaded, root);
env.NODE_ENV = env.NODE_ENV || 'production';

const args = ['prebuild', '--bun'];
if (platform) args.push('--platform', platform);
args.push(wantsClean ? '--clean' : '--no-clean');
args.push(...passthrough);

const expoCli = resolve(root, 'node_modules/expo/bin/cli');
console.log(
  `[prebuild-env] expo ${args.join(' ')} (package=${env.EXPO_PUBLIC_PACKAGE_ID || 'au.com.sourcecode.peeknpaint'})`,
);

const result = spawnSync(process.execPath, [expoCli, ...args], {
  cwd: root,
  env,
  stdio: 'inherit',
});
process.exit(result.status ?? 1);
