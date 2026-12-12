import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import type { Express } from "express";
import { z } from "zod";
import { createApp } from "../server/index";
import { MemoryStore } from "../server/redis";
import { extractJson, runWithLlmUsage, getUsage } from "../server/agents/llm";
import { hasImageMagicBytes, hasPdfMagicBytes } from "../server/routes/upload";
import { evaluate } from "../server/agents/diagnostician";
import { TOPICS } from "../server/domain/curriculum";
import type { Question } from "../shared/types";

let app: Express;

beforeAll(async () => {
  app = await createApp();
});

describe("MemoryStore TTL and rate-limit windows", () => {
  it("expires keys after ttlSeconds elapses", async () => {
    const store = new MemoryStore();
    await store.setJSON("k1", { ok: true }, 1);
    expect(await store.getJSON<{ ok: boolean }>("k1")).toEqual({ ok: true });

    // Wait slightly over 1s to verify expiration.
    await new Promise((r) => setTimeout(r, 1050));
    expect(await store.getJSON("k1")).toBeNull();
  });

  it("increments fixed-window counters and resets after expiry", async () => {
    const store = new MemoryStore();
    expect(await store.incrWithTtl("rl:test", 1)).toBe(1);
    expect(await store.incrWithTtl("rl:test", 1)).toBe(2);
    await new Promise((r) => setTimeout(r, 1050));
    expect(await store.incrWithTtl("rl:test", 1)).toBe(1);
  });
});

describe("LLM utilities & usage isolation", () => {
  it("extracts JSON wrapped in prose and markdown fences", () => {
    const raw = 'Sure, here is the payload:\n```json\n{"ok": true, "items": [1, 2]}\n```\nHope that helps!';
    const parsed = extractJson<{ ok: boolean; items: number[] }>(raw);
    expect(parsed).toEqual({ ok: true, items: [1, 2] });
    expect(() => z.object({ ok: z.boolean(), items: z.array(z.number()) }).parse(parsed)).not.toThrow();
  });

  it("isolates per-session usage contexts via AsyncLocalStorage", async () => {
    const [u1, u2] = await Promise.all([
      runWithLlmUsage({ llmCalls: 3, tokensApprox: 150 }, async () => {
        await new Promise((r) => setTimeout(r, 20));
        return getUsage();
      }),
      runWithLlmUsage({ llmCalls: 7, tokensApprox: 420 }, async () => {
        await new Promise((r) => setTimeout(r, 10));
        return getUsage();
      }),
    ]);
    expect(u1).toEqual({ llmCalls: 3, tokensApprox: 150 });
    expect(u2).toEqual({ llmCalls: 7, tokensApprox: 420 });
  });
});

describe("upload magic-byte & security hardening", () => {
  it("detects PNG, JPEG, and PDF magic bytes and rejects plain text", () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const pdf = Buffer.from("%PDF-1.4\n1 0 obj\n");
    const txt = Buffer.from("not actually an image file");
    expect(hasImageMagicBytes(png)).toBe(true);
    expect(hasImageMagicBytes(jpg)).toBe(true);
    expect(hasPdfMagicBytes(pdf)).toBe(true);
    expect(hasImageMagicBytes(txt)).toBe(false);
    expect(hasPdfMagicBytes(txt)).toBe(false);
  });

  it("rejects spoofed image and PDF uploads with 415", async () => {
    const create = await request(app)
      .post("/api/sessions")
      .send({ goal: "Understand recursion", mode: "interactive" });
    const id = create.body.session.id as string;

    const resImg = await request(app)
      .post(`/api/sessions/${id}/document`)
      .attach("file", Buffer.from("MZ fake binary payload"), {
        filename: "spoof.png",
        contentType: "image/png",
      });
    expect(resImg.status).toBe(415);

    const resPdf = await request(app)
      .post(`/api/sessions/${id}/document`)
      .attach("file", Buffer.from("NOT_A_PDF_HEADER"), {
        filename: "spoof.pdf",
        contentType: "application/pdf",
      });
    expect(resPdf.status).toBe(415);
  });

  it("extracts text from a valid uploaded PDF for both document review and 10-mark exam grading", async () => {
    function buildMinimalPdf(line: string): Buffer {
      const stream = `BT /F1 12 Tf 72 720 Td (${line}) Tj ET`;
      const objects = [
        "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
        "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
        "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
        `4 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`,
        "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
      ];
      let body = "%PDF-1.4\n";
      const offsets: number[] = [0];
      for (const obj of objects) {
        offsets.push(body.length);
        body += obj;
      }
      const xrefPos = body.length;
      body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
      for (let i = 1; i <= objects.length; i++) {
        body += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
      }
      body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;
      return Buffer.from(body, "utf8");
    }

    const pdfBuf = buildMinimalPdf(
      "CRC appends r zero bits and divides via modulo-2 XOR while RIP uses Distance Vector and OSPF uses Link State Dijkstra.",
    );

    const create = await request(app)
      .post("/api/sessions")
      .send({ goal: "Master BCS502 Computer Networks", mode: "interactive" });
    const sessionId = create.body.session.id as string;

    const docRes = await request(app).post(`/api/sessions/${sessionId}/document`).attach("file", pdfBuf, {
      filename: "notes.pdf",
      contentType: "application/pdf",
    });
    expect(docRes.status).toBe(200);
    expect(docRes.body.review.ocrOk).toBe(true);
    expect(docRes.body.review.extractedText).toContain("CRC");

    const examRes = await request(app)
      .post("/api/exam/evaluate-photo")
      .field("questionId", "exam-bcs502-1")
      .attach("file", pdfBuf, { filename: "exam-answer.pdf", contentType: "application/pdf" });
    expect(examRes.status).toBe(200);
    expect(examRes.body.extractedText).toContain("OSPF");
    expect(examRes.body.evaluation.marksAwarded).toBeGreaterThanOrEqual(5);
  });

  it("sets strict security headers and rejects malformed JSON cleanly", async () => {
    const health = await request(app).get("/api/health");
    expect(health.headers["x-powered-by"]).toBeUndefined();
    expect(health.headers["content-security-policy"]).toContain("default-src 'self'");

    const badJson = await request(app)
      .post("/api/sessions")
      .set("content-type", "application/json")
      .send("{bad json");
    expect(badJson.status).toBe(400);
    expect(badJson.body.error).toBe("malformed JSON body");
  });

  it("validates session id format and returns 404 for unknown sessions", async () => {
    const badId = await request(app).get("/api/sessions/bad$id");
    expect(badId.status).toBe(400);
    const missing = await request(app).get("/api/sessions/nonexistent123");
    expect(missing.status).toBe(404);
  });
});

describe("open-ended diagnostician fallback", () => {
  it("grades open-ended answers deterministically by keyword coverage", async () => {
    const kb = TOPICS[0].concepts[0];
    const openQ: Question = {
      id: "open1",
      conceptId: kb.key,
      type: "open",
      prompt: "Why does recursion need a base case?",
      expectedKeywords: ["stop", "infinite"],
      difficulty: "intro",
    };
    const good = await evaluate(
      kb,
      openQ,
      "It tells the function when to stop so there is no infinite loop.",
    );
    expect(good.correct).toBe(true);
    expect(good.score).toBe(1);

    const weak = await evaluate(kb, openQ, "Because");
    expect(weak.correct).toBe(false);
    expect(weak.score).toBe(0);
  });

  it("blocks cross-origin and cross-site mutating requests via CSRF protection", async () => {
    const crossOrigin = await request(app)
      .post("/api/auth/logout")
      .set("Origin", "https://evil.example")
      .set("Host", "localhost:3000");
    expect(crossOrigin.status).toBe(403);
    expect(crossOrigin.body.error).toBe("cross-site request blocked");

    const crossSite = await request(app).post("/api/auth/logout").set("Sec-Fetch-Site", "cross-site");
    expect(crossSite.status).toBe(403);

    const sameOrigin = await request(app)
      .post("/api/auth/logout")
      .set("Origin", "http://localhost:3000")
      .set("Host", "localhost:3000")
      .set("Sec-Fetch-Site", "same-origin");
    expect(sameOrigin.status).toBe(200);
  });
});
