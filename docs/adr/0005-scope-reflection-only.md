# 0005. Scope: reflection only, no accounts, no payments

**Status:** accepted, 2026-12-23

**Context.** The first plan had a paid Family tier: Stripe, seats, shared circles, a second model. It would have taken weeks, and the shared-circle feature was the buggiest part of the inherited app. The goal of the project is a small, secure, reliable full-stack app, plus writing about its design.

**Decision.** Ship only the reflection flow. Cut Family Circle, the tier system, Stripe and the Sonnet split. Keep the guest session and daily quotas, because a free AI endpoint on the internet needs cost protection more than it needs features. Lower the global breaker to 500 requests per day so the worst-case bill stays small.

**Consequences.** Less code to secure and explain. The circle tables are dropped by a new migration (`20261223000000_drop_circles.sql`) instead of editing the applied baseline, so migration history stays honest. If a paid feature ever returns it should start from a real need, with the quota and auth layers already in place.
