---
name: semgrep-scan
description: Run Semgrep static analysis to find security vulnerabilities in code.
---

# Semgrep Scan Skill

Run targeted Semgrep rules to detect security vulnerabilities common in vibe-coded applications.

## When to activate
- User asks for a deep security scan or static analysis
- During `/vibeitsafe-scan` as part of the full scan pipeline
- When reviewing auth or API route code

## Key rules to check

### Next.js / React
- **Unprotected API routes**: `app/api/*/route.ts` files missing auth checks in GET/POST/PUT/DELETE handlers
- **Server actions without auth**: `"use server"` functions that modify data without verifying session
- **Exposed server components**: Server components passing secrets to client components via props
- **dangerouslySetInnerHTML**: XSS via unsanitized HTML rendering

### Express / Node.js
- **CORS wildcard**: `cors({ origin: '*' })` or `res.setHeader('Access-Control-Allow-Origin', '*')`
- **No helmet**: Express apps without `helmet()` middleware
- **SQL injection**: String concatenation in queries instead of parameterized queries
- **eval/Function constructor**: Dynamic code execution with user input

### Supabase
- **Missing RLS**: Tables without Row Level Security policies
- **Service role key on client**: `supabase.createClient()` using service role key in browser code
- **Overly permissive RLS**: Policies using `true` for SELECT/INSERT/UPDATE/DELETE

### Stripe
- **Unverified webhooks**: Stripe webhook handlers not calling `stripe.webhooks.constructEvent()`
- **Client-side price**: Using price from client request instead of server-side lookup
- **Missing idempotency**: Payment creation without idempotency keys

## Execution

```bash
npx vibeitsafe scan --output json 2>/dev/null
```

If Semgrep is installed, run targeted rules:
```bash
semgrep --config "p/owasp-top-ten" --config "p/javascript" --json --quiet 2>/dev/null | head -100
```

## Output format
For each finding:
- **[HIGH/MEDIUM] path/file.ts:line** — Rule ID / vulnerability title
- 2-3 sentence explanation of the risk in plain English
- One-line suggested fix
