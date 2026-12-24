# Deploy guide

You need: a Supabase account, an Anthropic API key, a Vercel account, Node 22, and a terminal in this folder.
Use `npx supabase ...` for every Supabase command (no global install needed).

## 1. Supabase project (EU)
1. Create a project in an **EU region**. Save the database password.
2. Turn on guest sign-in: **Authentication, Sign In / Providers, Allow anonymous sign-ins**. Without it, the AI endpoint answers "Please reload the page".
3. Link and create the tables:
   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push --remote     # applies supabase/migrations/*
   ```
   (`--remote` matters: newer CLI versions default to a local Docker database.)

## 2. Anthropic key and secrets
1. In the Anthropic Console set a **monthly spend limit** (the last line of defence for your bill).
2. Store the key as a function secret (never commit it):
   ```bash
   npx supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
   ```
3. Optional overrides (defaults shown):
   ```bash
   npx supabase secrets set MODEL=claude-haiku-5-5
   npx supabase secrets set DAILY_LIMIT=10 IP_DAILY_LIMIT=300 GLOBAL_DAILY_LIMIT=500
   npx supabase secrets set ALLOWED_ORIGINS=https://another-site.example
   ```

## 3. Deploy the AI function
```bash
npx supabase functions deploy sakinah-guidance      # add --use-api if it asks for Docker
```
If you ever deployed the old `circle` function, remove it: `npx supabase functions delete circle`.

## 4. Frontend on Vercel
1. Import the GitHub repo (Framework preset: Vite). `vercel.json` rewrites all routes to `index.html`.
2. Environment variables (Production and Preview):
   - `VITE_SUPABASE_URL` = `https://<ref>.supabase.co`
   - `VITE_SUPABASE_PUBLISHABLE_KEY` = the publishable key (Supabase, Connect)
3. Add your domain under Settings, Domains.
4. Fill in `src/legal.ts` (name, address, email) so the Impressum link appears.

## 5. Smoke test
Open the site, write a message, tap Find Peace. Then check Supabase, Edge Functions, `sakinah-guidance`, Logs: you should see a line like `ok model=claude-haiku-5-5 ... in=... out=...`.
If something fails, the error toast carries no secrets; the same `requestId` appears in the logs.

## What the limits do
- **10 free reflections per user per UTC day.** Failed AI calls are refunded.
- **IP backstop (300/day)** and a **global breaker (500/day)** bound the worst case if someone farms guest accounts. With Haiku, that is well under a dollar per day.
