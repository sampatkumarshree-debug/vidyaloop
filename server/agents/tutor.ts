import { chat } from "./llm";
import type { Difficulty, Lesson } from "../../shared/types";
import type { KBConcept } from "../domain/curriculum";
import { retrieveVtuContext } from "../domain/vtuKnowledgeIndex";

const TUTOR_SYSTEM =
  "You are VidyaLoop's Tutor agent, an expert VTU engineering professor. Explain one concept to a motivated B.E. AIML student in 110-150 words of clear plain text. No markdown headers, no preamble. Stay strictly consistent with the provided ground truth and textbook reference.";

function deepen(d: Difficulty): Difficulty {
  if (d === "intro") return "core";
  if (d === "core") return "advanced";
  return "advanced";
}

// The Tutor agent produces a lesson, enriched with VTU textbook RAG context.
export async function teach(kb: KBConcept, attempt: number): Promise<Lesson> {
  const level: Difficulty = attempt === 0 ? kb.difficulty : deepen(kb.difficulty);
  let body = attempt >= 1 ? kb.deeperBody : kb.summary;

  const refs = retrieveVtuContext(`${kb.title} ${kb.summary}`, undefined, 1);
  const refNote = refs[0] ? `Reference (${refs[0].source}): ${refs[0].content}` : "";

  const raw = await chat(
    TUTOR_SYSTEM,
    [
      `Concept: ${kb.title}`,
      attempt > 0
        ? "The learner struggled with this once. Re-teach it more concretely and address the likely confusion."
        : "The learner is seeing this for the first time.",
      `Ground truth (stay consistent): ${kb.summary} ${kb.deeperBody}`,
      refNote,
      `Helpful analogy you may reuse: ${kb.analogy}`,
      "Write the explanation now.",
    ]
      .filter(Boolean)
      .join("\n"),
    400,
  );
  if (raw && raw.text.trim().length > 40) body = raw.text.trim();

  const keyPoints = refs[0] ? [...kb.keyPoints, `Ref: ${refs[0].source}`] : kb.keyPoints;

  return {
    conceptId: kb.key,
    title: kb.title,
    level,
    body,
    keyPoints,
    analogy: kb.analogy,
  };
}
