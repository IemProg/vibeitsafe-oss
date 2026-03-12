---
name: secret-detection
description: Detect hardcoded secrets, API keys, and credentials in source code.
---

# Secret Detection Skill

Scan files for hardcoded secrets and credentials that should never be in source code.

## When to activate
- User asks to check for secrets, keys, or credentials
- During `/vibeitsafe-scan` when checking for leaked secrets
- Before any git commit (via hooks)

## Detection patterns

### High confidence (report immediately)
- AWS keys: `AKIA[0-9A-Z]{16}`
- Stripe keys: `sk_live_[a-zA-Z0-9]{24,}`
- Supabase service role keys: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+` in env files or code (not `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
- GitHub tokens: `ghp_[a-zA-Z0-9]{36}`, `github_pat_[a-zA-Z0-9_]{82}`
- OpenAI keys: `sk-[a-zA-Z0-9]{48}`
- Database URLs with passwords: `(postgres|mysql|mongodb)://[^:]+:[^@]+@`
- Private keys: `-----BEGIN (RSA |EC |DSA )?PRIVATE KEY-----`
- Generic high-entropy strings assigned to variables named `secret`, `password`, `token`, `api_key`

### Medium confidence (report with caveat)
- `.env` files committed to git (check `.gitignore`)
- Hardcoded JWTs outside of test files
- Base64 blobs > 40 chars assigned to auth-related variables

### Ignore (false positives)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — this is intentionally public
- Placeholder values: `your-api-key-here`, `xxxx`, `TODO`, `CHANGEME`
- Keys in `*.test.*`, `*.spec.*`, `__tests__/`, `fixtures/`
- Example/docs files

## Execution

Use Bash to scan:
```bash
npx vibeitsafe scan --output json 2>/dev/null
```

If vibeitsafe is not available, fall back to grep-based detection:
```bash
grep -rnE '(sk_live_|sk_test_|AKIA[0-9A-Z]{16}|ghp_[a-zA-Z0-9]{36}|-----BEGIN.*PRIVATE KEY)' --include='*.ts' --include='*.js' --include='*.py' --include='*.env*' . 2>/dev/null | grep -v node_modules | grep -v '.test.' | head -20
```

## Output format
For each finding:
- **[CRITICAL] path/file.ts:line** — Secret type detected
- Show the line with the secret partially redacted (first 4 chars + `...`)
- Explain why this is dangerous and how to fix it (use environment variables)
