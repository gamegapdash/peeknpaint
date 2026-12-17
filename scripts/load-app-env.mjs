import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import dotenv from 'dotenv';

/** Load the single root `.env`. Missing file is allowed for local Metro. */
export function loadProjectEnv() {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const envFile = '.env';
  const basePath = resolve(root, envFile);

  if (existsSync(basePath)) {
    dotenv.config({ path: basePath, override: false });
  }

  return {
    root,
    envFile,
    env: { ...process.env },
    hasEnvFile: existsSync(basePath),
  };
}

export function resolvePathKeys(env, root) {
  const next = { ...env };
  for (const key of [
    'APP_STORE_CONNECT_KEY_PATH',
    'GOOGLE_PLAY_SERVICE_ACCOUNT_JSON',
    'IOS_DISTRIBUTION_P12_PATH',
    'AAB_PATH',
    'IPA_PATH',
    'RELEASE_NOTES_PATH',
  ]) {
    const value = next[key];
    if (value && !value.startsWith('/')) {
      next[key] = resolve(root, value);
    }
  }
  if (!next.RELEASE_NOTES_PATH) {
    next.RELEASE_NOTES_PATH = resolve(root, 'fastlane/RELEASE_NOTES.txt');
  }
  return next;
}
