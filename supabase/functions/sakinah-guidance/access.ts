/**
 * Who may call the AI, and how often. Pure logic with an injected store,
 * so it is unit-tested without a database.
 */
export interface Limits {
  /** Reflections per user per UTC day. */
  dailyPerUser: number;
  /** Backstop per hashed IP per day (high: mobile carriers share IPs between many people). */
  ipDaily: number;
  /** Circuit breaker for the whole app per day. Bounds the worst-case AI bill. */
  globalDaily: number;
}

export interface QuotaStore {
  consume(key: string, limit: number): Promise<boolean>;
  refund(key: string): Promise<void>;
}

export type Denial = "daily_limit" | "busy";
export type Access =
  | { ok: true; release: () => Promise<void> }
  | { ok: false; reason: Denial };

export async function acquire(
  store: QuotaStore,
  who: { userId: string; ipKey: string },
  limits: Limits,
): Promise<Access> {
  const taken: string[] = [];
  const release = async () => {
    await Promise.allSettled(taken.map((k) => store.refund(k)));
  };
  const take = async (key: string, limit: number) => {
    if (!(await store.consume(key, limit))) return false;
    taken.push(key);
    return true;
  };

  if (!(await take(`ip:${who.ipKey}`, limits.ipDaily))) return { ok: false, reason: "busy" };
  if (!(await take(`u:${who.userId}`, limits.dailyPerUser))) {
    await release();
    return { ok: false, reason: "daily_limit" };
  }
  if (!(await take("global", limits.globalDaily))) {
    await release();
    return { ok: false, reason: "busy" };
  }
  return { ok: true, release };
}
