import { EventEmitter } from "node:events";
import { Pool } from "pg";
import type { Store } from "../redis";

export interface QueryablePool {
  query<R = Record<string, unknown>>(text: string, params?: unknown[]): Promise<{ rows: R[] }>;
  end(): Promise<void>;
}

export interface PubSubTransport {
  publish(channel: string, message: string): Promise<void>;
  subscribe(channel: string, handler: (message: string) => void): Promise<() => void>;
  close(): Promise<void>;
}

const MIGRATIONS: { id: string; sql: string }[] = [
  {
    id: "001_core_tables",
    sql: `
      CREATE TABLE IF NOT EXISTS vidyaloop_kv (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        expires_at TIMESTAMPTZ
      );
      CREATE TABLE IF NOT EXISTS vidyaloop_lists (
        key TEXT NOT NULL,
        seq BIGSERIAL PRIMARY KEY,
        value TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_vidyaloop_lists_key_seq ON vidyaloop_lists (key, seq);
      CREATE TABLE IF NOT EXISTS vidyaloop_numbers (
        key TEXT PRIMARY KEY,
        value BIGINT NOT NULL DEFAULT 0,
        expires_at TIMESTAMPTZ
      );
    `,
  },
  {
    id: "002_expiry_indexes",
    sql: `
      CREATE INDEX IF NOT EXISTS idx_vidyaloop_kv_expires ON vidyaloop_kv (expires_at) WHERE expires_at IS NOT NULL;
      CREATE INDEX IF NOT EXISTS idx_vidyaloop_numbers_expires ON vidyaloop_numbers (expires_at) WHERE expires_at IS NOT NULL;
    `,
  },
];

export class PostgresStore implements Store {
  readonly backend: "postgres" | "postgres+redis";
  private pool: QueryablePool;
  private bus = new EventEmitter();
  private pubSub?: PubSubTransport;

  constructor(urlOrPool: string | QueryablePool, pubSub?: PubSubTransport) {
    this.pool =
      typeof urlOrPool === "string"
        ? new Pool({ connectionString: urlOrPool, max: 10, idleTimeoutMillis: 30_000 })
        : urlOrPool;
    this.pubSub = pubSub;
    this.backend = pubSub ? "postgres+redis" : "postgres";
    this.bus.setMaxListeners(0);
  }

  async initSchema(): Promise<void> {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS vidyaloop_migrations (
        id TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    const { rows } = await this.pool.query<{ id: string }>(`SELECT id FROM vidyaloop_migrations`);
    const applied = new Set(rows.map((r) => r.id));

    for (const m of MIGRATIONS) {
      if (applied.has(m.id)) continue;
      await this.pool.query(m.sql);
      await this.pool.query(`INSERT INTO vidyaloop_migrations (id) VALUES ($1) ON CONFLICT (id) DO NOTHING`, [
        m.id,
      ]);
    }
  }

  async getAppliedMigrations(): Promise<string[]> {
    const { rows } = await this.pool.query<{ id: string }>(
      `SELECT id FROM vidyaloop_migrations ORDER BY id ASC`,
    );
    return rows.map((r) => r.id);
  }

  async purgeExpired(): Promise<void> {
    await Promise.all([
      this.pool.query(`DELETE FROM vidyaloop_kv WHERE expires_at IS NOT NULL AND expires_at <= NOW()`),
      this.pool.query(`DELETE FROM vidyaloop_numbers WHERE expires_at IS NOT NULL AND expires_at <= NOW()`),
    ]);
  }

  async getJSON<T>(key: string): Promise<T | null> {
    const { rows } = await this.pool.query<{ value: string; expired: boolean }>(
      `SELECT value, (expires_at IS NOT NULL AND expires_at <= NOW()) AS expired FROM vidyaloop_kv WHERE key = $1`,
      [key],
    );
    const row = rows[0];
    if (!row) return null;
    if (row.expired) {
      await this.pool.query(`DELETE FROM vidyaloop_kv WHERE key = $1`, [key]);
      return null;
    }
    return JSON.parse(row.value) as T;
  }

  async setJSON(key: string, value: unknown, ttlSeconds?: number): Promise<void> {
    const raw = JSON.stringify(value);
    const expiresAt = ttlSeconds && ttlSeconds > 0 ? new Date(Date.now() + ttlSeconds * 1000) : null;
    await this.pool.query(
      `INSERT INTO vidyaloop_kv (key, value, expires_at)
       VALUES ($1, $2, $3)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, expires_at = EXCLUDED.expires_at`,
      [key, raw, expiresAt],
    );
  }

  async del(key: string): Promise<void> {
    await Promise.all([
      this.pool.query(`DELETE FROM vidyaloop_kv WHERE key = $1`, [key]),
      this.pool.query(`DELETE FROM vidyaloop_lists WHERE key = $1`, [key]),
      this.pool.query(`DELETE FROM vidyaloop_numbers WHERE key = $1`, [key]),
    ]);
  }

  async incrBy(key: string, amount: number): Promise<number> {
    const { rows } = await this.pool.query<{ value: string }>(
      `INSERT INTO vidyaloop_numbers (key, value, expires_at)
       VALUES ($1, $2, NULL)
       ON CONFLICT (key) DO UPDATE
       SET value = CASE
         WHEN vidyaloop_numbers.expires_at IS NOT NULL AND vidyaloop_numbers.expires_at <= NOW() THEN $2
         ELSE vidyaloop_numbers.value + $2
       END,
       expires_at = CASE
         WHEN vidyaloop_numbers.expires_at IS NOT NULL AND vidyaloop_numbers.expires_at <= NOW() THEN NULL
         ELSE vidyaloop_numbers.expires_at
       END
       RETURNING value`,
      [key, amount],
    );
    return Number(rows[0]?.value ?? 0);
  }

  async incrWithTtl(key: string, ttlSeconds: number): Promise<number> {
    const expiresAt = new Date(Date.now() + Math.max(1, ttlSeconds) * 1000);
    const { rows } = await this.pool.query<{ value: string }>(
      `INSERT INTO vidyaloop_numbers (key, value, expires_at)
       VALUES ($1, 1, $2)
       ON CONFLICT (key) DO UPDATE
       SET value = CASE
         WHEN vidyaloop_numbers.expires_at IS NOT NULL AND vidyaloop_numbers.expires_at <= NOW() THEN 1
         ELSE vidyaloop_numbers.value + 1
       END,
       expires_at = CASE
         WHEN vidyaloop_numbers.expires_at IS NOT NULL AND vidyaloop_numbers.expires_at <= NOW() THEN $2
         ELSE vidyaloop_numbers.expires_at
       END
       RETURNING value`,
      [key, expiresAt],
    );
    return Number(rows[0]?.value ?? 1);
  }

  async getNumber(key: string): Promise<number> {
    const { rows } = await this.pool.query<{ value: string; expired: boolean }>(
      `SELECT value, (expires_at IS NOT NULL AND expires_at <= NOW()) AS expired FROM vidyaloop_numbers WHERE key = $1`,
      [key],
    );
    const row = rows[0];
    if (!row || row.expired) return 0;
    return Number(row.value);
  }

  async rpushCapped(key: string, value: string, cap: number): Promise<void> {
    await this.pool.query(`INSERT INTO vidyaloop_lists (key, value) VALUES ($1, $2)`, [key, value]);
    await this.pool.query(
      `DELETE FROM vidyaloop_lists
       WHERE key = $1 AND seq NOT IN (
         SELECT seq FROM vidyaloop_lists WHERE key = $1 ORDER BY seq DESC LIMIT $2
       )`,
      [key, cap],
    );
  }

  async lrange(key: string, start: number, stop: number): Promise<string[]> {
    const { rows } = await this.pool.query<{ value: string }>(
      `SELECT value FROM vidyaloop_lists WHERE key = $1 ORDER BY seq ASC`,
      [key],
    );
    const list = rows.map((r) => r.value);
    const len = list.length;
    const from = start < 0 ? Math.max(0, len + start) : start;
    const to = stop === -1 ? len : (stop < 0 ? len + stop : stop) + 1;
    return list.slice(from, to);
  }

  async publish(channel: string, message: string): Promise<void> {
    if (this.pubSub) {
      await this.pubSub.publish(channel, message);
      return;
    }
    setImmediate(() => this.bus.emit(channel, message));
  }

  async subscribe(channel: string, handler: (message: string) => void): Promise<() => void> {
    if (this.pubSub) {
      return this.pubSub.subscribe(channel, handler);
    }
    this.bus.on(channel, handler);
    return () => this.bus.off(channel, handler);
  }

  async ping(): Promise<boolean> {
    try {
      await this.pool.query("SELECT 1");
      return true;
    } catch {
      return false;
    }
  }

  async close(): Promise<void> {
    this.bus.removeAllListeners();
    await Promise.allSettled([this.pool.end(), this.pubSub ? this.pubSub.close() : Promise.resolve()]);
  }
}
