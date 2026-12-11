import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import type { Express } from "express";
import { createApp } from "../server/index";
import { chat, getLlmHealth, resetLlmHealth } from "../server/agents/llm";
import { config } from "../server/config";
import {
  chunkDocumentText,
  hybridSearchVtuContext,
  rankHybridChunks,
  VTU_KNOWLEDGE_CHUNKS,
} from "../server/domain/vtuKnowledgeIndex";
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

describe("Hybrid BM25 + Trigram RAG & Personal Note Indexing", () => {
  it("matches morphological variants via BM25 + character trigram similarity", () => {
    // "undecidable" differs slightly from "undecidability" in content/tags
    const hits = rankHybridChunks(VTU_KNOWLEDGE_CHUNKS, "turing undecidable halting", "BCS503", 2);
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0].courseCode).toBe("BCS503");
    expect(hits[0].score).toBeGreaterThan(0);
  });

  it("chunks long student notes with overlap and indexes/searches per-student notes", async () => {
    const longNote = Array.from(
      { length: 12 },
      (_, i) =>
        `OSPF LSA flooding step ${i + 1} uses Dijkstra shortest path first tree in autonomous systems.`,
    ).join(" ");
    const parts = chunkDocumentText(longNote);
    expect(parts.length).toBeGreaterThan(1);

    const agent = request.agent(app);
    await agent.post("/api/auth/register").send({
      usn: "1XX22AI091",
      name: "RAG Tester",
      password: "secure-rag-password",
      avatar,
    });

    const addRes = await agent.post("/api/rag/index-note").send({
      courseCode: "BCS502",
      title: "Custom OSPF & LSA Notes",
      content:
        "OSPF routers exchange Link State Advertisements (LSAs) and build a synchronized LSDB before running Dijkstra SPF.",
    });
    expect(addRes.status).toBe(201);
    expect(addRes.body.added.length).toBeGreaterThan(0);

    const searchRes = await agent.get("/api/rag/search?q=synchronized%20LSDB%20Dijkstra&course=BCS502");
    expect(searchRes.status).toBe(200);
    const ids = (searchRes.body.chunks as { id: string; origin: string }[]).map((c) => c.origin);
    expect(ids).toContain("student_note");

    const notesRes = await agent.get("/api/rag/notes");
    expect(notesRes.status).toBe(200);
    expect(notesRes.body.notes.length).toBeGreaterThan(0);

    const chunkId = notesRes.body.notes[0].id as string;
    const delRes = await agent.delete(`/api/rag/notes/${chunkId}`);
    expect(delRes.status).toBe(200);

    const hybrid = await hybridSearchVtuContext("Dijkstra", { courseCode: "BCS502", limit: 3 });
    expect(hybrid.some((c) => c.origin === "textbook")).toBe(true);
  });
});

describe("LLM Circuit Breaker & Latency Health", () => {
  it("trips OPEN after 3 consecutive failures and resets cleanly", async () => {
    const prevProvider = config.llm.provider;
    const prevKey = config.llm.geminiKey;
    const prevFetch = globalThis.fetch;

    resetLlmHealth();
    (config.llm as { provider: string }).provider = "gemini";
    (config.llm as { geminiKey?: string }).geminiKey = "AQ.test-breaker";

    let fetchCalls = 0;
    globalThis.fetch = (async () => {
      fetchCalls += 1;
      return new Response("upstream bad request", { status: 400 });
    }) as typeof fetch;

    try {
      await chat("s", "p1", 50);
      await chat("s", "p2", 50);
      expect(getLlmHealth().circuitState).toBe("closed");

      await chat("s", "p3", 50);
      const afterThird = getLlmHealth();
      expect(afterThird.circuitState).toBe("open");
      expect(afterThird.consecutiveFailures).toBe(3);

      const callsBeforeOpenSkip = fetchCalls;
      const fastFallback = await chat("s", "p4", 50);
      expect(fastFallback).toBeNull();
      expect(fetchCalls).toBe(callsBeforeOpenSkip); // Short-circuited without hitting fetch!
    } finally {
      (config.llm as { provider: string }).provider = prevProvider;
      (config.llm as { geminiKey?: string }).geminiKey = prevKey;
      globalThis.fetch = prevFetch;
      resetLlmHealth();
    }
  });
});

describe("PostgresStore schema migrations", () => {
  it("tracks applied migrations idempotently and queries version table", async () => {
    const applied: string[] = [];
    const fakePool: QueryablePool = {
      async query<R>(sql: string, params: unknown[] = []): Promise<{ rows: R[] }> {
        if (sql.includes("SELECT id FROM vidyaloop_migrations")) {
          return { rows: applied.map((id) => ({ id })) as R[] };
        }
        if (sql.includes("INSERT INTO vidyaloop_migrations")) {
          const id = String(params[0]);
          if (!applied.includes(id)) applied.push(id);
          return { rows: [] };
        }
        return { rows: [] };
      },
      async end() {},
    };

    const pg = new PostgresStore(fakePool);
    await pg.initSchema();
    const list = await pg.getAppliedMigrations();
    expect(list).toEqual(["001_core_tables", "002_expiry_indexes"]);
    await pg.initSchema(); // second run should be a no-op
    expect(await pg.getAppliedMigrations()).toEqual(["001_core_tables", "002_expiry_indexes"]);
  });

  it("runs live PostgreSQL queries when TEST_DATABASE_URL is configured", async () => {
    const url = process.env.TEST_DATABASE_URL;
    if (!url) return; // Executed in CI postgres service container
    const pg = new PostgresStore(url);
    await pg.initSchema();
    expect(await pg.ping()).toBe(true);
    await pg.setJSON("ci:live:probe", { ok: true }, 30);
    expect(await pg.getJSON<{ ok: boolean }>("ci:live:probe")).toEqual({ ok: true });
    await pg.del("ci:live:probe");
    await pg.close();
  });
});
