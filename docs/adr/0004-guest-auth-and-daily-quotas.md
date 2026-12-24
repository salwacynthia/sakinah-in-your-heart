# 0004. Guest sessions and daily quotas

**Status:** accepted, 2026-12-22

**Context.** Reflections are free for everyone, but each one costs real money, and the endpoint was open to the internet. Forcing sign-up would hurt a product people open in a vulnerable moment.

**Decision.**
- Every visitor silently gets a Supabase **anonymous** session. The function verifies the token itself (`auth.getUser`), because the platform's JWT check does not work with the new publishable keys.
- Quota is enforced in Postgres by one atomic statement (`consume_quota`), so concurrent requests cannot overshoot. Keys: per user (10 per UTC day), per hashed IP (a high backstop, since mobile carriers put many people behind one IP) and global (a circuit breaker that bounds the worst-case bill). Failed AI calls are refunded.
- IPs are stored only as a one-way hash that changes daily.
- One model for everyone (Haiku by default, `MODEL` secret to change it).
- CORS is an allow-list of our own origins plus this project's Vercel previews. It protects users' browsers; the quotas are what bound abuse.

**Consequences.** Guest accounts can be farmed, which is why the IP and global limits exist and why Supabase's own anonymous sign-in rate limit matters; add a CAPTCHA if abuse appears. Clearing browser data gives a new guest identity (a fresh 10 reflections), an accepted trade-off.
