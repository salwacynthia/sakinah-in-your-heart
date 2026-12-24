import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

// Runs the real migration in an in-process Postgres and checks the quota functions.
let db: PGlite;

beforeAll(async () => {
  db = new PGlite();
  // Roles that exist on Supabase but not in a bare Postgres.
  await db.exec("create role anon; create role authenticated; create role service_role;");
  await db.exec(readFileSync("supabase/migrations/20261222000000_usage_quota.sql", "utf8"));
});

const consume = async (key: string, limit: number) =>
  (await db.query<{ consume_quota: boolean }>("select consume_quota($1, $2)", [key, limit])).rows[0].consume_quota;

describe("consume_quota", () => {
  it("allows exactly `limit` calls, then denies", async () => {
    const results = [];
    for (let i = 0; i < 5; i++) results.push(await consume("u:alice", 3));
    expect(results).toEqual([true, true, true, false, false]);
  });

  it("keeps separate counters per key", async () => {
    expect(await consume("u:bob", 1)).toBe(true);
    expect(await consume("u:carol", 1)).toBe(true);
    expect(await consume("u:bob", 1)).toBe(false);
  });

  it("never overshoots under concurrent calls", async () => {
    const results = await Promise.all(Array.from({ length: 20 }, () => consume("u:race", 7)));
    expect(results.filter(Boolean)).toHaveLength(7);
  });

  it("refund gives a unit back and never goes below zero", async () => {
    await consume("u:dave", 2);
    await consume("u:dave", 2);
    expect(await consume("u:dave", 2)).toBe(false);
    await db.query("select refund_quota($1)", ["u:dave"]);
    expect(await consume("u:dave", 2)).toBe(true);
    for (let i = 0; i < 5; i++) await db.query("select refund_quota($1)", ["u:dave"]);
    const { rows } = await db.query<{ count: number }>("select count from usage_counters where key = 'u:dave'");
    expect(rows[0].count).toBe(0);
  });

  it("is not executable by anonymous or signed-in browser users", async () => {
    const { rows } = await db.query<{ anon: boolean; authed: boolean; service: boolean }>(
      `select has_function_privilege('anon', 'consume_quota(text,integer)', 'execute') as anon,
              has_function_privilege('authenticated', 'consume_quota(text,integer)', 'execute') as authed,
              has_function_privilege('service_role', 'consume_quota(text,integer)', 'execute') as service`,
    );
    expect(rows[0]).toEqual({ anon: false, authed: false, service: true });
  });
});
