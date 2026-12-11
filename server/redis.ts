import { EventEmitter } from "node:events";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import Redis from "ioredis";
import { config } from "./config";
import { logger } from "./logger";
import { PostgresStore } from "./store/postgresStore";

// ---------------------------------------------------------------------------
// Storage + pub/sub abstraction. Runs against:
//   1. PostgresStore (+ optional Redis pub/sub) — when DATABASE_URL is set
//   2. RedisStore   — when only REDIS_URL is configured
//   3. FileStore    — durable local JSON persistence in .data/ across restarts
//   4. MemoryStore  — clean ephemeral store for automated Vitest runs
// ---------------------------------------------------------------------------

export interface Store {
  readonly backend: "postgres+redis" | "postgres" | "redis" | "file" | "memory";
  getJSON<T>(key: string): Promise<T | null>;
  setJSON(key: string, value: unknown, ttlSeconds?: number): Promise<void>;
  del(key: string): Promise<void>;
  incrBy(key: string, amount: number): Promise<number>;
  /** Increment a fixed-window counter, setting TTL on first hit. */
  incrWithTtl(key: string, ttlSeconds: number): Promise<number>;
  getNumber(key: string): Promise<number>;
  rpushCapped(key: string, value: string, cap: number): Promise<void>;
  lrange(key: string, start: number, stop: number): Promise<string[]>;
  publish(channel: string, message: string): Promise<void>;
  subscribe(channel: string, handler: (message: string) => void): Promise<() => void>;
  ping(): Promise<boolean>;
  close(): Promise<void>;
}

// ----------------------------- In-memory backend ---------------------------

export class MemoryStore implements Store {
  readonly backend: "memory" | "file" = "memory";
  protected kv = new Map<string, { raw: string; expiresAt?: number }>();
  protected lists = new Map<string, string[]>();
  protected numbers = new Map<string, { value: number; expiresAt?: number }>();
  private bus = new EventEmitter();

  constructor() {
    this.bus.setMaxListeners(0);
  }

  protected onMutate(): void {
    // Hook overridden by FileStore to schedule disk persistence.
  }

  private isExpired(expiresAt?: number): boolean {
    return expiresAt !== undefined && Date.now() >= expiresAt;
  }

  private sweepIfLarge(): void {
    if (this.kv.size <= 5000 && this.numbers.size <= 5000) return;
    const now = Date.now();
    for (const [k, entry] of this.kv) {
      if (entry.expiresAt !== undefined && now >= entry.expiresAt) this.kv.delete(k);
    }
    for (const [k, entry] of this.numbers) {
      if (entry.expiresAt !== undefined && now >= entry.expiresAt) this.numbers.delete(k);
    }
  }

  async getJSON<T>(key: string): Promise<T | null> {
    const entry = this.kv.get(key);
    if (!entry) return null;
    if (this.isExpired(entry.expiresAt)) {
      this.kv.delete(key);
      this.onMutate();
      return null;
    }
    return JSON.parse(entry.raw) as T;
  }

  async setJSON(key: string, value: unknown, ttlSeconds?: number): Promise<void> {
    this.sweepIfLarge();
    const expiresAt = ttlSeconds && ttlSeconds > 0 ? Date.now() + ttlSeconds * 1000 : undefined;
    this.kv.set(key, { raw: JSON.stringify(value), expiresAt });
    this.onMutate();
  }

  async del(key: string): Promise<void> {
    this.kv.delete(key);
    this.lists.delete(key);
    this.numbers.delete(key);
    this.onMutate();
  }

  async incrBy(key: string, amount: number): Promise<number> {
    const existing = this.numbers.get(key);
    const current = existing && !this.isExpired(existing.expiresAt) ? existing.value : 0;
    const next = current + amount;
    this.numbers.set(key, { value: next, expiresAt: existing?.expiresAt });
    this.onMutate();
    return next;
  }

  async incrWithTtl(key: string, ttlSeconds: number): Promise<number> {
    this.sweepIfLarge();
    const existing = this.numbers.get(key);
    if (!existing || this.isExpired(existing.expiresAt)) {
      const expiresAt = Date.now() + Math.max(1, ttlSeconds) * 1000;
      this.numbers.set(key, { value: 1, expiresAt });
      this.onMutate();
      return 1;
    }
    existing.value += 1;
    this.onMutate();
    return existing.value;
  }

  async getNumber(key: string): Promise<number> {
    const existing = this.numbers.get(key);
    if (!existing) return 0;
    if (this.isExpired(existing.expiresAt)) {
      this.numbers.delete(key);
      return 0;
    }
    return existing.value;
  }

  async rpushCapped(key: string, value: string, cap: number): Promise<void> {
    const list = this.lists.get(key) ?? [];
    list.push(value);
    if (list.length > cap) list.splice(0, list.length - cap);
    this.lists.set(key, list);
    this.onMutate();
  }

  async lrange(key: string, start: number, stop: number): Promise<string[]> {
    const list = this.lists.get(key) ?? [];
    const end = stop === -1 ? list.length : stop + 1;
    return list.slice(start, end);
  }

  async publish(channel: string, message: string): Promise<void> {
    setImmediate(() => this.bus.emit(channel, message));
  }

  async subscribe(channel: string, handler: (message: string) => void): Promise<() => void> {
    this.bus.on(channel, handler);
    return () => this.bus.off(channel, handler);
  }

  async ping(): Promise<boolean> {
    return true;
  }

  async close(): Promise<void> {
    this.bus.removeAllListeners();
  }
}

// ----------------------------- Durable FileStore ---------------------------

export class FileStore extends MemoryStore {
  override readonly backend = "file" as const;
  private filePath: string;
  private flushTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(filePath: string) {
    super();
    this.filePath = path.resolve(filePath);
    this.loadFromDisk();
  }

  private loadFromDisk(): void {
    try {
      if (!existsSync(this.filePath)) return;
      const raw = readFileSync(this.filePath, "utf8");
      const parsed = JSON.parse(raw) as {
        kv?: [string, { raw: string; expiresAt?: number }][];
        lists?: [string, string[]][];
        numbers?: [string, { value: number; expiresAt?: number }][];
      };
      const now = Date.now();
      if (Array.isArray(parsed.kv)) {
        for (const [k, v] of parsed.kv) {
          if (v.expiresAt === undefined || v.expiresAt > now) this.kv.set(k, v);
        }
      }
      if (Array.isArray(parsed.lists)) {
        for (const [k, v] of parsed.lists) this.lists.set(k, v);
      }
      if (Array.isArray(parsed.numbers)) {
        for (const [k, v] of parsed.numbers) {
          if (v.expiresAt === undefined || v.expiresAt > now) this.numbers.set(k, v);
        }
      }
    } catch (err) {
      logger.warn({ err: (err as Error).message }, "failed to load durable store snapshot; starting clean");
    }
  }

  protected override onMutate(): void {
    if (this.flushTimer) return;
    this.flushTimer = setTimeout(() => {
      this.flushTimer = null;
      this.flushSync();
    }, 150);
  }

  flushSync(): void {
    try {
      mkdirSync(path.dirname(this.filePath), { recursive: true });
      const payload = JSON.stringify({
        kv: Array.from(this.kv.entries()),
        lists: Array.from(this.lists.entries()),
        numbers: Array.from(this.numbers.entries()),
      });
      const tmp = `${this.filePath}.tmp`;
      writeFileSync(tmp, payload, "utf8");
      renameSync(tmp, this.filePath);
    } catch (err) {
      logger.warn({ err: (err as Error).message }, "failed to persist store snapshot");
    }
  }

  override async close(): Promise<void> {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
    this.flushSync();
    await super.close();
  }
}

// ------------------------------- Redis backend -----------------------------

class RedisStore implements Store {
  readonly backend = "redis" as const;
  private pub: Redis;
  private sub: Redis;
  private handlers = new Map<string, Set<(message: string) => void>>();

  constructor(url: string) {
    const opts = {
      maxRetriesPerRequest: 2,
      connectTimeout: 8000,
      retryStrategy: (times: number) => (times > 8 ? null : Math.min(times * 200, 2000)),
    };
    this.pub = new Redis(url, opts);
    this.sub = new Redis(url, opts);

    for (const [name, client] of [
      ["publisher", this.pub],
      ["subscriber", this.sub],
    ] as const) {
      client.on("error", (err) => logger.warn({ err: err.message, name }, "redis error"));
    }

    this.sub.on("message", (channel, message) => {
      const set = this.handlers.get(channel);
      if (set) for (const h of set) h(message);
    });
  }

  async getJSON<T>(key: string): Promise<T | null> {
    const raw = await this.pub.get(key);
    return raw ? (JSON.parse(raw) as T) : null;
  }

  async setJSON(key: string, value: unknown, ttlSeconds?: number): Promise<void> {
    const raw = JSON.stringify(value);
    if (ttlSeconds && ttlSeconds > 0) await this.pub.set(key, raw, "EX", ttlSeconds);
    else await this.pub.set(key, raw);
  }

  async del(key: string): Promise<void> {
    await this.pub.del(key);
  }

  async incrBy(key: string, amount: number): Promise<number> {
    return this.pub.incrby(key, amount);
  }

  async incrWithTtl(key: string, ttlSeconds: number): Promise<number> {
    const count = await this.pub.incr(key);
    if (count === 1) {
      await this.pub.expire(key, Math.max(1, ttlSeconds));
    }
    return count;
  }

  async getNumber(key: string): Promise<number> {
    const raw = await this.pub.get(key);
    return raw ? Number(raw) : 0;
  }

  async rpushCapped(key: string, value: string, cap: number): Promise<void> {
    await this.pub.multi().rpush(key, value).ltrim(key, -cap, -1).exec();
  }

  async lrange(key: string, start: number, stop: number): Promise<string[]> {
    return this.pub.lrange(key, start, stop);
  }

  async publish(channel: string, message: string): Promise<void> {
    await this.pub.publish(channel, message);
  }

  async subscribe(channel: string, handler: (message: string) => void): Promise<() => void> {
    let set = this.handlers.get(channel);
    if (!set) {
      set = new Set();
      this.handlers.set(channel, set);
      await this.sub.subscribe(channel);
    }
    set.add(handler);
    return () => {
      set!.delete(handler);
      if (set!.size === 0) {
        this.handlers.delete(channel);
        void this.sub.unsubscribe(channel);
      }
    };
  }

  async ping(): Promise<boolean> {
    try {
      const res = await this.pub.ping();
      return res === "PONG";
    } catch {
      return false;
    }
  }

  async close(): Promise<void> {
    await Promise.allSettled([this.pub.quit(), this.sub.quit()]);
  }
}

// ------------------------------- Factory -----------------------------------

let store: Store | null = null;

export async function initStore(): Promise<Store> {
  if (store) return store;

  let redisCandidate: RedisStore | null = null;
  if (config.redisUrl) {
    try {
      const candidate = new RedisStore(config.redisUrl);
      const ok = await candidate.ping();
      if (ok) {
        redisCandidate = candidate;
      } else {
        logger.warn("Redis ping failed");
        await candidate.close();
      }
    } catch (err) {
      logger.warn({ err: (err as Error).message }, "Redis init failed");
    }
  }

  if (config.databaseUrl) {
    try {
      const pgStore = new PostgresStore(config.databaseUrl, redisCandidate ?? undefined);
      const ok = await pgStore.ping();
      if (ok) {
        await pgStore.initSchema();
        logger.info({ backend: pgStore.backend }, "connected to PostgreSQL store");
        store = pgStore;
        return store;
      }
      logger.warn("PostgreSQL ping failed; falling back");
      await pgStore.close();
    } catch (err) {
      logger.warn({ err: (err as Error).message }, "PostgreSQL init failed; falling back");
    }
  }

  if (redisCandidate) {
    logger.info("connected to Redis backend");
    store = redisCandidate;
    return store;
  }

  if (config.env === "test") {
    store = new MemoryStore();
    return store;
  }

  const snapshotPath = path.join(config.dataDir, "vidyaloop-store.json");
  logger.info({ snapshotPath }, "using durable local FileStore");
  store = new FileStore(snapshotPath);
  return store;
}

export function getStore(): Store {
  if (!store) throw new Error("Store not initialized — call initStore() first");
  return store;
}
