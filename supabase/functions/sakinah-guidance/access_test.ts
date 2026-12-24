import assert from "node:assert/strict";
import { acquire, type Limits, type QuotaStore } from "./access.ts";

function fakeStore() {
  const counts = new Map<string, number>();
  const store: QuotaStore = {
    consume(key, limit) {
      const n = counts.get(key) ?? 0;
      if (n >= limit) return Promise.resolve(false);
      counts.set(key, n + 1);
      return Promise.resolve(true);
    },
    refund(key) {
      counts.set(key, Math.max((counts.get(key) ?? 0) - 1, 0));
      return Promise.resolve();
    },
  };
  return { store, counts };
}

const limits: Limits = { dailyPerUser: 3, ipDaily: 100, globalDaily: 100 };
const user = { userId: "u1", ipKey: "ipA" };

Deno.test("a user is allowed up to the daily limit, then denied", async () => {
  const { store } = fakeStore();
  for (let i = 0; i < 3; i++) assert.equal((await acquire(store, user, limits)).ok, true);
  assert.deepEqual(await acquire(store, user, limits), { ok: false, reason: "daily_limit" });
});

Deno.test("a denied request does not use up IP or global quota", async () => {
  const { store, counts } = fakeStore();
  for (let i = 0; i < 3; i++) await acquire(store, user, limits);
  await acquire(store, user, limits);
  assert.equal(counts.get("ip:ipA"), 3);
  assert.equal(counts.get("global"), 3);
});

Deno.test("release gives every unit back", async () => {
  const { store, counts } = fakeStore();
  const a = await acquire(store, user, limits);
  assert.ok(a.ok);
  await a.release();
  assert.equal(counts.get("u:u1"), 0);
  assert.equal(counts.get("ip:ipA"), 0);
  assert.equal(counts.get("global"), 0);
});

Deno.test("the global circuit breaker caps the whole app", async () => {
  const { store } = fakeStore();
  const tight: Limits = { dailyPerUser: 10, ipDaily: 100, globalDaily: 2 };
  assert.ok((await acquire(store, user, tight)).ok);
  assert.ok((await acquire(store, { userId: "u2", ipKey: "ipB" }, tight)).ok);
  assert.deepEqual(await acquire(store, { userId: "u3", ipKey: "ipC" }, tight), { ok: false, reason: "busy" });
});

Deno.test("a global denial refunds the user and IP units it already took", async () => {
  const { store, counts } = fakeStore();
  const tight: Limits = { dailyPerUser: 10, ipDaily: 100, globalDaily: 1 };
  await acquire(store, user, tight);
  await acquire(store, { userId: "u2", ipKey: "ipB" }, tight);
  assert.equal(counts.get("u:u2"), 0);
  assert.equal(counts.get("ip:ipB"), 0);
});

Deno.test("the IP backstop blocks before the user quota is used", async () => {
  const { store, counts } = fakeStore();
  const tight: Limits = { dailyPerUser: 10, ipDaily: 1, globalDaily: 100 };
  assert.ok((await acquire(store, user, tight)).ok);
  const second = await acquire(store, { ...user, userId: "u2" }, tight);
  assert.deepEqual(second, { ok: false, reason: "busy" });
  assert.equal(counts.get("u:u2"), undefined);
});
