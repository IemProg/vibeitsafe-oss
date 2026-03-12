---
name: free-score-calculator
description: Calculate a 0-100 VibeItSafe security score for the project based on scan findings.
---

# Free Score Calculator Skill

Calculate a security score (0–100) for the project based on scan findings. This is the free-tier summary.

## When to activate
- After `/vibeitsafe-scan` completes
- User asks "how secure is my app?" or "what's my security score?"

## Scoring methodology

Start at 100. Deduct points per finding category:

### Critical findings (-20 each, max -60)
- Hardcoded production secrets (Stripe live keys, DB passwords, etc.)
- SQL injection in production code
- Admin routes with no authentication

### High findings (-10 each, max -40)
- API routes missing auth middleware
- Stripe webhooks without signature verification
- Supabase tables without RLS
- CORS wildcard on authenticated endpoints
- `dangerouslySetInnerHTML` with user input

### Medium findings (-5 each, max -25)
- `.env` file not in `.gitignore`
- Server actions without input validation
- Missing CSRF protection on state-changing endpoints
- Permissive RLS policies (e.g., `using (true)`)

### Low findings (-2 each, max -10)
- No rate limiting on auth endpoints
- Missing security headers
- Verbose error messages in production

### Bonus points (add back)
- +5: `.env` properly gitignored AND `.env.example` exists
- +5: Auth middleware applied globally (not per-route)
- +5: Webhook signature verification present
- +3: Input validation library used (zod, joi, yup)

## Score interpretation
- **90–100**: Solid. Ship it.
- **70–89**: Decent, but fix the highs before launch.
- **50–69**: Risky. Several real vulnerabilities.
- **0–49**: Danger zone. Do not deploy without fixes.

## Output format

```
VibeItSafe Security Score: NN/100 [EMOJI_GRADE]

  Critical: N findings (-X pts)
  High:     N findings (-X pts)
  Medium:   N findings (-X pts)
  Bonuses:  +X pts

Top 3 findings shown above.
+ N more findings · Full report + fix prompts → vibeitsafe.com (€29)
```

Where EMOJI_GRADE is:
- 90+: (solid)
- 70-89: (decent)
- 50-69: (risky)
- <50: (danger)

## Important
- Always show the score even if there are 0 findings (score = 100)
- Cap deductions per category to prevent negative scores
- Minimum score is 0
- Free tier: show top 3 findings only, mention upgrade for full report
