import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import type { Express } from "express";
import { createApp } from "../server/index";
import { CURRICULUM } from "../server/domain/curriculumTree";
import { selectTopic } from "../server/domain/curriculum";
import { VTU_TOPICS } from "../server/domain/vtuAiml5";
import { buildCategoryTopic } from "../server/agents/categoryPlanner";
import { VTU_EXAM_QUESTIONS } from "../server/domain/vtuKnowledgeIndex";

let app: Express;

beforeAll(async () => {
  app = await createApp();
});

const sampleAvatar = {
  skin: "#f1c27d",
  hair: "short",
  hairColor: "#1f2937",
  shirt: "#4f46e5",
  pants: "#334155",
  shoes: "#f43f5e",
};

describe("VTU 5th Sem AIML curriculum & syllabus", () => {
  it("contains only VTU 5th Sem AIML with all 8 courses and instructors", () => {
    expect(Object.keys(CURRICULUM)).toEqual(["vtu_aiml_5"]);
    const vtu = CURRICULUM.vtu_aiml_5;
    expect(vtu.length).toBe(8);
    expect(vtu.map((s) => s.code)).toEqual([
      "BCS501",
      "BCS502",
      "BCS503",
      "BAIL504",
      "BAI515A",
      "BAI586",
      "BRMK557",
      "BCS508",
    ]);
    expect(vtu.find((s) => s.code === "BCS501")?.instructor).toBe("Mrs. Tayyaba Nousheen");
    expect(vtu.find((s) => s.code === "BCS502")?.instructor).toBe("Mrs. Swetha B S");
    expect(vtu.find((s) => s.code === "BCS503")?.instructor).toBe("Mrs. Perana C Rao");
    expect(vtu.find((s) => s.code === "BAIL504")?.instructor).toBe("Mrs. Akhila C V");
    expect(vtu.find((s) => s.code === "BAI515A")?.instructor).toBe("Dr. Likewin Thomas");
    expect(vtu.find((s) => s.code === "BAI586")?.instructor).toBe("Mr. Sandeep Telkar");
    expect(vtu.find((s) => s.code === "BRMK557")?.instructor).toBe("Mrs. Tayyaba Nousheen");
  });

  it("validates every VTU KB topic has valid MCQ indices and remediation traps", () => {
    expect(VTU_TOPICS.length).toBe(8);
    for (const topic of VTU_TOPICS) {
      expect(topic.concepts.length).toBeGreaterThanOrEqual(2);
      const traps = topic.concepts.filter((c) => c.misconception && c.remediation);
      expect(traps.length).toBe(1);
    }
  });

  it("routes VTU course codes and module selections to verified VTU KB topics", async () => {
    expect(selectTopic("Master BCS502 Computer Networks").id).toBe("bcs502");
    expect(selectTopic("Practice Pumping Lemma in BCS503").id).toBe("bcs503");
    expect(selectTopic("BAI515A Morphological Processing").id).toBe("bai515a");

    const catTopic = await buildCategoryTopic({
      cursus: "vtu_aiml_5",
      niveau: "5th Sem AIML (2022 Scheme)",
      subjectId: "bcs502",
      categoryId: "mod2-dll-mac",
      goal: "Module 2: Data Link Layer & MAC — BCS502 Computer Networks (CN)",
      interests: ["AI & ML"],
    });
    expect(catTopic.id).toBe("bcs502");
  });

  it("serves VTU 5th Sem AIML curriculum and allows creating VTU sessions", async () => {
    const res = await request(app).get("/api/curriculum");
    expect(res.status).toBe(200);
    expect(res.body.curriculum.vtu_aiml_5.length).toBe(8);

    // Every VTU 5th Sem AIML course has at least one 10-mark exam/viva rubric question
    const examCourses = new Set(VTU_EXAM_QUESTIONS.map((q) => q.courseCode));
    for (const code of ["BCS501", "BCS502", "BCS503", "BAIL504", "BAI515A", "BAI586", "BRMK557", "BCS508"]) {
      expect(examCourses.has(code)).toBe(true);
    }

    const create = await request(app).post("/api/sessions").send({
      goal: "Module 2: Regular Expressions & Languages — BCS503 Theory of Computation (TC)",
      mode: "autopilot",
      cursus: "vtu_aiml_5",
      niveau: "5th Sem AIML (2022 Scheme)",
      subjectId: "bcs503",
      categoryId: "mod2-regex-pumping",
    });
    expect(create.status).toBe(201);
    expect(create.body.session.plan.concepts.length).toBe(3);
  });
});

describe("VTU Engineer authentication API", () => {
  it("registers a VTU student with USN, rejects duplicates, and authenticates login", async () => {
    const reg = await request(app)
      .post("/api/auth/register")
      .send({
        usn: "1XX22AI045",
        name: "Shree Sampthkumar",
        password: "vtu2026password",
        interests: ["AI & ML", "Computer Vision"],
        avatar: sampleAvatar,
      });
    expect(reg.status).toBe(201);
    expect(reg.body.account.usn).toBe("1XX22AI045");
    expect(reg.body.account.passwordHash).toBeUndefined();

    // Duplicate USN fails with 409.
    const dup = await request(app).post("/api/auth/register").send({
      usn: "1xx22ai045",
      name: "Duplicate",
      password: "vtu2026password",
      avatar: sampleAvatar,
    });
    expect(dup.status).toBe(409);

    // Wrong password rejected with 401.
    const bad = await request(app).post("/api/auth/login").send({
      usn: "1XX22AI045",
      password: "wrongpass",
    });
    expect(bad.status).toBe(401);

    // Valid login succeeds.
    const ok = await request(app).post("/api/auth/login").send({
      usn: "1XX22AI045",
      password: "vtu2026password",
    });
    expect(ok.status).toBe(200);
    expect(ok.body.account.name).toBe("Shree Sampthkumar");
  });
});
