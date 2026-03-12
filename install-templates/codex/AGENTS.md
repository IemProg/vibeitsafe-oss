# VibeItSafe Security Agent

This project uses VibeItSafe for automated security scanning. Follow these instructions when working on code.

## Available commands

Run a security scan:
```bash
npx vibeitsafe scan --output json
```

## Security rules (always apply)

1. **Every API route needs auth.** Check session/token at the top of every handler before accessing data.
2. **Never hardcode secrets.** Use `process.env` for all keys, tokens, and passwords.
3. **Verify Stripe webhooks.** Always use `stripe.webhooks.constructEvent()` with the raw body and signing secret.
4. **Enable Supabase RLS.** Every table must have Row Level Security with policies scoped to `auth.uid()`.
5. **No CORS wildcards on auth endpoints.** Specify exact allowed origins.
6. **Validate all input server-side.** Use zod/joi/yup for request body validation.

## Before committing

Run `npx vibeitsafe scan` and fix any critical/high findings before committing code.

## Detailed instructions

See `vibeitsafe-instructions.md` for comprehensive security patterns and anti-patterns.
