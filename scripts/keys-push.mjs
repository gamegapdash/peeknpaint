#!/usr/bin/env node
/**
 * Encrypt local .env + certs/ and push them to the private keys repo.
 *
 *   bun run keys:push
 *   bun run keys:push -- "rotate ASC API key"
 *   bun run keys:push -- --dry-run
 */
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

import {
  DEFAULT_KEYS_REPO,
  assertGitOk,
  assertSopsReady,
  commitAndPush,
  decryptFile,
  encryptFile,
  encryptedNameOf,
  listKeysRepoFiles,
  listLocalSecrets,
  makeTempDir,
  normalizeForCompare,
  readIfExists,
  root,
  runGit,
  shallowClone,
  writeKeysRepoMeta,
  writeSecret,
} from './keys-lib.mjs';

const repoUrl = DEFAULT_KEYS_REPO;
const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const messageArg = args.filter((a) => a !== '--dry-run').join(' ').trim();

function prepareKeysWorkdir(tmp) {
  try {
    shallowClone(repoUrl, tmp);
    return;
  } catch (err) {
    console.warn(`[keys:push] clone failed — init fresh workdir\n  ${err.message}`);
  }

  rmSync(tmp, { recursive: true, force: true });
  mkdirSync(tmp, { recursive: true });
  assertGitOk(runGit(['init', '-b', 'main'], { cwd: tmp, stdio: 'pipe' }), 'git init');
  assertGitOk(runGit(['remote', 'add', 'origin', repoUrl], { cwd: tmp, stdio: 'pipe' }), 'git remote add');
}

function main() {
  assertSopsReady();
  console.log(`[keys:push] → ${repoUrl}${dryRun ? ' (dry run)' : ''}`);

  const tmp = makeTempDir();
  try {
    prepareKeysWorkdir(tmp);

    const local = listLocalSecrets(root);
    if (local.length === 0) {
      throw new Error('Nothing to push — create .env and certs/ first (see README)');
    }

    for (const rel of local) {
      const encRel = encryptedNameOf(rel);
      const encAbs = resolve(tmp, encRel);
      const plain = readIfExists(resolve(root, rel));

      if (existsSync(encAbs)) {
        const current = decryptFile(encAbs, encRel);
        if (!current.ok) {
          if (!current.noAccess) throw new Error(`decrypt ${encRel} failed:\n${current.error}`);
          console.log(`  · ${rel} (no access — left as is)`);
          continue;
        }
        if (normalizeForCompare(rel, current.data).equals(normalizeForCompare(rel, plain))) {
          continue;
        }
      }

      writeSecret(encAbs, encryptFile(rel, resolve(root, rel)));
      console.log(`  ✔ ${rel} → ${encRel}`);
    }

    for (const rel of listKeysRepoFiles(tmp).other) {
      rmSync(resolve(tmp, rel));
      console.log(`  ✖ removed plaintext ${rel}`);
    }

    writeKeysRepoMeta(tmp);

    if (dryRun) {
      const status = runGit(['status', '--short'], { cwd: tmp, stdio: 'pipe' });
      console.log(`[keys:push] dry run — would commit:\n${status.stdout || '  (nothing)'}`);
      return;
    }

    const msg =
      messageArg || `update keys ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`;
    if (!commitAndPush(tmp, msg)) {
      console.log('[keys:push] no changes — keys repo already up to date');
      return;
    }
    console.log('[keys:push] done');
  } finally {
    if (existsSync(tmp)) rmSync(tmp, { recursive: true, force: true });
  }
}

try {
  main();
} catch (err) {
  console.error(`[keys:push] ${err.message || err}`);
  console.error(
    '\nFix access, then retry:\n' +
      '  • sops/age: brew install sops age\n' +
      '  • Create the private repo and add your SSH key, or\n' +
      '    PICKANDPAINT_KEYS_REPO=git@github.com:ORG/peeknpaint-secrets.git bun run keys:push\n',
  );
  process.exit(1);
}
