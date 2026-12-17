#!/usr/bin/env node
/**
 * Re-encrypt every file in the keys repo for the recipients in `.sops.yaml`.
 *
 *   bun run keys:rekey
 *   bun run keys:rekey -- --dry-run
 */
import { existsSync, rmSync } from 'node:fs';

import {
  DEFAULT_KEYS_REPO,
  assertSopsReady,
  commitAndPush,
  listKeysRepoFiles,
  makeTempDir,
  rekeyFile,
  runGit,
  shallowClone,
} from './keys-lib.mjs';

const dryRun = process.argv.includes('--dry-run');

function main() {
  assertSopsReady();
  console.log(`[keys:rekey] → ${DEFAULT_KEYS_REPO}${dryRun ? ' (dry run)' : ''}`);

  const tmp = makeTempDir();
  try {
    shallowClone(DEFAULT_KEYS_REPO, tmp);
    const failed = [];
    for (const encRel of listKeysRepoFiles(tmp).encrypted) {
      const res = rekeyFile(tmp, encRel);
      if (res.ok) {
        console.log(`  ✔ ${encRel}`);
      } else {
        failed.push(encRel);
        console.log(`  ✖ ${encRel}\n    ${res.error.split('\n')[0]}`);
      }
    }

    if (dryRun) {
      const status = runGit(['status', '--short'], { cwd: tmp, stdio: 'pipe' });
      console.log(`[keys:rekey] dry run — would commit:\n${status.stdout || '  (nothing)'}`);
    } else if (commitAndPush(tmp, 'rekey to .sops.yaml recipients')) {
      console.log('[keys:rekey] done');
    }
    if (failed.length) {
      throw new Error(`${failed.length} file(s) not rekeyed — someone with access needs to run keys:rekey`);
    }
  } finally {
    if (existsSync(tmp)) rmSync(tmp, { recursive: true, force: true });
  }
}

try {
  main();
} catch (err) {
  console.error(`[keys:rekey] ${err.message || err}`);
  process.exit(1);
}
