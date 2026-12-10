# audit

An exhaustive, zero-miss software, security, and UI/UX critique skill suite for AI coding agents. Install either the **full 4-pass auditor** (`audit`) or choose a focused standalone skill for **software program analysis only**, **security only**, or **UI/UX only**—all strictly text-based without writing code.

## Available Skills

| Skill | Scope | Focus Areas |
| :--- | :--- | :--- |
| `audit` | **Full Suite** | Logic & state, defensive security, UI/UX resilience, and architecture/performance |
| `audit-program` | **Software Program Only** | State machines, concurrency, edge cases, bottlenecks, coupling & maintainability |
| `audit-security` | **Security Only** | Auth/IDOR, tenant isolation, input/data flows, business logic abuse & trust boundaries |
| `audit-ui` | **UI/UX Only** | Missing states, accessibility, keyboard/focus flows, UI data integrity & responsiveness |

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
# Software program analysis only
npx skills add ./audit --skill audit-program

# Security audit only
npx skills add ./audit --skill audit-security

# UI/UX audit only
npx skills add ./audit --skill audit-ui

# Full audit (Software + Security + UI/UX)
npx skills add ./audit --skill audit
```

Install all 4 skills at once (add `-g` to install globally):

```bash
npx skills add ./audit --all
```

### Option 2: Direct `npx` Installer

List available skills:

```bash
npx --package=./audit audit --list
```

Run interactively in a terminal (prompts you to select `1`–`4` or `all`):

```bash
npx --package=./audit audit
```

Install a specific skill, multiple skills, or all skills non-interactively:

```bash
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
npx github:alfanexious/Software-program-security-ui-auditor-Skill --skill audit-security
npx @alfanexious/audit --skill audit-program
```

#### Installer Options

- `--skill <name>`, `-s <name>`: Skill(s) to install (`audit`, `audit-program`, `audit-security`, `audit-ui`, or `all`). Supports comma-separated or repeated flags. Prompts in an interactive terminal if omitted; defaults to `audit` in non-TTY environments.
- `--list`, `-l`: Print the list of available skills and exit.
- `--global`, `-g`: Install under your home directory (`~`) instead of the current project directory.
- `--target <name>`, `-t <name>`: Target specific agent directories (`agents`, `claude`, `cursor`, `antigravity`, `codex`, `copilot`, or `all`). Supports comma-separated or repeated flags; defaults to `agents`.
- `--dest <path>`, `-d <path>`: Install into a custom skills root directory (`<path>/<skill-name>`; cannot be combined with `--target` or `--global`).
- `--help`, `-h`: Print usage details.

Examples:

```bash
npx --package=./audit audit --skill audit-security --global
npx --package=./audit audit --skill audit-ui --target claude,cursor
npx --package=./audit audit --skill all --target all --global
npx --package=./audit audit --skill audit-program --dest ./custom-skills
```

## Usage

Once installed, invoke the skill matching the critique you want:

- `/audit` — Full 4-pass audit (Software, Security, UI/UX, Architecture)
- `/audit-program` — Logic, state machines, concurrency, bottlenecks & maintainability
- `/audit-security` — Authentication, authorization, trust boundaries & abuse vectors
- `/audit-ui` — Missing interface states, accessibility, forms & responsive resilience

All four skills produce strictly text-only reviews without modifying code.

## Publishing

- **GitHub (`npx skills add` & `npx github:...`)**: Push this repository to `alfanexious/Software-program-security-ui-auditor-Skill` (or update the URLs above if you rename the repo).
- **npm (`npx @alfanexious/audit`)**: Run `npm publish --access public` from inside `audit/`.
