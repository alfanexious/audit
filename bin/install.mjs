#!/usr/bin/env node

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SKILL_NAME = "program-security-ui-auditor";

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

function printHelp() {
  const targetNames = Object.keys(TARGETS).join(", ");
  console.log(`Usage: ${SKILL_NAME} [options]

Install the ${SKILL_NAME} skill into one or more AI agent skill directories.

Options:
  -t, --target <name>   Target agent(s): ${targetNames}, or "all"
                        (comma-separated or repeatable; default: "agents")
  -g, --global          Install under your home directory instead of cwd
  -d, --dest <path>     Install into a custom skills root directory
                        (installs to <path>/${SKILL_NAME})
  -h, --help            Show this help message and exit

Targets (project-local / --global):
  agents       .agents/skills              ~/.agents/skills
  claude       .claude/skills              ~/.claude/skills
  cursor       .cursor/skills              ~/.cursor/skills
  antigravity  .gemini/antigravity/skills  ~/.gemini/antigravity/skills
  codex        .codex/skills               ~/.codex/skills
  copilot      .github/skills              ~/.copilot/skills

Examples:
  npx ${SKILL_NAME}
  npx ${SKILL_NAME} --global
  npx ${SKILL_NAME} --target claude,cursor
  npx ${SKILL_NAME} --target all --global
  npx ${SKILL_NAME} --dest ./custom-skills
`);
}

function fail(message) {
  console.error(`Error: ${message}`);
  process.exit(1);
}

function parseArgs(argv) {
  const selectedTargets = [];
  let isGlobal = false;
  let customDest = null;
  let help = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];

    if (arg === "-h" || arg === "--help") {
      help = true;
      continue;
    }

    if (arg === "-g" || arg === "--global") {
      isGlobal = true;
      continue;
    }

    if (arg === "-t" || arg === "--target") {
      const value = argv[i + 1];
      if (!value || value.startsWith("-")) {
        fail(`Missing value for ${arg}`);
      }
      i += 1;
      for (const item of value.split(",")) {
        const trimmed = item.trim();
        if (trimmed) selectedTargets.push(trimmed);
      }
      continue;
    }

    if (arg.startsWith("--target=")) {
      const value = arg.slice("--target=".length);
      if (!value) {
        fail("Missing value for --target");
      }
      for (const item of value.split(",")) {
        const trimmed = item.trim();
        if (trimmed) selectedTargets.push(trimmed);
      }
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

  return { selectedTargets, isGlobal, customDest, help };
}

function resolveDestinations({ selectedTargets, isGlobal, customDest }) {
  if (customDest !== null) {
    return [path.resolve(customDest, SKILL_NAME)];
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
    return path.resolve(baseDir, rel, SKILL_NAME);
  });
}

function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.help) {
    printHelp();
    process.exit(0);
  }

  const currentFile = fileURLToPath(import.meta.url);
  const packageRoot = path.resolve(path.dirname(currentFile), "..");
  const skillSourceDir = path.join(packageRoot, "skills", SKILL_NAME);

  if (!fs.existsSync(path.join(skillSourceDir, "SKILL.md"))) {
    fail(`Skill source not found at ${skillSourceDir}`);
  }

  const destinations = resolveDestinations(args);
  for (const dest of destinations) {
    const existed = fs.existsSync(dest);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.cpSync(skillSourceDir, dest, { recursive: true, force: true });
    console.log(`${existed ? "Updated" : "Installed"} ${SKILL_NAME} -> ${dest}`);
  }
}

main();
