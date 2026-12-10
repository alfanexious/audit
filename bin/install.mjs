#!/usr/bin/env node

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { parseArgs as parseNodeArgs } from "node:util";

const CLI_NAME = "audit";
const PACKAGE_NAME = "@alfanexious/audit";
const PRIORITY_ORDER = ["audit", "audit-pro"];

const TARGETS = {
  agents: {
    local: path.join(".agents", "skills"),
    global: path.join(".agents", "skills"),
  },
  claude: {
    local: path.join(".claude", "skills"),
    global: path.join(".claude", "skills"),
  },
  cursor: {
    local: path.join(".cursor", "skills"),
    global: path.join(".cursor", "skills"),
  },
  antigravity: {
    local: path.join(".agents", "skills"),
    global: path.join(".gemini", "config", "skills"),
  },
  codex: {
    local: path.join(".codex", "skills"),
    global: path.join(".codex", "skills"),
  },
  copilot: {
    local: path.join(".github", "skills"),
    global: path.join(".copilot", "skills"),
  },
};

function fail(message, code = 1) {
  console.error(`Error: ${message}`);
  process.exit(code);
}

function splitValues(raw) {
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function summarizeDescription(description) {
  if (!description) return "";
  const firstClause = description.split(/(?<=\.)\s+|;\s+/)[0].trim();
  if (firstClause.length <= 90) return firstClause;
  return `${firstClause.slice(0, 87).replace(/\s+\S*$/, "")}...`;
}

function parseFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return {};
  const meta = {};
  for (const line of match[1].split(/\r?\n/)) {
    const sep = line.indexOf(":");
    if (sep === -1) continue;
    const key = line.slice(0, sep).trim();
    const val = line.slice(sep + 1).trim().replace(/^["']|["']$/g, "");
    if (key) meta[key] = val;
  }
  return meta;
}

function discoverSkills(packageRoot) {
  const skillsDir = path.join(packageRoot, "skills");
  if (!fs.existsSync(skillsDir)) {
    fail(`Skills directory not found at ${skillsDir}`);
  }

  const skills = [];
  for (const entry of fs.readdirSync(skillsDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const skillFile = path.join(skillsDir, entry.name, "SKILL.md");
    if (!fs.existsSync(skillFile)) continue;
    const meta = parseFrontmatter(fs.readFileSync(skillFile, "utf8"));
    const name = meta.name || entry.name;
    skills.push({
      name,
      dirName: entry.name,
      summary: summarizeDescription(meta.description),
    });
  }

  if (skills.length === 0) {
    fail(`No skills found in ${skillsDir}`);
  }

  skills.sort((a, b) => {
    const ai = PRIORITY_ORDER.indexOf(a.name);
    const bi = PRIORITY_ORDER.indexOf(b.name);
    if (ai !== -1 || bi !== -1) {
      if (ai === -1) return 1;
      if (bi === -1) return -1;
      return ai - bi;
    }
    return a.name.localeCompare(b.name);
  });

  return skills;
}

function isSameOrInside(child, parent) {
  const rel = path.relative(parent, child);
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
}

function resolveWithExistingAncestor(targetPath) {
  let probe = path.resolve(targetPath);
  const trailing = [];
  while (!fs.existsSync(probe)) {
    const parent = path.dirname(probe);
    if (parent === probe) break;
    trailing.unshift(path.basename(probe));
    probe = parent;
  }
  const realBase = fs.existsSync(probe) ? fs.realpathSync(probe) : probe;
  return path.join(realBase, ...trailing);
}

function printSkillList(skills) {
  console.log("Available skills:\n");
  skills.forEach((skill, index) => {
    console.log(`  ${index + 1}. ${skill.name}`);
    console.log(`     ${skill.summary}`);
  });
}

function printHelp(skills) {
  const skillNames = skills.map((s) => s.name);
  const targetNames = Object.keys(TARGETS).join(", ");
  const skillLines = skills.map(
    (s) => `  ${s.name.padEnd(16)}${s.summary}`
  ).join("\n");
  const targetLines = Object.entries(TARGETS)
    .map(
      ([name, paths]) =>
        `  ${name.padEnd(13)}${paths.local.padEnd(27)}~/${paths.global}`
    )
    .join("\n");

  console.log(`Usage: ${CLI_NAME} [options]

Install one or more auditor skills into AI agent skill directories.

Options:
  -s, --skill <name>    Skill(s) to install: ${skillNames.join(", ")}, or "all"
                        (comma-separated or repeatable; prompts in TTY if omitted,
                        defaults to "${CLI_NAME}" in non-interactive shells)
  -l, --list            List available skills and exit
  -t, --target <name>   Target agent(s): ${targetNames}, or "all"
                        (comma-separated or repeatable; default: "agents")
  -g, --global          Install under your home directory instead of cwd
  -d, --dest <path>     Install into a custom skills root directory
                        (installs to <path>/<skill-name>; cannot combine with -t/-g)
  -h, --help            Show this help message and exit

Skills:
${skillLines}

Targets (project-local / --global):
${targetLines}

Examples:
  npx ${PACKAGE_NAME} --list
  npx ${PACKAGE_NAME} --skill audit-program
  npx ${PACKAGE_NAME} --skill audit-security,audit-ui --global
  npx ${PACKAGE_NAME} --skill all --target claude,cursor
  npx ${PACKAGE_NAME} --dest ./custom-skills --skill audit-ui
`);
}

function parseCliArgs(argv) {
  let parsed;
  try {
    parsed = parseNodeArgs({
      args: argv,
      strict: true,
      allowPositionals: false,
      options: {
        skill: { type: "string", short: "s", multiple: true },
        target: { type: "string", short: "t", multiple: true },
        dest: { type: "string", short: "d", multiple: true },
        global: { type: "boolean", short: "g", default: false },
        list: { type: "boolean", short: "l", default: false },
        help: { type: "boolean", short: "h", default: false },
      },
    });
  } catch (err) {
    fail(`${err.message}. Run with --help for usage.`);
  }

  const { values } = parsed;
  if (values.help || values.list) {
    return {
      selectedSkills: [],
      selectedTargets: [],
      isGlobal: false,
      customDest: null,
      list: values.list,
      help: values.help,
    };
  }

  const selectedSkills = [];
  if (values.skill !== undefined) {
    for (const raw of values.skill) {
      selectedSkills.push(...splitValues(raw));
    }
    if (selectedSkills.length === 0) {
      fail("Missing non-empty value for --skill.");
    }
  }

  const selectedTargets = [];
  if (values.target !== undefined) {
    for (const raw of values.target) {
      selectedTargets.push(...splitValues(raw));
    }
    if (selectedTargets.length === 0) {
      fail("Missing non-empty value for --target.");
    }
  }

  let customDest = null;
  if (values.dest !== undefined) {
    if (values.dest.length > 1) {
      fail("--dest may only be specified once.");
    }
    const trimmedDest = values.dest[0].trim();
    if (!trimmedDest) {
      fail("--dest cannot be empty.");
    }
    if (values.target !== undefined || values.global) {
      fail("--dest cannot be combined with --target or --global.");
    }
    customDest = trimmedDest;
  }

  return {
    selectedSkills,
    selectedTargets,
    isGlobal: values.global,
    customDest,
    list: false,
    help: false,
  };
}

function expandAndValidateSkills(rawSkills, skillNames) {
  const expanded = [];
  for (const token of rawSkills) {
    if (token === "all") {
      expanded.push(...skillNames);
    } else if (skillNames.includes(token)) {
      expanded.push(token);
    } else {
      fail(
        `Unknown skill "${token}". Valid skills: ${skillNames.join(", ")}, all`
      );
    }
  }
  return [...new Set(expanded)];
}

async function promptForSkills(skills, targetEntries) {
  const skillNames = skills.map((s) => s.name);
  const targetSummary = targetEntries.map((entry) => entry.root).join(", ");
  console.log(`Target directory: ${targetSummary}\n`);
  console.log("Select which skill(s) to install:\n");
  skills.forEach((skill, index) => {
    console.log(`  ${index + 1}. ${skill.name} — ${skill.summary}`);
  });
  console.log(`  ${skills.length + 1}. all — Install all ${skills.length} skills`);
  console.log("  q. cancel\n");

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    const answer = await rl.question(
      "Enter choice(s) (comma/space-separated numbers or names, default 1): "
    );
    const trimmed = answer.trim();
    if (!trimmed) {
      return [skills[0].name];
    }

    const tokens = trimmed
      .split(/[\s,]+/)
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean);

    if (tokens.includes("q") || tokens.includes("quit")) {
      console.log("Cancelled.");
      process.exit(0);
    }

    const mapped = [];
    for (const token of tokens) {
      if (token === String(skills.length + 1) || token === "all") {
        mapped.push("all");
        continue;
      }
      const num = Number(token);
      if (Number.isInteger(num) && num >= 1 && num <= skills.length) {
        mapped.push(skills[num - 1].name);
        continue;
      }
      if (skillNames.includes(token)) {
        mapped.push(token);
        continue;
      }
      fail(
        `Invalid selection "${token}". Choose 1-${skills.length + 1}, "q", or a valid skill name: ${skillNames.join(", ")}, all`
      );
    }

    return expandAndValidateSkills(mapped, skillNames);
  } catch (err) {
    if (
      err?.name === "AbortError" ||
      err?.code === "ABORT_ERR" ||
      err?.code === "ERR_USE_AFTER_CLOSE"
    ) {
      console.log("\nCancelled.");
      process.exit(130);
    }
    throw err;
  } finally {
    rl.close();
  }
}

async function resolveSkills(selectedSkills, skills, targetEntries) {
  const skillNames = skills.map((s) => s.name);
  if (selectedSkills.length > 0) {
    return expandAndValidateSkills(selectedSkills, skillNames);
  }

  if (process.stdin.isTTY && process.stdout.isTTY) {
    return promptForSkills(skills, targetEntries);
  }

  return [skills[0].name];
}

function resolveTargetEntries({ selectedTargets, isGlobal, customDest }) {
  if (customDest !== null) {
    return [{ root: path.resolve(customDest), baseDir: null }];
  }

  const rawTargets = selectedTargets.length > 0 ? selectedTargets : ["agents"];
  const expanded = [];
  for (const name of rawTargets) {
    if (name === "all") {
      expanded.push(...Object.keys(TARGETS));
    } else if (Object.hasOwn(TARGETS, name)) {
      expanded.push(name);
    } else {
      fail(
        `Unknown target "${name}". Valid targets: ${Object.keys(TARGETS).join(", ")}, all`
      );
    }
  }

  const baseDir = isGlobal ? os.homedir() : process.cwd();
  const seenRoots = new Set();
  const entries = [];
  for (const name of expanded) {
    const rel = isGlobal ? TARGETS[name].global : TARGETS[name].local;
    const root = path.resolve(baseDir, rel);
    if (!seenRoots.has(root)) {
      seenRoots.add(root);
      entries.push({ root, baseDir });
    }
  }
  return entries;
}

function assertSafeDestination(skillSourceDir, dest, root, baseDir) {
  if (baseDir === null) {
    try {
      const rootStat = fs.lstatSync(root);
      if (rootStat.isSymbolicLink()) {
        fail(`Refusing to install into symlinked --dest directory: ${root}`);
      }
    } catch (err) {
      if (err.code !== "ENOENT") {
        fail(`Cannot inspect destination ${root}: ${err.message}`);
      }
    }
  }

  let existingStat = null;
  try {
    existingStat = fs.lstatSync(dest);
  } catch (err) {
    if (err.code !== "ENOENT") {
      fail(`Cannot inspect destination ${dest}: ${err.message}`);
    }
  }

  if (existingStat) {
    if (existingStat.isSymbolicLink()) {
      fail(`Refusing to overwrite symlink at destination: ${dest}`);
    }
    if (
      !existingStat.isDirectory() ||
      !fs.existsSync(path.join(dest, "SKILL.md"))
    ) {
      fail(
        `Refusing to overwrite non-skill path at destination: ${dest}`
      );
    }
  }

  const realDest = resolveWithExistingAncestor(dest);
  if (baseDir !== null) {
    const realBase = fs.realpathSync(baseDir);
    if (!isSameOrInside(realDest, realBase)) {
      fail(
        `Refusing to install outside target root (${baseDir}) via symlink: ${dest}`
      );
    }
  }

  const realSrc = fs.realpathSync(skillSourceDir);
  if (isSameOrInside(realDest, realSrc) || isSameOrInside(realSrc, realDest)) {
    fail(
      `Refusing to copy over overlapping source and destination paths: ${dest}`
    );
  }

  return existingStat !== null;
}

function installSkill(skillName, skillSourceDir, { root, baseDir }) {
  const dest = path.join(root, skillName);
  const existed = assertSafeDestination(skillSourceDir, dest, root, baseDir);
  let staging = null;

  try {
    fs.mkdirSync(root, { recursive: true });
    staging = fs.mkdtempSync(path.join(root, `.tmp-${skillName}-`));
    fs.cpSync(skillSourceDir, staging, { recursive: true });

    if (existed) {
      const backup = path.join(
        root,
        `.bak-${skillName}-${process.pid}-${Date.now()}`
      );
      fs.renameSync(dest, backup);
      try {
        fs.renameSync(staging, dest);
      } catch (err) {
        try {
          fs.renameSync(backup, dest);
        } catch {}
        throw err;
      }
      fs.rmSync(backup, { recursive: true, force: true });
    } else {
      fs.renameSync(staging, dest);
    }
    staging = null;
  } catch (err) {
    if (staging) {
      try {
        fs.rmSync(staging, { recursive: true, force: true });
      } catch {}
    }
    fail(`Failed to install ${skillName} to ${dest}: ${err.message}`);
  }

  console.log(`${existed ? "Updated" : "Installed"} ${skillName} -> ${dest}`);
}

async function main() {
  const currentFile = fileURLToPath(import.meta.url);
  const packageRoot = path.resolve(path.dirname(currentFile), "..");
  const skills = discoverSkills(packageRoot);
  const args = parseCliArgs(process.argv.slice(2));

  if (args.help) {
    printHelp(skills);
    process.exit(0);
  }

  if (args.list) {
    printSkillList(skills);
    process.exit(0);
  }

  const targetEntries = resolveTargetEntries(args);
  const skillsToInstall = await resolveSkills(
    args.selectedSkills,
    skills,
    targetEntries
  );
  const skillMap = new Map(skills.map((s) => [s.name, s]));

  for (const skillName of skillsToInstall) {
    const skill = skillMap.get(skillName);
    const skillSourceDir = path.join(packageRoot, "skills", skill.dirName);
    for (const entry of targetEntries) {
      installSkill(skillName, skillSourceDir, entry);
    }
  }
}

await main();
