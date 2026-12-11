import { z } from "zod";
import { chat } from "./llm";
import { buildGenericTopic } from "../domain/curriculum";
import type { KBConcept, KBTopic } from "../domain/curriculum";
import { findSubject, findCategoryName } from "../domain/curriculumTree";
import { findVtuTopic } from "../domain/vtuAiml5";
import type { Cursus, Difficulty } from "../../shared/types";

// The Curriculum Planner agent builds a practice path for a chosen VTU module
// (e.g. BCS502 -> Module 2: Data Link Layer & MAC). Crucial reliability rule:
// the model returns the correct answer as TEXT, and we locate it inside the choices
// to derive the index — keeping grading exact. When offline/simulation or when LLM
// fails, VTU 5th Sem AIML modules fall back to their verified syllabus KB.

const GEN_SCHEMA = {
  type: "object",
  properties: {
    concepts: {
      type: "array",
      minItems: 3,
      maxItems: 3,
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          summary: { type: "string" },
          question: { type: "string" },
          choices: { type: "array", items: { type: "string" }, minItems: 4, maxItems: 4 },
          answer: { type: "string" },
        },
        required: ["title", "summary", "question", "choices", "answer"],
      },
    },
  },
  required: ["concepts"],
};

const Parsed = z.object({
  concepts: z
    .array(
      z.object({
        title: z.string().min(1),
        summary: z.string().min(1),
        question: z.string().min(1),
        choices: z.array(z.string().min(1)).length(4),
        answer: z.string().min(1),
      }),
    )
    .min(1),
});

const SYSTEM =
  "You are a VTU B.E. AIML engineering professor. Generate exactly 3 progressive practice sub-skills for the requested VTU syllabus module. Each has a short title, a one-sentence summary, ONE multiple-choice question with exactly 4 distinct choices, and the correct answer text (which MUST be exactly equal to one of the 4 choices). Keep technical definitions, algorithms, and exam facts strictly accurate at the undergraduate B.E. AIML level. Output only the JSON.";

function difficultyFor(i: number): Difficulty {
  return i === 0 ? "intro" : i === 1 ? "core" : "advanced";
}

function fallbackForCategory(subjectId: string, goal: string): KBTopic {
  return findVtuTopic(subjectId) ?? findVtuTopic(goal) ?? buildGenericTopic(goal);
}

export async function buildCategoryTopic(args: {
  cursus: Cursus;
  niveau?: string;
  subjectId: string;
  categoryId: string;
  goal: string;
  interests: string[];
}): Promise<KBTopic> {
  const subject = findSubject(args.cursus, args.subjectId);
  const category = subject?.categories.find((c) => c.id === args.categoryId);
  const categoryName = findCategoryName(args.cursus, args.subjectId, args.categoryId);
  if (!subject || !categoryName) return fallbackForCategory(args.subjectId, args.goal);

  const level = args.niveau ?? "VTU B.E. 5th Semester AIML (2022 Scheme)";
  const interests = args.interests.length ? args.interests.join(", ") : "AI & software systems";
  const syllabusLines = category?.topics?.length ? `Syllabus topics: ${category.topics.join("; ")}.\n` : "";

  const raw = await chat(
    SYSTEM,
    `Course: ${subject.code ? `${subject.code} — ` : ""}${subject.name}. Module/category: ${categoryName}.\n` +
      syllabusLines +
      `Academic Level: ${level}.\n` +
      `Student interests: ${interests}.\n` +
      `Generate the 3 progressive sub-skills now, in English.`,
    700,
    GEN_SCHEMA,
  );
  if (!raw) return fallbackForCategory(args.subjectId, args.goal);

  try {
    const data = Parsed.parse(JSON.parse(raw.text));
    const concepts: KBConcept[] = [];
    data.concepts.slice(0, 3).forEach((c, i) => {
      const idx = c.choices.findIndex((ch) => ch.trim().toLowerCase() === c.answer.trim().toLowerCase());
      if (idx < 0) return;
      const points = c.summary
        .split(/[.;]/)
        .map((s) => s.trim())
        .filter((s) => s.length > 3)
        .slice(0, 3);
      concepts.push({
        key: `gen${i}`,
        title: c.title.slice(0, 90),
        difficulty: difficultyFor(i),
        summary: c.summary.slice(0, 400),
        analogy: "",
        keyPoints: points.length ? points : [c.summary.slice(0, 120)],
        deeperBody: c.summary.slice(0, 400),
        questions: [
          {
            type: "mcq",
            prompt: c.question.slice(0, 300),
            choices: c.choices.map((ch) => ch.slice(0, 120)),
            correctIndex: idx,
            difficulty: difficultyFor(i),
          },
        ],
      });
    });

    if (concepts.length === 0) return fallbackForCategory(args.subjectId, args.goal);

    return {
      id: `cat:${args.subjectId}:${args.categoryId}`,
      match: [],
      goalTitle: `${categoryName} — ${subject.name}`,
      rationale: `Practice path on ${categoryName} (${subject.code ? `${subject.code} · ` : ""}${subject.name}).`,
      concepts,
    };
  } catch {
    return fallbackForCategory(args.subjectId, args.goal);
  }
}
