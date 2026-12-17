#!/usr/bin/env node
/**
 * Decrypt secrets from the private keys repo into this project.
 *
 *   bun run keys:pull
 *   PICKANDPAINT_KEYS_REPO=git@github.com:org/peeknpaint-secrets.git bun run keys:pull
 */
import { existsSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

import {
  DEFAULT_KEYS_REPO,
  assertSopsReady,
  decryptFile,
  hasAgeIdentity,
  listKeysRepoFiles,
  makeTempDir,
  normalizeForCompare,
  plainNameOf,
  readIfExists,
  root,
  shallowClone,
  writeSecret,
} from './keys-lib.mjs';

const repoUrl = process.argv[2] || DEFAULT_KEYS_REPO;

function main() {
  assertSopsReady();
  if (!hasAgeIdentity()) {
    throw new Error(
      'no age key found. Create one with `age-keygen -o ~/.config/sops/age/keys.txt`, or reuse ~/.config/age/key.txt. The public age1… key must be listed in .sops.yaml.',
    );
  }
  console.log(`[keys:pull] ${repoUrl}`);

  const tmp = makeTempDir();
  try {
    shallowClone(repoUrl, tmp);
    const { encrypted } = listKeysRepoFiles(tmp);
    if (encrypted.length === 0) {
      console.warn('[keys:pull] keys repo has no encrypted files yet — run `bun run keys:push` after creating certs');
      return;
    }

    const summary = { updated: 0, unchanged: 0, denied: 0 };
    for (const encRel of encrypted) {
      const rel = plainNameOf(encRel);
      const res = decryptFile(resolve(tmp, encRel), encRel);
      if (!res.ok) {
        if (!res.noAccess) throw new Error(`decrypt ${encRel} failed:\n${res.error}`);
        summary.denied++;
        console.log(`  · ${rel} (no access)`);
        continue;
      }
      const dest = resolve(root, rel);
      const local = readIfExists(dest);
      if (local && normalizeForCompare(rel, local).equals(normalizeForCompare(rel, res.data))) {
        summary.unchanged++;
        continue;
      }
      writeSecret(dest, res.data);
      summary.updated++;
      console.log(`  ✔ ${rel}${local ? ' (updated)' : ''}`);
    }

    console.log(
      `[keys:pull] done — ${summary.updated} written, ${summary.unchanged} unchanged, ${summary.denied} no access`,
    );
  } finally {
    if (existsSync(tmp)) rmSync(tmp, { recursive: true, force: true });
  }
}

try {
  main();
} catch (err) {
  console.error(`[keys:pull] ${err.message || err}`);
  process.exit(1);
}
