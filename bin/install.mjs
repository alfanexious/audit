#!/usr/bin/env node

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline/promises";
import { fileURLToPath } from "node:url";

const CLI_NAME = "audit";

const SKILLS = [
  {
    name: "audit",
    summary: "Full audit (Software, Security & UI/UX)",
  },
  {
    name: "audit-program",
    summary:
      "Software program analysis only (Logic, State, Architecture & Performance)",
  },
  {
    name: "audit-security",
    summary:
      "Security audit only (Auth, Input/Data Flow & Business Logic Abuse)",
  },
  {
    name: "audit-ui",
    summary:
      "UI/UX audit only (Interface States, Accessibility & UI Data Integrity)",
  },
];

const SKILL_NAMES = SKILLS.map((s) => s.name);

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
    local: path.join(".gemini", "antigravity", "skills"),
    global: path.join(".gemini", "antigravity", "skills"),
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

function printSkillList() {
  console.log("Available skills:\n");
  SKILLS.forEach((skill, index) => {
    console.log(`  ${index + 1}. ${skill.name}`);
    console.log(`     ${skill.summary}`);
  });
}

function printHelp() {
  const targetNames = Object.keys(TARGETS).join(", ");
  console.log(`Usage: ${CLI_NAME} [options]

Install one or more auditor skills into AI agent skill directories.

Options:
  -s, --skill <name>    Skill(s) to install: ${SKILL_NAMES.join(", ")}, or "all"
                        (comma-separated or repeatable; prompts in TTY if omitted,
                        defaults to "${CLI_NAME}" in non-interactive shells)
  -l, --list            List available skills and exit
  -t, --target <name>   Target agent(s): ${targetNames}, or "all"
                        (comma-separated or repeatable; default: "agents")
  -g, --global          Install under your home directory instead of cwd
  -d, --dest <path>     Install into a custom skills root directory
                        (installs to <path>/<skill-name>)
  -h, --help            Show this help message and exit

Skills:
  audit           Full audit (Software, Security & UI/UX)
  audit-program   Software program analysis only
  audit-security  Security audit only
  audit-ui        UI/UX audit only

Targets (project-local / --global):
  agents       .agents/skills              ~/.agents/skills
  claude       .claude/skills              ~/.claude/skills
  cursor       .cursor/skills              ~/.cursor/skills
  antigravity  .gemini/antigravity/skills  ~/.gemini/antigravity/skills
  codex        .codex/skills               ~/.codex/skills
  copilot      .github/skills              ~/.copilot/skills

Examples:
  npx ${CLI_NAME} --list
  npx ${CLI_NAME} --skill audit-program
  npx ${CLI_NAME} --skill audit-security,audit-ui --global
  npx ${CLI_NAME} --skill all --target claude,cursor
  npx ${CLI_NAME} --dest ./custom-skills --skill audit-ui
`);
}

function fail(message) {
  console.error(`Error: ${message}`);
  process.exit(1);
}

function splitValues(raw) {
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseArgs(argv) {
  const selectedSkills = [];
  const selectedTargets = [];
  let isGlobal = false;
  let customDest = null;
  let list = false;
  let help = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];

    if (arg === "-h" || arg === "--help") {
      help = true;
      continue;
    }

    if (arg === "-l" || arg === "--list") {
      list = true;
      continue;
    }

    if (arg === "-g" || arg === "--global") {
      isGlobal = true;
      continue;
    }

    if (arg === "-s" || arg === "--skill") {
      const value = argv[i + 1];
      if (!value || value.startsWith("-")) {
        fail(`Missing value for ${arg}`);
      }
      i += 1;
      selectedSkills.push(...splitValues(value));
      continue;
    }

    if (arg.startsWith("--skill=")) {
      const value = arg.slice("--skill=".length);
      if (!value) {
        fail("Missing value for --skill");
      }
      selectedSkills.push(...splitValues(value));
      continue;
    }

    if (arg === "-t" || arg === "--target") {
      const value = argv[i + 1];
      if (!value || value.startsWith("-")) {
        fail(`Missing value for ${arg}`);
      }
      i += 1;
      selectedTargets.push(...splitValues(value));
      continue;
    }

    if (arg.startsWith("--target=")) {
      const value = arg.slice("--target=".length);
      if (!value) {
        fail("Missing value for --target");
      }
      selectedTargets.push(...splitValues(value));
      continue;
    }

    if (arg === "-d" || arg === "--dest") {
      const value = argv[i + 1];
      if (!value || value.startsWith("-")) {
        fail(`Missing value for ${arg}`);
      }
      i += 1;
      customDest = value;
      continue;
    }

    if (arg.startsWith("--dest=")) {
      const value = arg.slice("--dest=".length);
      if (!value) {
        fail("Missing value for --dest");
      }
      customDest = value;
      continue;
    }

    fail(`Unknown option: ${arg}. Run with --help for usage.`);
  }

  return { selectedSkills, selectedTargets, isGlobal, customDest, list, help };
}

function expandAndValidateSkills(rawSkills) {
  const expanded = [];
  for (const token of rawSkills) {
    if (token === "all") {
      expanded.push(...SKILL_NAMES);
    } else if (SKILL_NAMES.includes(token)) {
      expanded.push(token);
    } else {
      fail(
        `Unknown skill "${token}". Valid skills: ${SKILL_NAMES.join(", ")}, all`
      );
    }
  }
  return [...new Set(expanded)];
}

async function promptForSkills() {
  console.log("Select which skill(s) to install:\n");
  SKILLS.forEach((skill, index) => {
    console.log(`  ${index + 1}. ${skill.name} — ${skill.summary}`);
  });
  console.log(`  ${SKILLS.length + 1}. all — Install all 4 skills\n`);

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    const answer = await rl.question(
      `Enter choice(s) (comma-separated numbers or names, default 1): `
    );
    const trimmed = answer.trim();
    if (!trimmed) {
      return [SKILLS[0].name];
    }

    const tokens = splitValues(trimmed);
    const mapped = [];
    for (const token of tokens) {
      if (token === String(SKILLS.length + 1) || token === "all") {
        mapped.push("all");
        continue;
      }
      const num = Number(token);
      if (Number.isInteger(num) && num >= 1 && num <= SKILLS.length) {
        mapped.push(SKILLS[num - 1].name);
        continue;
      }
      if (SKILL_NAMES.includes(token)) {
        mapped.push(token);
        continue;
      }
      fail(
        `Invalid selection "${token}". Choose 1-${SKILLS.length + 1} or a valid skill name: ${SKILL_NAMES.join(", ")}, all`
      );
    }

    return expandAndValidateSkills(mapped);
  } finally {
    rl.close();
  }
}

async function resolveSkills(selectedSkills) {
  if (selectedSkills.length > 0) {
    return expandAndValidateSkills(selectedSkills);
  }

  if (process.stdin.isTTY && process.stdout.isTTY) {
    return promptForSkills();
  }

  return [SKILLS[0].name];
}

function resolveTargetRoots({ selectedTargets, isGlobal, customDest }) {
  if (customDest !== null) {
    return [path.resolve(customDest)];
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

  const uniqueTargets = [...new Set(expanded)];
  const baseDir = isGlobal ? os.homedir() : process.cwd();
  return uniqueTargets.map((name) => {
    const rel = isGlobal ? TARGETS[name].global : TARGETS[name].local;
    return path.resolve(baseDir, rel);
  });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.help) {
    printHelp();
    process.exit(0);
  }

  if (args.list) {
    printSkillList();
    process.exit(0);
  }

  const currentFile = fileURLToPath(import.meta.url);
  const packageRoot = path.resolve(path.dirname(currentFile), "..");
  const skillsToInstall = await resolveSkills(args.selectedSkills);
  const targetRoots = resolveTargetRoots(args);

  for (const skillName of skillsToInstall) {
    const skillSourceDir = path.join(packageRoot, "skills", skillName);
    if (!fs.existsSync(path.join(skillSourceDir, "SKILL.md"))) {
      fail(`Skill source not found at ${skillSourceDir}`);
    }

    for (const root of targetRoots) {
      const dest = path.join(root, skillName);
      const existed = fs.existsSync(dest);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.cpSync(skillSourceDir, dest, { recursive: true, force: true });
      console.log(`${existed ? "Updated" : "Installed"} ${skillName} -> ${dest}`);
    }
  }
}

await main();
