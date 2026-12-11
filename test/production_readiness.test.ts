import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import type { Express } from "express";
import { createApp } from "../server/index";
import { resolveSessionSecret, config } from "../server/config";
import { chat } from "../server/agents/llm";
import { PostgresStore, type QueryablePool } from "../server/store/postgresStore";

let app: Express;

beforeAll(async () => {
  app = await createApp();
});

const avatar = {
  skin: "#f1c27d",
  hair: "short",
  hairColor: "#1f2937",
  shirt: "#4f46e5",
  pants: "#334155",
  shoes: "#f43f5e",
};

describe("Production configuration & request tracing", () => {
  it("never falls back to a static session secret in production", () => {
    const s1 = resolveSessionSecret("production");
    const s2 = resolveSessionSecret("production");
    expect(s1.length).toBeGreaterThanOrEqual(64);
    expect(s1).not.toBe(s2);
    expect(resolveSessionSecret("production", "explicit-prod-secret-value-12345")).toBe(
      "explicit-prod-secret-value-12345",
    );
  });

  it("attaches X-Request-Id headers on API responses", async () => {
    const res = await request(app).get("/api/health").set("X-Request-Id", "req_trace_12345");
    expect(res.status).toBe(200);
    expect(res.headers["x-request-id"]).toBe("req_trace_12345");

    const generated = await request(app).get("/api/health");
    expect(generated.headers["x-request-id"]).toBeTruthy();
  });
});

describe("Community route authentication & ownership enforcement", () => {
  it("blocks unauthenticated community handle creation and cross-user friend edits", async () => {
    const unauth = await request(app).post("/api/community/users").send({
      username: "spoof_user",
      avatar,
    });
    expect(unauth.status).toBe(401);

    // No client XP spoofing route exists
    const xpAttempt = await request(app).post("/api/community/users/abc/xp").send({ amount: 9999 });
    expect(xpAttempt.status).toBe(404);

    // Student A registers and claims a community handle
    const agentA = request.agent(app);
    await agentA.post("/api/auth/register").send({
      usn: "1XX22AI071",
      name: "Student A",
      password: "password-a-123",
      avatar,
    });
    const handleA = await agentA.post("/api/community/users").send({ username: "vtu_student_a", avatar });
    expect(handleA.status).toBe(201);
    const idA = handleA.body.user.id as string;

    // Student B cannot modify Student A's friends list (403 Forbidden)
    const agentB = request.agent(app);
    await agentB.post("/api/auth/register").send({
      usn: "1XX22AI072",
      name: "Student B",
      password: "password-b-123",
      avatar,
    });
    const handleB = await agentB.post("/api/community/users").send({ username: "vtu_student_b", avatar });
    expect(handleB.status).toBe(201);

    const forbidden = await agentB
      .post(`/api/community/users/${idA}/friends`)
      .send({ username: "vtu_student_b" });
    expect(forbidden.status).toBe(403);

    // Student A can add Student B legitimately
    const okFriend = await agentA
      .post(`/api/community/users/${idA}/friends`)
      .send({ username: "vtu_student_b" });
    expect(okFriend.status).toBe(200);
    expect(okFriend.body.user.friends).toContain("vtu_student_b");
  });
});

describe("PostgresStore contract", () => {
  it("initializes schema and stores/reads/deletes KV, lists, and counters via SQL pool", async () => {
    const queries: string[] = [];
    const kv = new Map<string, string>();
    const fakePool: QueryablePool = {
      async query<R>(sql: string, params: unknown[] = []): Promise<{ rows: R[] }> {
        queries.push(sql.trim());
        if (sql.includes("INSERT INTO vidyaloop_kv")) {
          kv.set(String(params[0]), String(params[1]));
          return { rows: [] };
        }
        if (sql.includes("FROM vidyaloop_kv")) {
          const v = kv.get(String(params[0]));
          return { rows: (v ? [{ value: v, expired: false }] : []) as R[] };
        }
        if (sql.includes("INSERT INTO vidyaloop_numbers")) {
          return { rows: [{ value: "1" }] as R[] };
        }
        return { rows: [] };
      },
      async end() {},
    };

    const pg = new PostgresStore(fakePool);
    await pg.initSchema();
    expect(queries.some((q) => q.includes("CREATE TABLE IF NOT EXISTS vidyaloop_kv"))).toBe(true);
    expect(await pg.ping()).toBe(true);

    await pg.setJSON("k", { ok: true }, 60);
    expect(await pg.getJSON<{ ok: boolean }>("k")).toEqual({ ok: true });
    expect(await pg.incrWithTtl("rl:1", 60)).toBe(1);
    await pg.close();
  });
});

describe("Gemini LLM provider wiring", () => {
  it("calls generativelanguage.googleapis.com with x-goog-api-key and optional JSON mode", async () => {
    const prevProvider = config.llm.provider;
    const prevKey = config.llm.geminiKey;
    const prevFetch = globalThis.fetch;

    let capturedUrl = "";
    let capturedKey = "";
    let capturedBody = "";

    (config.llm as { provider: string }).provider = "gemini";
    (config.llm as { geminiKey?: string }).geminiKey = "AQ.test-key";
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      capturedUrl = String(input);
      capturedKey = (init?.headers as Record<string, string>)["x-goog-api-key"] ?? "";
      capturedBody = String(init?.body ?? "");
      return new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }],
          usageMetadata: { totalTokenCount: 42 },
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    }) as typeof fetch;

    try {
      const out = await chat("Sys prompt", "User prompt", 200, { json: true });
      expect(out?.provider).toBe("gemini");
      expect(out?.tokensApprox).toBe(42);
      expect(capturedUrl).toContain("generativelanguage.googleapis.com/v1beta/models/");
      expect(capturedKey).toBe("AQ.test-key");
      expect(capturedBody).toContain('"responseMimeType":"application/json"');
    } finally {
      (config.llm as { provider: string }).provider = prevProvider;
      (config.llm as { geminiKey?: string }).geminiKey = prevKey;
      globalThis.fetch = prevFetch;
    }
  });
});
