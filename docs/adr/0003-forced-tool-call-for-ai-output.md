# 0003. Forced tool call plus Zod validation for AI output

**Status:** accepted, 2026-12-21

**Context.** The first version asked the model for raw JSON, stripped code fences and ran `JSON.parse`. With a 1,000-token cap, long Bengali answers were cut off mid-object, and any stray text broke parsing. A 400 from the gateway was also reported to users as "credits exhausted".

**Decision.**
- The model must answer through a single tool (`deliver_guidance`, forced with `tool_choice`), so the output is a structured object, not free text.
- The tool schema and the Zod validator are both generated from one field map, so they cannot drift (a test enforces this).
- `max_tokens` is 3,000; `stop_reason: max_tokens` is treated as a failure, not parsed.
- Transport errors (429, 5xx, timeouts) get one SDK retry; malformed output gets one more attempt; nothing else is retried.
- Errors map to 429 (busy), 503 (upstream down), 502 (bad model output) or 500 (our configuration). 4xx from the provider is our bug and is never shown as the user's billing problem. Raw error text is never returned.
- Every response carries `x-request-id`, which also tags the log lines.

**Consequences.** Schema changes happen in one place (`guidance.ts`) and must stay in step with `GuidanceResult` in the client. Phase 2 adds an evaluation set and a scheduled canary on top of this.
