# 0002. Supabase CLI migrations instead of Drizzle

**Status:** accepted, 2026-12-21

**Context.** The repo had Drizzle configured but `drizzle/schema.ts` was empty; the real schema lived in hand-written SQL files, two of which described tables from an abandoned email-login design.

**Decision.** One tool: Supabase CLI migrations in `supabase/migrations`, squashed to a baseline. The baseline's circle tables were dropped later by their own migration (ADR 0005), so history stays append-only. Drizzle and its dependencies were removed.

**Consequences.** `supabase db push` is the whole workflow. Types in `src/integrations/supabase/types.ts` should be regenerated with `supabase gen types typescript` after schema changes.
