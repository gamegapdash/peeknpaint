#!/usr/bin/env node
/**
 *   node scripts/run-fastlane.mjs <android|ios> [lane]
 */
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

import { loadProjectEnv, resolvePathKeys } from './load-app-env.mjs';

const platform = process.argv[2];
const lane = process.argv[3] ?? 'release';

const validLanes = {
  android: ['internal', 'build', 'apk', 'upload_internal'],
  ios: ['release', 'build', 'upload'],
};

if (!validLanes[platform]?.includes(lane)) {
  console.error(
    'Usage: node scripts/run-fastlane.mjs <android|ios> [lane]\n' +
      '  Prefer: bun run dist\n' +
      '  android lanes: internal | build | apk | upload_internal\n' +
      '  ios lanes: release | build | upload',
  );
  process.exit(1);
}

const { root, env: loaded, hasEnvFile } = loadProjectEnv();
if (!hasEnvFile) {
  console.error('Missing .env — copy .env.example and fill the certificate section in the README.');
  process.exit(1);
}

let env = resolvePathKeys(loaded, root);
env.NODE_ENV = env.NODE_ENV || 'production';

console.log(`[run-fastlane] ${platform} / ${lane}`);

const needsNativeBuild = lane !== 'upload' && lane !== 'upload_internal';

function run(command, args, cwd = root) {
  const result = spawnSync(command, args, { cwd, env, stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

function hasBundle() {
  return (
    spawnSync('bundle', ['exec', 'fastlane', '--version'], {
      cwd: root,
      env,
      stdio: 'ignore',
    }).status === 0
  );
}

if (needsNativeBuild) {
  run('node', [resolve(root, 'scripts/prebuild-env.mjs'), platform, '--clean']);
}

const useBundle = hasBundle();
run(useBundle ? 'bundle' : 'fastlane', useBundle ? ['exec', 'fastlane', platform, lane] : [platform, lane]);
