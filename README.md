# audit

An exhaustive, zero-miss software, security, and UI/UX critique skill suite for AI coding agents. Default skills (`audit`, `audit-program`, `audit-security`, `audit-ui`) return **short, plain-English** findings you can scan in seconds; choose **`audit-pro`** when you want a **deep, detailed professional report**—all strictly text-based without writing code.

## Available Skills

| Skill | Style & Scope | Focus Areas |
| :--- | :--- | :--- |
| `audit` | **Short Full Audit** | Logic & state, defensive security, UI/UX resilience, and performance (plain English) |
| `audit-pro` | **Deep Professional Full Audit** | Exhaustive 4-pass report with step-by-step scenarios, remediations & blind spots |
| `audit-program` | **Short Program Only** | State machines, concurrency, edge cases, bottlenecks & maintainability |
| `audit-security` | **Short Security Only** | Auth/IDOR, tenant isolation, input/data flows & business logic abuse |
| `audit-ui` | **Short UI/UX Only** | Missing states, accessibility, keyboard/focus flows & UI data integrity |

## Structure

```text
audit/
├── package.json
├── README.md
├── bin/
│   └── install.mjs
├── skills/
│   ├── audit/
│   │   └── SKILL.md
│   ├── audit-pro/
│   │   └── SKILL.md
│   ├── audit-program/
│   │   └── SKILL.md
│   ├── audit-security/
│   │   └── SKILL.md
│   └── audit-ui/
│       └── SKILL.md
└── test/
    └── install.test.mjs
```

## Installation

### Option 1: `npx skills add` (Agent Skills CLI)

Interactive selection (prompts you to pick one or more skills from the suite):

```bash
npx skills add ./audit
# Or from GitHub:
npx skills add alfanexious/Software-program-security-ui-auditor-Skill
```

Install a specific skill directly:

```bash
# Short full audit (Software + Security + UI/UX)
npx skills add ./audit --skill audit

# Deep professional full audit
npx skills add ./audit --skill audit-pro

# Software program analysis only
npx skills add ./audit --skill audit-program

# Security audit only
npx skills add ./audit --skill audit-security

# UI/UX audit only
npx skills add ./audit --skill audit-ui
```

Install all 5 skills at once (add `-g` to install globally):

```bash
npx skills add ./audit --all
```

### Option 2: Direct `npx` Installer

List available skills:

```bash
npx --package=./audit audit --list
```

Run interactively in a terminal (prompts you to select `1`–`5` or `all`):

```bash
npx --package=./audit audit
```

Install a specific skill, multiple skills, or all skills non-interactively:

```bash
# Deep professional full audit
npx --package=./audit audit --skill audit-pro

# Software program analysis only
npx --package=./audit audit --skill audit-program

# Security only
npx --package=./audit audit --skill audit-security

# UI/UX only
npx --package=./audit audit --skill audit-ui

# Multiple skills or all skills
npx --package=./audit audit --skill audit-program,audit-security
npx --package=./audit audit --skill all
```

From GitHub, or from npm once published:

```bash
npx github:alfanexious/Software-program-security-ui-auditor-Skill --skill audit-pro
npx @alfanexious/audit --skill audit-program
```

#### Installer Options

- `--skill <name>`, `-s <name>`: Skill(s) to install (`audit`, `audit-pro`, `audit-program`, `audit-security`, `audit-ui`, or `all`). Supports comma-separated or repeated flags. Prompts in an interactive terminal if omitted; defaults to `audit` in non-TTY environments.
- `--list`, `-l`: Print the list of available skills and exit.
- `--global`, `-g`: Install under your home directory (`~`) instead of the current project directory.
- `--target <name>`, `-t <name>`: Target specific agent directories (`agents`, `claude`, `cursor`, `antigravity`, `codex`, `copilot`, or `all`). Supports comma-separated or repeated flags; defaults to `agents`.
- `--dest <path>`, `-d <path>`: Install into a custom skills root directory (`<path>/<skill-name>`; cannot be combined with `--target` or `--global`).
- `--help`, `-h`: Print usage details.

Examples:

```bash
npx --package=./audit audit --skill audit-pro --global
npx --package=./audit audit --skill audit-ui --target claude,cursor
npx --package=./audit audit --skill all --target all --global
npx --package=./audit audit --skill audit-program --dest ./custom-skills
```

## Usage

Once installed, invoke the skill matching the depth and scope you want:

- `/audit` — Short, plain-English full audit
- `/audit-pro` — Deep, detailed professional 4-pass audit report
- `/audit-program` — Short logic, state, concurrency & performance audit
- `/audit-security` — Short auth, trust-boundary & abuse-vector audit
- `/audit-ui` — Short missing states, accessibility & UI data audit

All five skills produce strictly text-only reviews without modifying code.

## Publishing

- **GitHub (`npx skills add` & `npx github:...`)**: Push this repository to `alfanexious/Software-program-security-ui-auditor-Skill` (or update the URLs above if you rename the repo).
- **npm (`npx @alfanexious/audit`)**: Run `npm publish --access public` from inside `audit/`.
