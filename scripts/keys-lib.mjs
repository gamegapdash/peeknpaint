/**
 * SOPS + age secrets repo.
 * Default: git@github.com:gamegapdash/peeknpaint-secrets.git
 * Override: PICKANDPAINT_KEYS_REPO
 *
 * The keys repo only holds ciphertext:
 *   .env                 → .env.sops.env
 *   certs/<file>         → certs/<file>.sops.json
 * Recipients live in `.sops.yaml` in this app repo.
 */
import { Buffer } from "node:buffer";
import { spawnSync } from "node:child_process";
import {
    chmodSync,
    existsSync,
    mkdirSync,
    mkdtempSync,
    readdirSync,
    readFileSync,
    rmSync,
    statSync,
    writeFileSync,
} from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const SOPS_CONFIG = resolve(root, ".sops.yaml");

export const DEFAULT_KEYS_REPO =
  process.env.PICKANDPAINT_KEYS_REPO ||
  "git@github.com:gamegapdash/peeknpaint-secrets.git";

export const KEYS_PATHS = ["certs", ".env"];

const SKIP_NAMES = new Set([".git", ".DS_Store", "README.md", ".gitignore"]);
const ENC_SUFFIXES = [".sops.env", ".sops.json"];

export function runGit(args, { cwd, stdio = "inherit" } = {}) {
  return spawnSync("git", args, {
    cwd,
    stdio,
    env: process.env,
    encoding: "utf8",
  });
}

export function assertGitOk(result, label) {
  if (result.status !== 0) {
    const err = (result.stderr || result.stdout || "").toString().trim();
    throw new Error(`${label} failed${err ? `: ${err}` : ""}`);
  }
}

export function makeTempDir(prefix = "peeknpaint-secrets-") {
  return mkdtempSync(join(tmpdir(), prefix));
}

function shouldSkip(name) {
  return SKIP_NAMES.has(name) || name.startsWith(".git");
}

function walkFiles(dir, base = dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    if (shouldSkip(name)) continue;
    const abs = join(dir, name);
    if (statSync(abs).isDirectory()) walkFiles(abs, base, out);
    else out.push(relative(base, abs));
  }
  return out;
}

export function listLocalSecrets(fromRoot = root) {
  const files = [];
  for (const rel of KEYS_PATHS) {
    const abs = resolve(fromRoot, rel);
    if (!existsSync(abs)) continue;
    if (statSync(abs).isDirectory()) {
      files.push(...walkFiles(abs).map((f) => join(rel, f)));
    } else {
      files.push(rel);
    }
  }
  return files;
}

export function isEncryptedName(rel) {
  return ENC_SUFFIXES.some((s) => rel.endsWith(s));
}

export function listKeysRepoFiles(keysRoot) {
  const all = walkFiles(keysRoot);
  return {
    encrypted: all.filter(isEncryptedName),
    other: all.filter((f) => !isEncryptedName(f)),
  };
}

const isDotenv = (rel) => /(^|\/)\.env(\.[^/]+)?$/.test(rel);

export function encryptedNameOf(rel) {
  return `${rel}${isDotenv(rel) ? ".sops.env" : ".sops.json"}`;
}

export function plainNameOf(encRel) {
  const suffix = ENC_SUFFIXES.find((s) => encRel.endsWith(s));
  return encRel.slice(0, -suffix.length);
}

function sopsTypes(encRel) {
  return encRel.endsWith(".sops.env")
    ? { stored: "dotenv", plain: "dotenv" }
    : { stored: "json", plain: "binary" };
}

export function normalizeForCompare(rel, buf) {
  if (!isDotenv(rel)) return buf;
  const text = buf
    .toString("utf8")
    .split(/\r?\n/)
    .filter((l) => l.trim() !== "")
    .join("\n");
  return Buffer.from(`${text}\n`);
}

function sopsEnv() {
  const env = { ...process.env };
  if (env.SOPS_AGE_KEY || env.SOPS_AGE_KEY_FILE) return env;
  const candidates = [
    join(homedir(), ".config/sops/age/keys.txt"),
    join(homedir(), "Library/Application Support/sops/age/keys.txt"),
    join(homedir(), ".config/age/key.txt"),
  ];
  const found = candidates.find((p) => existsSync(p));
  if (found) env.SOPS_AGE_KEY_FILE = found;
  return env;
}

function runSops(args, { cwd } = {}) {
  return spawnSync("sops", args, {
    cwd,
    env: sopsEnv(),
    maxBuffer: 64 * 1024 * 1024,
  });
}

export function assertSopsReady() {
  const r = spawnSync("sops", ["--help"], { stdio: "pipe" });
  if (r.error || r.status !== 0) {
    throw new Error("sops is not installed — run: brew install sops age");
  }
  if (!existsSync(SOPS_CONFIG)) {
    throw new Error(`missing ${relative(root, SOPS_CONFIG)}`);
  }
}

export function hasAgeIdentity() {
  const env = sopsEnv();
  return Boolean(env.SOPS_AGE_KEY || env.SOPS_AGE_KEY_FILE);
}

export function encryptFile(rel, plainAbs) {
  const encRel = encryptedNameOf(rel);
  const t = sopsTypes(encRel);
  const r = runSops([
    "--config",
    SOPS_CONFIG,
    "encrypt",
    "--input-type",
    t.plain,
    "--output-type",
    t.stored,
    "--filename-override",
    encRel,
    plainAbs,
  ]);
  if (r.status !== 0) {
    throw new Error(
      `sops encrypt ${rel} failed: ${r.stderr.toString().trim()}`,
    );
  }
  return r.stdout;
}

export function decryptFile(encAbs, encRel) {
  const t = sopsTypes(encRel);
  const r = runSops([
    "decrypt",
    "--input-type",
    t.stored,
    "--output-type",
    t.plain,
    encAbs,
  ]);
  if (r.status === 0) return { ok: true, data: r.stdout };
  const error = r.stderr.toString().trim();
  return {
    ok: false,
    noAccess: /Failed to get the data key/i.test(error),
    error,
  };
}

export function rekeyFile(keysRoot, encRel) {
  const { stored } = sopsTypes(encRel);
  const update = runSops(
    [
      "--config",
      SOPS_CONFIG,
      "updatekeys",
      "-y",
      "--input-type",
      stored,
      encRel,
    ],
    { cwd: keysRoot },
  );
  if (update.status !== 0) {
    return { ok: false, error: update.stderr.toString().trim() };
  }
  const rotate = runSops(
    [
      "--config",
      SOPS_CONFIG,
      "rotate",
      "-i",
      "--input-type",
      stored,
      "--output-type",
      stored,
      encRel,
    ],
    { cwd: keysRoot },
  );
  if (rotate.status !== 0) {
    return { ok: false, error: rotate.stderr.toString().trim() };
  }
  return { ok: true };
}

export function writeSecret(abs, data) {
  mkdirSync(dirname(abs), { recursive: true });
  writeFileSync(abs, data, { mode: 0o600 });
  chmodSync(abs, 0o600);
}

export function readIfExists(abs) {
  return existsSync(abs) ? readFileSync(abs) : null;
}

export function shallowClone(repoUrl, dest, branch = "main") {
  rmSync(dest, { recursive: true, force: true });
  mkdirSync(dirname(dest), { recursive: true });

  let result = runGit(
    ["clone", "--depth", "1", "--branch", branch, repoUrl, dest],
    {
      stdio: "pipe",
    },
  );

  if (result.status !== 0) {
    result = runGit(["clone", "--depth", "1", repoUrl, dest], {
      stdio: "pipe",
    });
  }

  if (result.status !== 0) {
    const err = (result.stderr || result.stdout || "").toString();
    throw new Error(
      `git clone failed for ${repoUrl}\n${err}\n` +
        "Create the private repo first, then confirm SSH (or set PICKANDPAINT_KEYS_REPO).",
    );
  }

  return dest;
}

export function commitAndPush(keysRoot, message) {
  assertGitOk(
    runGit(["add", "-A"], { cwd: keysRoot, stdio: "pipe" }),
    "git add",
  );
  const status = runGit(["status", "--porcelain"], {
    cwd: keysRoot,
    stdio: "pipe",
  });
  assertGitOk(status, "git status");
  if (!(status.stdout || "").trim()) return false;

  assertGitOk(
    runGit(
      [
        "-c",
        "user.email=keys@pickandpaint.local",
        "-c",
        "user.name=PeekNPaint Keys",
        "commit",
        "-m",
        message,
      ],
      { cwd: keysRoot, stdio: "inherit" },
    ),
    "git commit",
  );
  runGit(["branch", "-M", "main"], { cwd: keysRoot, stdio: "pipe" });
  assertGitOk(
    runGit(["push", "-u", "origin", "HEAD:main"], {
      cwd: keysRoot,
      stdio: "inherit",
    }),
    "git push",
  );
  return true;
}

export function writeKeysRepoMeta(keysRoot) {
  writeFileSync(
    resolve(keysRoot, "README.md"),
    `# peeknpaint-secrets (PRIVATE)

Signing and env secrets for PeekNPaint, encrypted with [SOPS](https://getsops.io) + [age](https://age-encryption.org).
Keep this repository private.

- \`.env.sops.env\` — dotenv, names readable, values encrypted
- \`certs/*.sops.json\` — binary files wrapped by SOPS
- Recipients live in \`.sops.yaml\` in the app repo

From the app repo:
\`\`\`bash
bun run keys:pull
bun run keys:push
bun run keys:rekey
\`\`\`
`,
  );
  writeFileSync(resolve(keysRoot, ".gitignore"), ".DS_Store\n*.log\n");
}
