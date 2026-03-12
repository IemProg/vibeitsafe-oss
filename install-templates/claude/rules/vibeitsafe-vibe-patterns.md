---
name: vibeitsafe-vibe-patterns
description: Common dangerous patterns in vibe-coded apps and how to fix them.
alwaysApply: false
globs:
  - "**/*.ts"
  - "**/*.tsx"
  - "**/*.js"
  - "**/*.jsx"
  - "**/*.py"
---

# VibeItSafe Vibe-Coding Anti-Patterns

These are the most common security mistakes in apps built with AI assistance ("vibe coding"). When you see these patterns, flag them and suggest fixes.

## Pattern 1: The Naked API Route
```typescript
// DANGEROUS: No auth check
export async function POST(req: Request) {
  const { userId, data } = await req.json();
  await db.update(users).set(data).where(eq(users.id, userId));
  return Response.json({ ok: true });
}
```
**Fix**: Always verify the session and check that the authenticated user matches the target userId.

## Pattern 2: The Trusting Webhook
```typescript
// DANGEROUS: No signature verification
export async function POST(req: Request) {
  const event = await req.json();
  if (event.type === 'checkout.session.completed') {
    await activateSubscription(event.data.object.customer);
  }
}
```
**Fix**: Use `stripe.webhooks.constructEvent(rawBody, sig, webhookSecret)` to verify the request actually came from Stripe.

## Pattern 3: The Client-Side Gate
```typescript
// DANGEROUS: Auth check only on client
export default function AdminPage() {
  const { user } = useAuth();
  if (!user?.isAdmin) return <Redirect to="/" />;
  return <AdminDashboard />; // API calls from here have no server auth
}
```
**Fix**: Check admin role in server middleware or at the API route level. Client checks are UX only, not security.

## Pattern 4: The Wide-Open Supabase
```sql
-- DANGEROUS: Anyone can read/write everything
CREATE POLICY "allow all" ON profiles FOR ALL USING (true);
```
**Fix**: Scope policies to `auth.uid()`. E.g., `USING (auth.uid() = user_id)` for user-owned rows.

## Pattern 5: The CORS Free-for-All
```typescript
// DANGEROUS: Any origin can make authenticated requests
app.use(cors({ origin: '*', credentials: true }));
```
**Fix**: Set `origin` to your specific frontend domain(s). Never combine `*` with `credentials: true`.

## Pattern 6: The Leaked Environment
```
# .env committed to git with real keys
STRIPE_SECRET_KEY=sk_live_abc123...
DATABASE_URL=postgres://admin:realpassword@db.example.com/prod
```
**Fix**: Add `.env` to `.gitignore`. Rotate any keys that were ever committed. Use `.env.example` with placeholders.

## Pattern 7: The Prompt-Injectable Server Action
```typescript
"use server"
export async function askAI(userPrompt: string) {
  return openai.chat.completions.create({
    messages: [{ role: "user", content: userPrompt }]
  });
}
```
**Fix**: Validate/sanitize input. Add a system prompt with guardrails. Never pass raw user input as the sole message.

## When reviewing code
- Check every `route.ts`, `+server.ts`, or API handler for auth
- Check every Supabase query for RLS assumptions
- Check every webhook handler for signature verification
- Check every `.env` reference for proper gitignore coverage
- Check every CORS config for overly permissive origins
