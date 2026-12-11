import { describe, it, expect } from "vitest";
import { selectTopic } from "../server/domain/curriculum";
import { VTU_TOPICS } from "../server/domain/vtuAiml5";
import { reviewDocument } from "../server/agents/reviewer";
import { personalizeQuestion } from "../server/agents/questionGen";
import type { LearnerProfile, Question } from "../shared/types";

describe("VTU 5th Sem AIML exercise bank", () => {
  it("covers all 8 VTU courses with valid questions and remediation traps", () => {
    expect(VTU_TOPICS.length).toBe(8);
    for (const t of VTU_TOPICS) {
      expect(t.concepts.length).toBeGreaterThanOrEqual(2);
      const traps = t.concepts.filter((c) => c.misconception && c.remediation);
      expect(traps.length).toBe(1);
    }
  });

  it("routes VTU goals to the right course topic", () => {
    expect(selectTopic("Master BCS501 Software Engineering").id).toBe("bcs501");
    expect(selectTopic("Master BCS502 Computer Networks").id).toBe("bcs502");
    expect(selectTopic("Master BAI515A Computer Vision").id).toBe("bai515a");
  });

  it("every MCQ has a valid correct answer index", () => {
    for (const t of VTU_TOPICS) {
      for (const c of t.concepts) {
        for (const q of c.questions) {
          if (q.type === "mcq") {
            expect(q.choices && q.choices.length).toBeGreaterThanOrEqual(2);
            expect(q.correctIndex).toBeGreaterThanOrEqual(0);
            expect(q.correctIndex!).toBeLessThan(q.choices!.length);
          }
        }
      }
    }
  });
});

describe("document reviewer (OCR correction)", () => {
  it("guides the learner when OCR fails to read the image", async () => {
    const review = await reviewDocument("", false, "Data Link Layer & MAC", ["CRC remainder"]);
    expect(review.ocrOk).toBe(false);
    expect(review.corrections.length).toBeGreaterThan(0);
  });

  it("acknowledges covered key points and flags missing ones", async () => {
    const review = await reviewDocument(
      "For CRC we divide using modulo-2 XOR and check whether the remainder is zero.",
      true,
      "Data Link Layer & MAC",
      ["Modulo-2 XOR division", "Zero remainder indicates no error", "CSMA/CA avoids wireless collisions"],
    );
    expect(review.ocrOk).toBe(true);
    expect(review.extractedText.length).toBeGreaterThan(0);
    expect(review.strengths.length + review.corrections.length).toBeGreaterThan(0);
  });
});

describe("question personalization (Ollama-themed)", () => {
  const profile: LearnerProfile = {
    name: "Shree",
    usn: "1XX22AI045",
    simulatedSkill: 0.7,
    interests: ["AI & ML", "Computer Vision"],
    avatar: {
      skin: "#f1c27d",
      hair: "short",
      hairColor: "#1f2937",
      shirt: "#4f46e5",
      pants: "#334155",
      shoes: "#f43f5e",
    },
  };
  const base: Question = {
    id: "q1",
    conceptId: "c1",
    type: "mcq",
    prompt: "Which routing protocol uses Link-State Routing (Dijkstra)?",
    choices: ["RIP", "OSPF", "BGP", "ARP"],
    correctIndex: 1,
    difficulty: "core",
  };

  it("returns the verified question unchanged when no LLM is configured", async () => {
    const out = await personalizeQuestion(base, "Computer Networks", profile, "traces packets across campus");
    expect(out.prompt).toBe(base.prompt);
    expect(out.correctIndex).toBe(1);
    expect(out.choices).toEqual(base.choices);
  });
});
