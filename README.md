# Sakinah

Write what is on your heart, in English or Bengali, and get back a Quranic verse, a hadith, a Name of Allah and a short, kind reflection. Free to use, no sign-up.

> Solo project. The architecture and product decisions are mine; the code is AI-assisted. Decisions are recorded in [`docs/adr`](docs/adr).

**Status:** launching. See [Roadmap](#roadmap).

## How it works

```
Browser (React + Vite, PWA-ready)  ──►  Supabase Edge Functions (Deno)
                                          ├─ sakinah-guidance ──► Anthropic API (forced tool call, schema-validated)
                                                 └─ guest auth + daily quotas in Postgres
Quran.com API  ◄── verse audio, fetched directly by the browser
```

- **Frontend** (`src/`): React 18, TypeScript, Tailwind, shadcn/ui, Framer Motion. The private diary lives in the browser's localStorage.
- **`sakinah-guidance`**: checks the caller's guest session, enforces daily quotas (10 per user, plus IP and global backstops), calls Claude (Haiku by default) with a forced tool call so the answer always matches a schema (validated with Zod), retries malformed output once, refunds quota when the AI fails, and maps upstream failures to honest, non-leaky errors. Every response carries an `x-request-id` that also appears in the logs.
- **Mobile**: Capacitor shells in `android/` and `ios/`. Web ships first.

## Run it locally

Prerequisites: Node 22, the [Supabase CLI](https://supabase.com/docs/guides/cli), and your own Supabase project and Anthropic API key. Step-by-step setup is in [`docs/DEPLOY.md`](docs/DEPLOY.md).

```bash
cp .env.example .env     # fill in your Supabase URL and publishable key
npm install
npm run dev              # http://localhost:8080
```

| Command | What it does |
|---|---|
| `npm run lint` / `typecheck` / `test` / `build` | Frontend checks (also run in CI) |
| `npm test` | Frontend tests plus the SQL quota tests (run in an in-process Postgres) |
| `deno test --node-modules-dir=none --allow-env supabase/functions/sakinah-guidance/` | Edge function unit tests |
| `deno check --node-modules-dir=none supabase/functions/*/index.ts` | Type-check the functions |

## Roadmap

Scope is deliberately small: one free reflection app, no accounts, no payments ([ADR 0005](docs/adr/0005-scope-reflection-only.md)).

| Area | State |
|---|---|
| Own the infrastructure (Supabase EU, GitHub, Vercel) | done |
| Remove Lovable | done |
| Reliable AI (forced tool call, schema validation, retries, refunds) | done |
| Secure the edges (guest auth, daily quotas, spend breaker, CORS allow-list) | done |
| Eval set and nightly canary for the AI function | next |
| Verified scripture text from a dataset, distress-aware replies | later |

Known gaps: scripture text is model-generated and not verified against a dataset (the app says so in its footer and privacy page), and there is no distress-aware handling yet.

## License

Personal portfolio project. Please contact the author before reusing the code or content.
