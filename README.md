# VibeItSafe

> Open source security scanner for vibe-coded apps.

[![npm](https://img.shields.io/npm/v/vibeitsafe?color=0A0A0A&labelColor=AAFF00&label=npm)](https://www.npmjs.com/package/vibeitsafe)
[![License: MIT](https://img.shields.io/badge/license-MIT-0A0A0A?labelColor=AAFF00)](LICENSE)
[![CI](https://github.com/IemProg/vibeitsafe-oss/actions/workflows/ci.yml/badge.svg)](https://github.com/IemProg/vibeitsafe-oss/actions)

You built your app fast — Claude Code, Cursor, Bolt, Replit. Great. But AI-generated code has predictable blind spots. VibeItSafe finds them before your users do.

```bash
npx vibeitsafe scan
```

---

## What it finds

| Category | Examples |
|----------|----------|
| **Secrets in code** | API keys, tokens, passwords hardcoded in source |
| **Secrets in git history** | Credentials committed and "deleted" — still in history |
| **Auth gaps** | Routes protected by middleware only, not server-side |
| **Broken access control** | Queries not scoped to the authenticated user (IDOR) |
| **Injection** | SQL built with string concatenation |
| **Weak crypto** | MD5 / SHA1 used for password hashing |

---

## Quick start

```bash
# One-shot — no install needed
npx vibeitsafe scan

# Global install
npm install -g vibeitsafe

# Scan a specific path
vibeitsafe scan --path ./my-app

# See fix suggestions for each finding
vibeitsafe scan --fix

# Fail CI if any critical finding
vibeitsafe scan --fail-on critical
```

---

## Example output

```
  VibeItSafe v1.0.0 · Security Scan
  Scanning: ./my-saas · 1,247 files
  ──────────────────────────────────────────────────────────

  Phase 1: Static Analysis
  ✓  Secret detection (TruffleHog)...          [2.1s]
  ✓  Pattern matching (Semgrep, 100+ rules)...  [8.4s]
  ✓  Baseline scan (detect-secrets)...          [1.2s]

  ── Top Findings (3 of 8) ────────────────────────────────
  ✗ CRITICAL  webhooks/stripe.ts:47    No webhook signature verification
  ✗ CRITICAL  .env.local (git log)     STRIPE_SECRET_KEY in commit 4a9c231
  ⚠ HIGH      api/users.ts:203         CORS wildcard on Allow-Origin header

  + 5 more findings · Full report at vibeitsafe.com

  ── Score ────────────────────────────────────────────────
  62 / 100   Grade C

  Pro audit (all findings + fix prompts) → vibeitsafe.com  (€5.99)
```

---

## CLI reference

```
vibeitsafe scan [options]

Options:
  -p, --path <path>         Directory to scan (default: current)
  -o, --output <format>     Output format: terminal | json | markdown
      --fix                 Show fix suggestion per finding
      --fail-on <severity>  Exit 2 if findings at this level: critical|high|medium
      --severity <levels>   Filter output: critical,high,medium,low
      --no-git              Skip git history scan
      --config <path>       Custom .vibeitsafe.yml config file
  -V, --version             Show version
  -h, --help                Show help
```

---

## CI/CD integration

Drop this into `.github/workflows/security.yml`:

```yaml
name: Security Scan
on: [push, pull_request]

jobs:
  vibeitsafe:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0  # Required: git history for secret scanning

      - name: Run VibeItSafe
        run: npx vibeitsafe scan --fail-on critical --output json > report.json

      - uses: actions/upload-artifact@v4
        with:
          name: vibeitsafe-report
          path: report.json
```

---

## Claude Code integration

Install the `/vibeitsafe-scan` slash command and security rules into your project:

```bash
npx vibeitsafe install --for claude
```

Once installed, run `/vibeitsafe-scan` inside any Claude Code session to get an instant security snapshot of your current changes.

Also available for **Gemini CLI** and **Codex**:

```bash
npx vibeitsafe install --for gemini
npx vibeitsafe install --for codex
```

---

## Prerequisites

VibeItSafe orchestrates three best-in-class open source tools. Install them for full coverage:

```bash
# TruffleHog — verified secret detection
brew install trufflehog          # macOS
# Linux: curl -sSfL https://raw.githubusercontent.com/trufflesecurity/trufflehog/main/scripts/install.sh | sh

# Semgrep — static analysis
pip install semgrep

# detect-secrets — credential baseline
pip install detect-secrets
```

> Missing a tool? VibeItSafe skips it gracefully and shows a warning. You still get partial results.

---

## Configuration

Create `.vibeitsafe.yml` at your project root:

```yaml
version: 1

scan:
  path: .
  exclude:
    - node_modules
    - .next
    - dist
    - "*.test.ts"
    - "migrations/**"

rules:
  enabled:
    - secrets
    - auth
    - access-control
    - injection
    - crypto

output:
  format: terminal      # terminal | json | markdown
  fail_on: critical     # exit code 2 on this severity

git:
  scan_history: true
  history_depth: 100    # how many commits back to scan
```

---

## Free vs Pro

| | **OSS** | **Pro — €5.99** |
|-|:-------:|:---------------:|
| Phase 1: Secrets + Semgrep + detect-secrets | ✅ | ✅ |
| Top 3 findings in terminal | ✅ | ✅ |
| JSON / Markdown output | ✅ | ✅ |
| CI/CD integration | ✅ | ✅ |
| Claude Code slash command | ✅ | ✅ |
| **All findings (no cap)** | — | ✅ |
| **Phase 2: Dynamic scan (OWASP ZAP)** | — | ✅ |
| **Phase 3: LLM business logic review** | — | ✅ |
| **Fix prompts (paste into Claude Code)** | — | ✅ |
| **PDF report + security certificate** | — | ✅ |
| **Re-scan after fixes** | — | ✅ |

The OSS scanner is complete enough to be genuinely useful. Pro adds the layer that no static rule can replicate: reading your actual business logic for context-aware vulnerabilities.

**[Start a Pro audit →](https://vibeitsafe.com/audit)**

---

## Project structure

```
vibeitsafe-oss/
├── src/
│   ├── cli/                  # Commands: scan, init, install, fix
│   ├── phases/phase1/        # TruffleHog, Semgrep, detect-secrets integrations
│   ├── config/               # Config schema and loader (.vibeitsafe.yml)
│   └── llm/                  # Local LLM adapter (Ollama, LM Studio)
├── rules/
│   ├── secrets/              # Hardcoded API keys, JWT secrets
│   ├── auth/                 # Missing auth checks, unprotected routes
│   ├── access-control/       # IDOR, unscoped DB queries
│   ├── injection/            # SQL injection, command injection
│   └── crypto/               # Weak hashing, insecure randomness
├── install-templates/        # Claude Code, Gemini CLI, Codex integration files
├── hooks/                    # Git pre-commit hooks
├── fix-prompts/              # Generic fix prompt templates
├── evals/                    # Evaluation fixtures for testing rules
└── .github/workflows/        # CI + example security workflow
```

---

## Contributing

Contributions welcome — especially new Semgrep rules.

**What belongs here (OSS):**
- Phase 1 tool integrations (TruffleHog, Semgrep, detect-secrets)
- New Semgrep rules in `rules/`
- Claude Code / Gemini / Codex integration files
- Fix prompt templates (generic, no Pro logic)
- CI examples and eval fixtures

**What does NOT belong here:**
- LLM review prompts or business logic analysis (Pro)
- OWASP ZAP dynamic scanning (Pro)
- PDF / certificate generation (Pro)
- Any API keys, credentials, or internal URLs

```bash
npm test        # run tests
npm run build   # compile TypeScript
npm run lint    # lint source
```

See [CONTRIBUTING.md](docs/CONTRIBUTING.md) for full guidelines.

---

## License

MIT — see [LICENSE](LICENSE)

---

*Built for the vibe-coding era. Secure what you ship.*
