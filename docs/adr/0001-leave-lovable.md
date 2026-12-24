# 0001. Leave Lovable; own every layer

**Status:** accepted, 2026-12-21

**Context.** The prototype was generated on Lovable. Its only hard runtime coupling was the AI call through `@lovable.dev/ai-gateway` (a platform-injected key); the rest was dev tooling and generated files. The product will be published as a portfolio piece and must run without the platform.

**Decision.** Call the Anthropic API directly from the edge function with our own key. Remove `lovable-tagger`, the gateway package and its generated types, and the preview auth storage shim. Host the frontend on Vercel and the backend on our own Supabase project in an EU region.

**Consequences.** We own the API key, spend limit and model choice (`ANTHROPIC_MODEL`). The `.lovable/` folder is metadata only and can be deleted at any time.
