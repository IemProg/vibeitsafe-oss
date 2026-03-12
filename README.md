# VibeItSafe OSS

**Open source security scanner for vibe-coded apps.**

Find secrets, vulnerabilities, and security issues before your users do.

[![npm version](https://badge.fury.io/js/vibeitsafe.svg)](https://www.npmjs.com/package/vibeitsafe)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![CI](https://github.com/IemProg/vibeitsafe-oss/actions/workflows/ci.yml/badge.svg)](https://github.com/IemProg/vibeitsafe-oss/actions)

## The problem

You built your app with Claude Code, Cursor, or Bolt. Shipped fast. But AI-generated code has predictable security blind spots:

- Secrets hardcoded directly in source files or git history
- Auth middleware that doesn't actually protect API routes server-side
- Database queries that expose one user's data to another (IDOR)
- Deprecated crypto (MD5, SHA1) used for password hashing

VibeItSafe finds these in under 30 seconds.

## Quick start

```bash
# No install required
npx vibeitsafe scan

# Or install globally
npm install -g vibeitsafe
vibeitsafe scan
```

## What it scans

| Tool | What it finds |
|------|---------------|
| **TruffleHog** | Verified secrets in source files + git history |
| **Semgrep** | 100+ OSS rules: auth gaps, IDOR, injection, weak crypto |
| **detect-secrets** | Additional credential patterns and baselines |

## Example output

```
  VibeItSafe v1.0.0 · Security Scan
  Scanning: ./my-saas · 1,247 files
  ──────────────────────────────────────────────────────────────

  Phase 1: Static Analysis
  ✓  Secret detection (TruffleHog)...          [2.1s]
  ✓  Pattern matching (Semgrep, OSS rules)...  [8.4s]
  ✓  Baseline scan (detect-secrets)...         [1.2s]

  ── Top Findings (3 of 8) ──────────────────────────────────
  ✗ CRITICAL  webhooks/stripe.ts:47    No webhook signature verification
  ✗ CRITICAL  .env.local (git log)     STRIPE_SECRET_KEY in commit 4a9c231
  ⚠ HIGH      api/users.ts:203         CORS wildcard on Access-Control-Allow-Origin

  + 5 more findings · Full report at vibeitsafe.com/audit

  ── Score ──────────────────────────────────────────────────
  62 / 100   Grade C

  Pro audit (all findings + fix prompts) → vibeitsafe.com  (€5.99)
```

## CLI options

```bash
vibeitsafe scan                            # Scan current directory
vibeitsafe scan --path ./my-app            # Scan specific path
vibeitsafe scan --fix                      # Show fix suggestions per finding
vibeitsafe scan --output json              # Machine-readable JSON
vibeitsafe scan --output markdown          # Markdown report
vibeitsafe scan --fail-on critical         # Exit code 2 if critical found (CI/CD)
vibeitsafe scan --no-git                   # Skip git history scan
vibeitsafe scan --config .vibeitsafe.yml   # Custom config file
```

## CI/CD integration

```yaml
# .github/workflows/security.yml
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
        run: npx vibeitsafe scan --fail-on critical --output json > vibeitsafe-report.json
      - uses: actions/upload-artifact@v4
        with:
          name: vibeitsafe-report
          path: vibeitsafe-report.json
```

## Claude Code integration

Install the slash command and security rules into your project:

```bash
npx vibeitsafe install --for claude
```

Then in Claude Code: `/vibeitsafe-scan`

Also available for Gemini CLI and Codex:

```bash
npx vibeitsafe install --for gemini
npx vibeitsafe install --for codex
```

## Prerequisites

For full functionality, install:

```bash
# TruffleHog (macOS)
brew install trufflehog

# Semgrep
pip install semgrep

# detect-secrets
pip install detect-secrets
```

VibeItSafe runs gracefully without them — it skips unavailable tools and shows a warning.

## Free vs Pro

| Feature | OSS (free) | Pro (€5.99) |
|---------|:----------:|:-----------:|
| Phase 1: Secrets + Semgrep + detect-secrets | ✅ | ✅ |
| Top 3 findings in terminal | ✅ | ✅ |
| All findings | ❌ | ✅ |
| Phase 2: Dynamic scan (OWASP ZAP) | ❌ | ✅ |
| Phase 3: LLM business logic review | ❌ | ✅ |
| Fix prompts (copy-paste into Claude Code) | ❌ | ✅ |
| PDF report + security certificate | ❌ | ✅ |
| Re-scan after fixes | ❌ | ✅ |

**Pro audit:** [vibeitsafe.com/audit](https://vibeitsafe.com/audit)

## Project structure

```
vibeitsafe-oss/
├── src/
│   ├── cli/          # CLI commands (scan, init, install, fix)
│   ├── phases/       # Phase 1 tool integrations
│   ├── config/       # Config schema and loader
│   └── llm/          # Local LLM adapter (Ollama, LM Studio)
├── rules/            # Semgrep OSS rules (MIT)
├── install-templates/ # Claude, Gemini, Codex integration files
├── hooks/            # Git hooks and pre-commit scripts
├── fix-prompts/      # Generic fix prompt templates
└── evals/            # Evaluation fixtures
```

## Contributing

See [CONTRIBUTING.md](docs/CONTRIBUTING.md) — PRs welcome for new Semgrep rules.

**What belongs here (OSS):** Phase 1 tools, Semgrep rules, Claude/Gemini/Codex integrations, fix prompt templates.

**What does NOT belong here:** LLM review prompts, OWASP ZAP logic, PDF generation, Stripe, any internal API keys.

## License

MIT — see [LICENSE](LICENSE)

---

Built for the vibe-coding era. Secure what you ship.
