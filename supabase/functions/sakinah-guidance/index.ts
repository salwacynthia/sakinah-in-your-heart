import Anthropic from "npm:@anthropic-ai/sdk@1.23.0";
import { createClient } from "npm:@supabase/supabase-js@2.120.1";
import { acquire, type Denial, type Limits, type QuotaStore } from "./access.ts";
import {
  extractGuidance,
  GuidanceError,
  guidanceTool,
  SYSTEM_PROMPT,
  TOOL_NAME,
} from "./guidance.ts";

// One model for everyone. Override with the MODEL function secret (e.g. claude-sonnet-5-5).
const MODEL = Deno.env.get("MODEL") ?? "claude-haiku-5-5";

const LIMITS: Limits = {
  dailyPerUser: Number(Deno.env.get("DAILY_LIMIT") ?? 10),
  ipDaily: Number(Deno.env.get("IP_DAILY_LIMIT") ?? 300),
  globalDaily: Number(Deno.env.get("GLOBAL_DAILY_LIMIT") ?? 500),
};

// Bengali is token-hungry; 1,000 tokens truncated answers mid-JSON. Leave generous headroom.
const MAX_TOKENS = 3000;
const MAX_MESSAGE_CHARS = 4000;
// Worst case: 2 attempts x (1 call + 1 SDK retry) x 30 s = 120 s, under the 150 s edge limit.
const REQUEST_TIMEOUT_MS = 30_000;
const SDK_RETRIES = 1;
const SCHEMA_ATTEMPTS = 2;

// Browsers may only call us from these origins. Extend with the ALLOWED_ORIGINS secret (comma-separated).
// Note: CORS protects users' browsers, not the API; the quotas above are what bound abuse.
const ALLOWED_ORIGINS = [
  "https://sakinah-in-your-heart.app",
  "https://www.sakinah-in-your-heart.app",
  "https://sakinah-in-your-heart.vercel.app",
  "http://localhost:8080",
  "http://localhost",
  "capacitor://localhost",
  ...(Deno.env.get("ALLOWED_ORIGINS")?.split(",").map((s) => s.trim()).filter(Boolean) ?? []),
];
// Vercel preview deployments of this project, e.g. sakinah-in-your-heart-git-feature-team.vercel.app
const PREVIEW_ORIGIN = /^https:\/\/sakinah-in-your-heart[a-z0-9-]*\.vercel\.app$/;

function corsFor(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") ?? "";
  const allowed = ALLOWED_ORIGINS.includes(origin) || PREVIEW_ORIGIN.test(origin);
  return {
    ...(allowed ? { "Access-Control-Allow-Origin": origin } : {}),
    "Vary": "Origin",
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
    "Access-Control-Expose-Headers": "x-request-id",
  };
}

let anthropic: Anthropic | null = null;
function getAnthropic(): Anthropic {
  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY is not set");
  anthropic ??= new Anthropic({ apiKey, maxRetries: SDK_RETRIES, timeout: REQUEST_TIMEOUT_MS });
  return anthropic;
}

// Service-role client: validates user tokens and runs the quota functions.
// Both variables are injected automatically by Supabase.
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const quotaStore: QuotaStore = {
  async consume(key, limit) {
    const { data, error } = await admin.rpc("consume_quota", { p_key: key, p_limit: limit });
    if (error) throw new Error(`consume_quota failed: ${error.message}`);
    return data === true;
  },
  async refund(key) {
    const { error } = await admin.rpc("refund_quota", { p_key: key });
    if (error) console.error(`refund_quota failed for ${key}: ${error.message}`);
  },
};

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** IPs are never stored: only a salted-by-day hash, so counters cannot be linked across days. */
async function ipKey(req: Request): Promise<string> {
  const ip = (req.headers.get("x-forwarded-for")?.split(",")[0] ?? req.headers.get("cf-connecting-ip") ?? "unknown").trim();
  const day = new Date().toISOString().slice(0, 10);
  return (await sha256Hex(`${ip}|${day}`)).slice(0, 24);
}

function reply(requestId: string, cors: Record<string, string>, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...cors,
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "x-request-id": requestId,
    },
  });
}

const DENIAL_MESSAGES: Record<Denial, string> = {
  daily_limit: `You have used today's ${LIMITS.dailyPerUser} free reflections. They refresh tomorrow, in shaa Allah.`,
  busy: "Sakinah is very busy today. Please try again later.",
};

/** Maps an upstream failure to a response that is honest but never leaks internals. */
function mapUpstreamError(requestId: string, e: unknown): { status: number; error: string; code: string } {
  if (e instanceof GuidanceError) {
    console.error(`[${requestId}] bad model output (${e.code}): ${e.message}`);
    return { status: 502, error: "We couldn't prepare your reflection. Please try again.", code: e.code };
  }
  if (e instanceof Anthropic.APIError) {
    const status = e.status;
    console.error(`[${requestId}] anthropic ${status ?? "network"} ${e.name}: ${e.message}`);
    if (status === 429) {
      return { status: 429, error: "Many people are seeking peace right now. Please try again in a moment.", code: "rate_limited" };
    }
    if (status === undefined || status >= 500) {
      // Timeouts, dropped connections, 5xx and 529 (overloaded) are all transient.
      return { status: 503, error: "The guidance service is busy. Please try again in a moment.", code: "upstream_unavailable" };
    }
    // 400/401/402/403/404 mean OUR request or config is wrong. Never blame the user.
    return { status: 500, error: "Something went wrong on our side. Please try again later.", code: "server_misconfigured" };
  }
  console.error(`[${requestId}] unexpected`, e);
  return { status: 500, error: "Something went wrong on our side. Please try again later.", code: "internal" };
}

Deno.serve(async (req) => {
  const requestId = crypto.randomUUID().slice(0, 8);
  const cors = corsFor(req);
  const fail = (status: number, error: string, code: string) =>
    reply(requestId, cors, { error, code, requestId }, status);

  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return fail(405, "Method not allowed.", "method_not_allowed");

  const body = await req.json().catch(() => ({}));
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!message || message.length > MAX_MESSAGE_CHARS) {
    return fail(400, `Please write a message (up to ${MAX_MESSAGE_CHARS} characters).`, "invalid_message");
  }

  // Who is calling? The JWT is verified here (not by the platform) so it works with the new publishable keys.
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const { data: auth } = token ? await admin.auth.getUser(token) : { data: { user: null } };
  const user = auth.user;
  if (!user) return fail(401, "Please reload the page and try again.", "unauthenticated");


  let access;
  try {
    access = await acquire(quotaStore, { userId: user.id, ipKey: await ipKey(req) }, LIMITS);
  } catch (e) {
    console.error(`[${requestId}] quota check failed`, e);
    return fail(500, "Something went wrong on our side. Please try again later.", "internal");
  }
  if (!access.ok) {
    return fail(429, DENIAL_MESSAGES[access.reason], access.reason);
  }

  try {
    const client = getAnthropic();
    let lastError: unknown;

    for (let attempt = 1; attempt <= SCHEMA_ATTEMPTS; attempt++) {
      try {
        const res = await client.messages.create({
          model: MODEL,
          max_tokens: MAX_TOKENS,
          system: SYSTEM_PROMPT,
          tools: [guidanceTool],
          tool_choice: { type: "tool", name: TOOL_NAME },
          messages: [{ role: "user", content: message }],
        });
        if (res.stop_reason === "max_tokens") {
          throw new GuidanceError("truncated", `hit max_tokens (${MAX_TOKENS})`);
        }
        const guidance = extractGuidance(res.content);
        console.log(
          `[${requestId}] ok model=${MODEL} attempt=${attempt} in=${res.usage.input_tokens} out=${res.usage.output_tokens}`,
        );
        return reply(requestId, cors, guidance);
      } catch (e) {
        lastError = e;
        // Only malformed model output is worth another try; transport errors were already retried by the SDK.
        if (!(e instanceof GuidanceError) || e.code === "truncated") break;
        console.warn(`[${requestId}] attempt ${attempt} failed: ${e.message}`);
      }
    }
    throw lastError;
  } catch (e) {
    // The user got nothing, so they do not pay a reflection for it.
    await access.release();
    const { status, error, code } = mapUpstreamError(requestId, e);
    return fail(status, error, code);
  }
});
