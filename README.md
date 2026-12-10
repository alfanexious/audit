# program-security-ui-auditor

An exhaustive, zero-miss software, security, and UI/UX critique skill for AI coding agents. It conducts a four-pass architectural, defensive security, interaction-resilience, and performance audit using strictly text-based analysis without writing code.

## Structure

```text
program-security-ui-auditor/
├── package.json
├── README.md
├── bin/
│   └── install.mjs
└── skills/
    └── program-security-ui-auditor/
        └── SKILL.md
```

## Installation

### Option 1: `npx skills add` (Agent Skills CLI)

Install from this local folder:

```bash
npx skills add ./program-security-ui-auditor
```

Install globally across projects:

```bash
npx skills add -g ./program-security-ui-auditor
```

Install directly from GitHub once pushed:

```bash
npx skills add <your-github-username>/program-security-ui-auditor
```

### Option 2: Direct `npx` Installer

Run from this local folder:

```bash
npx --package=./program-security-ui-auditor program-security-ui-auditor
```

Run directly from GitHub once pushed:

```bash
npx github:<your-github-username>/program-security-ui-auditor
```

Run from npm once published:

```bash
npx program-security-ui-auditor
```

#### Installer Options

- `--global`, `-g`: Install under your home directory (`~`) instead of the current project directory.
- `--target <name>`, `-t <name>`: Target specific agent directories (`agents`, `claude`, `cursor`, `antigravity`, `codex`, `copilot`, or `all`). Supports comma-separated or repeated flags; defaults to `agents`.
- `--dest <path>`, `-d <path>`: Install into a custom skills root directory (`<path>/program-security-ui-auditor`).
- `--help`, `-h`: Print usage details.

Examples:

```bash
npx --package=./program-security-ui-auditor program-security-ui-auditor --global
npx --package=./program-security-ui-auditor program-security-ui-auditor --target claude,cursor
npx --package=./program-security-ui-auditor program-security-ui-auditor --target all --global
npx --package=./program-security-ui-auditor program-security-ui-auditor --dest ./custom-skills
```

## Publishing

- **GitHub (`npx skills add` & `npx github:...`)**: Initialize a git repo inside `program-security-ui-auditor/` and push it to GitHub.
- **npm (`npx program-security-ui-auditor`)**: Run `npm publish` from inside `program-security-ui-auditor/` (ensure the package name is available or scope it as `@your-scope/program-security-ui-auditor` in `package.json`).
