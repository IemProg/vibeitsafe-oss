---
name: vibeitsafe-security
description: Security rules for writing safe code in vibe-coded applications.
alwaysApply: true
---

# VibeItSafe Security Rules

When writing or modifying code, ALWAYS follow these rules:

## Authentication & Authorization
- NEVER create an API route (Next.js `route.ts`, Express handler, FastAPI endpoint) without auth checks
- ALWAYS verify the session/token at the top of every handler before any data access
- NEVER trust client-side auth state for server-side decisions
- ALWAYS use middleware for auth when the framework supports it (Next.js middleware, Express middleware)

## Secrets & Environment Variables
- NEVER hardcode API keys, database URLs, passwords, or tokens in source code
- ALWAYS use environment variables via `process.env` or framework equivalents
- NEVER prefix server-side secrets with `NEXT_PUBLIC_` in Next.js
- ALWAYS add `.env` to `.gitignore` before first commit
- ALWAYS create a `.env.example` with placeholder values

## Supabase
- ALWAYS enable Row Level Security (RLS) on every table
- NEVER use the service role key in client-side code
- ONLY use `NEXT_PUBLIC_SUPABASE_ANON_KEY` in browser code
- ALWAYS write restrictive RLS policies — never use `using (true)` on INSERT/UPDATE/DELETE
- ALWAYS verify that RLS policies check `auth.uid()` for user-scoped data

## Stripe
- ALWAYS verify webhook signatures with `stripe.webhooks.constructEvent(body, sig, secret)`
- NEVER trust prices or amounts from client-side requests — always look up from Stripe or your DB
- ALWAYS use idempotency keys for payment creation
- NEVER log full card details or payment method objects

## CORS
- NEVER use `Access-Control-Allow-Origin: *` on authenticated endpoints
- ALWAYS specify exact allowed origins
- ALWAYS restrict `Access-Control-Allow-Methods` to only the methods you need

## Input Validation
- ALWAYS validate and sanitize user input on the server side
- USE a schema validation library (zod, joi, yup) for request body validation
- NEVER pass user input directly to database queries, shell commands, or `eval()`
- ALWAYS use parameterized queries for database access

## Error Handling
- NEVER expose stack traces or internal error details to clients in production
- ALWAYS return generic error messages to users
- ALWAYS log detailed errors server-side only
