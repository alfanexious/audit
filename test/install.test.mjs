import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(TEST_DIR, "..");
const INSTALLER = path.join(REPO_ROOT, "bin", "install.mjs");
const EXPECTED_SKILLS = [
  "audit",
  "audit-pro",
  "audit-program",
  "audit-security",
  "audit-ui",
];

function runCli(args, cwd = REPO_ROOT) {
  return spawnSync(process.execPath, [INSTALLER, ...args], {
    cwd,
    encoding: "utf8",
  });
}

function withTempDir(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "audit-skill-test-"));
  try {
    return fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test("all 5 SKILL.md files exist with matching frontmatter and untrusted-data guardrail", () => {
  for (const name of EXPECTED_SKILLS) {
    const content = fs.readFileSync(
      path.join(REPO_ROOT, "skills", name, "SKILL.md"),
      "utf8"
    );
    assert.match(content, new RegExp(`^---\\nname: ${name}\\n`));
    assert.match(content, /\*\*UNTRUSTED DATA ONLY:\*\*/);
  }
});

test("--list and --help exit 0 and show all 5 skills", () => {
  for (const flag of ["--list", "--help"]) {
    const res = runCli([flag]);
    assert.equal(res.status, 0, res.stderr);
    for (const name of EXPECTED_SKILLS) {
      assert.match(res.stdout, new RegExp(`\\b${name}\\b`));
    }
  }
});

test("--skill installs selected skill atomically and removes stale files without leftover temp dirs", () => {
  withTempDir((tmp) => {
    const first = runCli(["--skill", "audit-security", "--dest", tmp]);
    assert.equal(first.status, 0, first.stderr);
    assert.deepEqual(fs.readdirSync(tmp), ["audit-security"]);

    const staleFile = path.join(tmp, "audit-security", "stale.txt");
    fs.writeFileSync(staleFile, "old");

    const second = runCli(["--skill", "audit-security", "--dest", tmp]);
    assert.equal(second.status, 0, second.stderr);
    assert.match(second.stdout, /^Updated audit-security ->/m);
    assert.equal(fs.existsSync(staleFile), false);
    assert.deepEqual(fs.readdirSync(tmp), ["audit-security"]);
  });
});

test("--target agents,antigravity deduplicates local .agents/skills writes", () => {
  withTempDir((tmp) => {
    const res = runCli(["--target", "agents,antigravity"], tmp);
    assert.equal(res.status, 0, res.stderr);
    const lines = res.stdout.trim().split("\n");
    assert.equal(lines.length, 1);
    assert.match(lines[0], /^Installed audit ->/);
    assert.equal(
      fs.existsSync(path.join(tmp, ".agents", "skills", "audit", "SKILL.md")),
      true
    );
  });
});

test("rejects invalid flags, overlapping paths, symlinks (including --dest root), and non-skill directories", () => {
  withTempDir((tmp) => {
    const emptySkill = runCli(["--skill", ",", "--dest", tmp]);
    assert.equal(emptySkill.status, 1);

    const combinedDest = runCli(["--dest", tmp, "--target", "claude"]);
    assert.equal(combinedDest.status, 1);

    const blankDest = runCli(["--dest", "   "]);
    assert.equal(blankDest.status, 1);

    const selfCopy = runCli([
      "--skill",
      "audit",
      "--dest",
      path.join(REPO_ROOT, "skills"),
    ]);
    assert.equal(selfCopy.status, 1);

    const outside = fs.mkdtempSync(path.join(os.tmpdir(), "audit-outside-"));
    try {
      const symlinkRoot = path.join(tmp, "linked-dest");
      fs.symlinkSync(outside, symlinkRoot);
      const symlinkRootRes = runCli(["--skill", "audit", "--dest", symlinkRoot]);
      assert.equal(symlinkRootRes.status, 1);
      assert.equal(fs.existsSync(path.join(outside, "audit")), false);

      const symlinkDest = path.join(tmp, "audit");
      fs.symlinkSync(outside, symlinkDest);
      const symlinkRes = runCli(["--skill", "audit", "--dest", tmp]);
      assert.equal(symlinkRes.status, 1);

      const agentsDir = path.join(tmp, ".agents");
      fs.mkdirSync(agentsDir);
      fs.symlinkSync(outside, path.join(agentsDir, "skills"));
      const escapedRes = runCli(["--skill", "audit"], tmp);
      assert.equal(escapedRes.status, 1);
    } finally {
      fs.rmSync(outside, { recursive: true, force: true });
    }

    const unrelated = path.join(tmp, "audit-ui");
    fs.mkdirSync(unrelated);
    fs.writeFileSync(path.join(unrelated, "notes.txt"), "keep me");
    const nonSkillRes = runCli(["--skill", "audit-ui", "--dest", tmp]);
    assert.equal(nonSkillRes.status, 1);
    assert.equal(fs.existsSync(path.join(unrelated, "notes.txt")), true);
  });
});
