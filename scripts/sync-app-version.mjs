#!/usr/bin/env node
/**
 * Check the version fields a store build will bake in via app.config.ts.
 */
import { loadProjectEnv } from './load-app-env.mjs';

const { envFile, env, hasEnvFile } = loadProjectEnv();

if (!hasEnvFile) {
  console.error(`Missing ${envFile}. Copy .env.example and set APP_VERSION_NAME, APP_VERSION_CODE, APP_BUILD_NUMBER.`);
  process.exit(1);
}

const versionName = env.APP_VERSION_NAME?.trim();
const versionCode = env.APP_VERSION_CODE?.trim();
const buildNumber = env.APP_BUILD_NUMBER?.trim();

if (!versionName || !versionCode || !buildNumber) {
  console.error(`Missing APP_VERSION_NAME, APP_VERSION_CODE, or APP_BUILD_NUMBER in ${envFile}`);
  process.exit(1);
}

console.log(
  `[sync-version] ${envFile} → name=${versionName} androidCode=${versionCode} iosBuild=${buildNumber}` +
    ` · package=${env.EXPO_PUBLIC_PACKAGE_ID || 'au.com.sourcecode.peeknpaint'}`,
);
console.log('Native projects pick these up on the next expo prebuild.');
