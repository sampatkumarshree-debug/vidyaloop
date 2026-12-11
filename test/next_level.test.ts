import { describe, it, expect, beforeAll } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import request from "supertest";
import type { Express } from "express";
import { createApp } from "../server/index";
import { FileStore } from "../server/redis";
import { computeNextReview, getDueReviews } from "../server/agents/spacedRepetition";
import { evaluateExamAnswer, retrieveVtuContext } from "../server/domain/vtuKnowledgeIndex";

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

describe("FileStore durable disk persistence", () => {
  it("persists data across FileStore restarts", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "vidyaloop-fs-"));
    const snap = path.join(dir, "store.json");
    try {
      const s1 = new FileStore(snap);
      await s1.setJSON("vtu:test", { usn: "1XX22AI099" });
      await s1.close();

      const s2 = new FileStore(snap);
      expect(await s2.getJSON<{ usn: string }>("vtu:test")).toEqual({ usn: "1XX22AI099" });
      await s2.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("SM-2 Spaced Repetition engine", () => {
  it("increases interval on high mastery and resets on low mastery", () => {
    const now = 1_700_000_000_000;
    const r1 = computeNextReview(undefined, {
      moduleKey: "bcs502:mod2-dll-mac",
      courseCode: "BCS502",
      title: "CRC & MAC",
      mastery: 0.95,
      now,
    });
    expect(r1.repetitions).toBe(1);
    expect(r1.intervalDays).toBe(1);

    const r2 = computeNextReview(r1, {
      moduleKey: "bcs502:mod2-dll-mac",
      courseCode: "BCS502",
      title: "CRC & MAC",
      mastery: 0.95,
      now: now + 86_400_000,
    });
    expect(r2.repetitions).toBe(2);
    expect(r2.intervalDays).toBe(4);

    // Low mastery resets repetitions back to 0 and schedules next day
    const rFail = computeNextReview(r2, {
      moduleKey: "bcs502:mod2-dll-mac",
      courseCode: "BCS502",
      title: "CRC & MAC",
      mastery: 0.3,
      now: now + 2 * 86_400_000,
    });
    expect(rFail.repetitions).toBe(0);
    expect(rFail.intervalDays).toBe(1);

    const due = getDueReviews({ "bcs502:mod2-dll-mac": rFail }, rFail.nextReviewAt + 1000);
    expect(due.length).toBe(1);
  });
});

describe("Signed HttpOnly cookie auth & protected VTU workspace", () => {
  it("rejects unauthenticated workspace access, issues HttpOnly cookie, and syncs workspace + XP", async () => {
    const unauth = await request(app).get("/api/student/workspace");
    expect(unauth.status).toBe(401);

    const agent = request.agent(app);
    const reg = await agent.post("/api/auth/register").send({
      usn: "1XX22AI088",
      name: "Ananya Rao",
      password: "secure-vtu-password",
      interests: ["AI & ML"],
      avatar,
    });
    expect(reg.status).toBe(201);
    const setCookie = reg.headers["set-cookie"];
    expect(setCookie).toBeTruthy();
    expect(String(setCookie)).toContain("vidyaloop_session=");
    expect(String(setCookie)).toContain("HttpOnly");

    const me = await agent.get("/api/auth/me");
    expect(me.status).toBe(200);
    expect(me.body.account.usn).toBe("1XX22AI088");

    const ws = await agent.get("/api/student/workspace");
    expect(ws.status).toBe(200);
    expect(ws.body.workspace.tasks.length).toBeGreaterThanOrEqual(1);

    const updatedWs = {
      ...ws.body.workspace,
      pomodorosDone: 3,
      completedModules: ["bcs502:mod1-models-physical"],
    };
    const saved = await agent.put("/api/student/workspace").send(updatedWs);
    expect(saved.status).toBe(200);
    expect(saved.body.workspace.pomodorosDone).toBe(3);

    // Run an autopilot session as the authenticated student -> verify server-side XP & SM-2 review recorded
    const sess = await agent.post("/api/sessions").send({
      goal: "Module 2: Data Link Layer & MAC — BCS502 Computer Networks",
      mode: "autopilot",
      subjectId: "bcs502",
      categoryId: "mod2-dll-mac",
    });
    expect(sess.status).toBe(201);
    const id = sess.body.session.id as string;

    const deadline = Date.now() + 10_000;
    while (Date.now() < deadline) {
      const check = await agent.get(`/api/sessions/${id}`);
      if (check.body.session.status === "completed") break;
      await new Promise((r) => setTimeout(r, 40));
    }

    const meAfter = await agent.get("/api/auth/me");
    expect(meAfter.body.account.xp).toBeGreaterThan(0);

    const wsAfter = await agent.get("/api/student/workspace");
    expect(wsAfter.body.workspace.reviews["bcs502:mod2-dll-mac"]).toBeTruthy();
  });
});

describe("VTU RAG retrieval, 10-mark exam rubric grading, and metrics", () => {
  it("retrieves textbook citations and grades 10-mark answers against VTU rubric", async () => {
    const chunks = retrieveVtuContext("CRC modulo-2 XOR division", "BCS502");
    expect(chunks.length).toBeGreaterThan(0);
    expect(chunks[0].courseCode).toBe("BCS502");

    const res = await request(app).get("/api/exam/questions?course=BCS502");
    expect(res.status).toBe(200);
    expect(res.body.questions.length).toBeGreaterThanOrEqual(1);

    const qId = res.body.questions[0].id as string;
    const evalRes = await evaluateExamAnswer(
      qId,
      "In CRC we append r zero bits equal to degree of G(x) and divide using modulo-2 XOR. At receiver zero remainder means no error. RIP uses Distance Vector Bellman-Ford whereas OSPF uses Link State Dijkstra shortest path flooding.",
    );
    expect(evalRes).toBeTruthy();
    expect(evalRes!.marksAwarded).toBeGreaterThanOrEqual(8);
    expect(evalRes!.coveredPoints.length).toBe(4);
  });

  it("exposes /api/metrics observability endpoint", async () => {
    const m = await request(app).get("/api/metrics");
    expect(m.status).toBe(200);
    expect(m.body.storeBackend).toBe("memory");
    expect(typeof m.body.counters.sessionsStarted).toBe("number");
  });
});
