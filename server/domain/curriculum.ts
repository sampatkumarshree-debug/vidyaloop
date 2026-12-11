import type { Difficulty } from "../../shared/types";
import { VTU_TOPICS } from "./vtuAiml5";

// ---------------------------------------------------------------------------
// Deterministic pedagogical knowledge base for VidyaLoop (VTU Engineering).
// Powers simulation mode (no API key required) and seeds verified ground truth
// when a live LLM is configured.
// ---------------------------------------------------------------------------

export interface KBQuestion {
  type: "mcq" | "open";
  prompt: string;
  choices?: string[];
  correctIndex?: number;
  expectedKeywords?: string[];
  difficulty: Difficulty;
  /** When set, a wrong answer here reveals this misconception by name. */
  targetsMisconception?: string;
}

export interface KBRemediation {
  title: string;
  summary: string;
  analogy: string;
  keyPoints: string[];
  question: KBQuestion;
}

export interface KBConcept {
  key: string;
  title: string;
  difficulty: Difficulty;
  summary: string;
  analogy: string;
  keyPoints: string[];
  /** Richer body used when the tutor re-teaches at a deeper level. */
  deeperBody: string;
  questions: KBQuestion[];
  /** The misconception name reported when this concept is failed. */
  misconception?: string;
  /** Human-readable prerequisite gap the diagnostician surfaces. */
  prerequisiteGap?: string;
  /** Optional remediation micro-concept injected before retrying. */
  remediation?: KBRemediation;
}

export interface KBTopic {
  id: string;
  match: string[];
  goalTitle: string;
  rationale: string;
  concepts: KBConcept[];
}

// ------------------------- CS Core: Recursion -------------------------------

const recursion: KBTopic = {
  id: "recursion",
  match: ["recursion", "recursive", "call stack"],
  goalTitle: "Understand recursion",
  rationale:
    "Recursion is best learned bottom-up: first what a function call really is, then the call stack that records them, then the two halves of every recursive definition, and finally tracing and comparing to iteration.",
  concepts: [
    {
      key: "function-call",
      title: "What a function call really is",
      difficulty: "intro",
      summary:
        "Calling a function pauses the current work, runs the function with its arguments, and resumes once it returns a value.",
      analogy:
        "Like pausing a recipe to follow a sub-recipe: you note where you stopped, make the sauce, then come back.",
      keyPoints: [
        "A call suspends the caller until the callee returns.",
        "Each call gets its own fresh set of local variables.",
        "The returned value flows back to where the call was made.",
      ],
      deeperBody:
        "Every call creates an activation record holding its arguments and locals. Two calls to the same function never share locals — that independence is exactly what makes recursion possible.",
      questions: [
        {
          type: "mcq",
          difficulty: "intro",
          prompt: "When a function calls another function, what happens to the caller?",
          choices: [
            "It is discarded and forgotten",
            "It is suspended and resumes after the callee returns",
            "It runs in parallel with the callee",
            "It restarts from the beginning afterwards",
          ],
          correctIndex: 1,
        },
      ],
    },
    {
      key: "call-stack",
      title: "The call stack",
      difficulty: "core",
      summary:
        "The call stack is the runtime's stack of paused calls. Each new call pushes a frame; each return pops one.",
      analogy: "A stack of plates: you add to the top and remove from the top, last-in first-out.",
      keyPoints: [
        "Each active call has a frame on the stack.",
        "Returning pops the top frame and resumes the one beneath.",
        "Unbounded recursion overflows the stack.",
      ],
      deeperBody:
        "Because frames are independent and ordered, you can read a recursion's state by reading the stack top-to-bottom. A missing base case never pops frames, so the stack grows until it overflows.",
      questions: [
        {
          type: "mcq",
          difficulty: "core",
          prompt: "In what order do call-stack frames return?",
          choices: ["First-in, first-out", "Last-in, first-out", "Random order", "All at once"],
          correctIndex: 1,
        },
      ],
    },
    {
      key: "base-case",
      title: "The base case",
      difficulty: "core",
      summary:
        "The base case is the condition where the function returns directly without recursing. It is what stops the recursion.",
      analogy: "Like the bottom step of a staircase: when you reach it, you stop going down.",
      keyPoints: [
        "Every recursion needs at least one base case.",
        "Without a reachable base case the recursion never ends.",
        "The recursive case must move toward the base case.",
      ],
      deeperBody:
        "A correct recursion guarantees that each recursive call strictly approaches a base case. If it does not, frames pile up forever and the stack overflows — the single most common recursion bug.",
      misconception: "Believing a recursive function will stop on its own without an explicit base case.",
      prerequisiteGap: "Why each recursive call must move closer to the base case",
      questions: [
        {
          type: "mcq",
          difficulty: "core",
          targetsMisconception: "missing-base-case",
          prompt: "A function calls itself on the same input every time, with no base case. What happens?",
          choices: [
            "It returns 0 by default",
            "It eventually stops on its own",
            "It recurses forever and overflows the stack",
            "The compiler fixes it automatically",
          ],
          correctIndex: 2,
        },
      ],
      remediation: {
        title: "Progress toward the base case",
        summary:
          "A recursion only terminates if every recursive call makes the problem strictly smaller, so it must reach the base case.",
        analogy: "Each call should take one real step down the staircase — never stay on the same step.",
        keyPoints: [
          "Identify what shrinks on each call (a counter, list length, range).",
          "Check that the shrinking quantity hits the base case.",
          "If nothing shrinks, the base case is unreachable.",
        ],
        question: {
          type: "mcq",
          difficulty: "core",
          prompt: "What guarantees a recursion reaches its base case?",
          choices: [
            "Calling itself with a strictly smaller input each time",
            "Using a faster computer",
            "Adding more base cases at the end",
            "Nothing — it is automatic",
          ],
          correctIndex: 0,
        },
      },
    },
    {
      key: "tracing",
      title: "Tracing a recursive call",
      difficulty: "advanced",
      summary:
        "Tracing means following each call and return by hand, building the stack down then collapsing it back up.",
      analogy: "Unrolling a scroll on the way down, then rolling it back up as answers return.",
      keyPoints: [
        "Write each call with its argument as you descend.",
        "Mark the base case where descent stops.",
        "Collapse upward, substituting each returned value.",
      ],
      deeperBody:
        "For factorial(3): 3*factorial(2) -> 3*(2*factorial(1)) -> 3*(2*(1)) = 6. The multiplication only resolves on the way back up, once the base case supplies the first concrete value.",
      questions: [
        {
          type: "mcq",
          difficulty: "advanced",
          prompt:
            "Tracing factorial(3) = 3 * factorial(2) = ..., when is the first multiplication actually computed?",
          choices: [
            "Immediately, before any recursion",
            "On the way back up, after the base case returns 1",
            "Never, it is symbolic",
            "Only if you use a loop",
          ],
          correctIndex: 1,
        },
      ],
    },
  ],
};

export const TOPICS: KBTopic[] = [...VTU_TOPICS, recursion];

// --------------------------- Generic goal builder ---------------------------

export function buildGenericTopic(goal: string): KBTopic {
  const subject = goal.replace(/^(learn|understand|master|study|how to)\s+/i, "").trim() || goal;
  const Subject = subject.charAt(0).toUpperCase() + subject.slice(1);
  return {
    id: "generic",
    match: [],
    goalTitle: goal,
    rationale: `A staged path to ${subject}: establish foundations, build core principles, examine how it works, apply it, then synthesize.`,
    concepts: [
      {
        key: "foundations",
        title: `Foundations of ${subject}`,
        difficulty: "intro",
        summary: `The essential vocabulary and mental model you need before studying ${subject} in depth.`,
        analogy: `Like learning the names of the pieces before playing the game of ${subject}.`,
        keyPoints: [
          `Define the core terms used in ${subject}.`,
          `Know the boundaries of what ${subject} covers.`,
          `Build a simple first mental model.`,
        ],
        deeperBody: `A solid foundation in ${subject} means you can state, in your own words, what problem it addresses and what its basic building blocks are.`,
        questions: [
          {
            type: "mcq",
            difficulty: "intro",
            prompt: `What should you secure first when learning ${subject}?`,
            choices: [
              "The most advanced applications",
              "The core vocabulary and a simple mental model",
              "Edge cases and exceptions",
              "Nothing in particular",
            ],
            correctIndex: 1,
          },
        ],
      },
      {
        key: "principles",
        title: `Core principles of ${subject}`,
        difficulty: "core",
        summary: `The handful of principles that most of ${subject} is built on.`,
        analogy: `The grammar rules behind the language of ${subject}.`,
        keyPoints: [
          `Identify the recurring principles in ${subject}.`,
          `See how principles connect to the foundations.`,
          `Spot where principles are commonly misapplied.`,
        ],
        deeperBody: `Mastery of ${subject} comes from internalizing a few principles deeply rather than memorizing many facts shallowly.`,
        misconception: `Treating ${subject} as a list of facts rather than a small set of connected principles.`,
        prerequisiteGap: `Connecting the principles of ${subject} back to its foundations`,
        questions: [
          {
            type: "mcq",
            difficulty: "core",
            targetsMisconception: "facts-not-principles",
            prompt: `What is the most durable way to master ${subject}?`,
            choices: [
              "Memorize as many isolated facts as possible",
              "Understand a few connected principles deeply",
              "Skip the basics entirely",
              "Only watch others do it",
            ],
            correctIndex: 1,
          },
        ],
        remediation: {
          title: `Principles over facts in ${subject}`,
          summary: `${Subject} is easier to retain when you anchor details to a few core principles rather than memorizing them in isolation.`,
          analogy: `Hang the facts on the hooks of the principles.`,
          keyPoints: [
            `Group related facts under a principle.`,
            `Re-derive details from principles when you forget them.`,
            `Test understanding by explaining the principle plainly.`,
          ],
          question: {
            type: "mcq",
            difficulty: "core",
            prompt: `Why anchor facts to principles when learning ${subject}?`,
            choices: [
              "It makes details easier to recall and re-derive",
              "It is slower but looks impressive",
              "Principles are irrelevant in practice",
              "It avoids ever needing examples",
            ],
            correctIndex: 0,
          },
        },
      },
      {
        key: "application",
        title: `Applying ${subject}`,
        difficulty: "advanced",
        summary: `Using the principles of ${subject} on a concrete, realistic problem.`,
        analogy: `Moving from rehearsal to a live performance of ${subject}.`,
        keyPoints: [
          `Translate a real problem into the terms of ${subject}.`,
          `Apply the relevant principle deliberately.`,
          `Check the result against the foundations.`,
        ],
        deeperBody: `Application is where understanding is proven: you select the right principle for a new situation in ${subject} and justify why.`,
        questions: [
          {
            type: "mcq",
            difficulty: "advanced",
            prompt: `What demonstrates real mastery of ${subject}?`,
            choices: [
              "Reciting definitions quickly",
              "Choosing and justifying the right principle on a new problem",
              "Avoiding new problems",
              "Memorizing one worked example",
            ],
            correctIndex: 1,
          },
        ],
      },
    ],
  };
}

// Pick the seed topic whose keywords best match the goal, else generic.
export function selectTopic(goal: string): KBTopic {
  const g = goal.toLowerCase();
  let best: { topic: KBTopic; score: number } | null = null;
  for (const topic of TOPICS) {
    const score = topic.match.reduce((acc, kw) => (g.includes(kw.toLowerCase()) ? acc + 1 : acc), 0);
    if (score > 0 && (!best || score > best.score)) best = { topic, score };
  }
  return best ? best.topic : buildGenericTopic(goal);
}
