import { z } from "zod";
import { nanoid } from "nanoid";
import { chatJson } from "../agents/llm";
import { getStore } from "../redis";
import type { VtuExamEvaluation, VtuExamQuestion } from "../../shared/types";

// ---------------------------------------------------------------------------
// VTU 2022 Scheme Hybrid RAG Index (BM25 + Character Trigram Vector Similarity)
// & 10-Mark Exam Rubric Bank (BCS501-BCS508).
// Powers grounded textbook citations, per-student uploaded PDF/note indexing,
// and the VTU 10-Mark Exam Simulator.
// ---------------------------------------------------------------------------

export interface VtuKnowledgeChunk {
  id: string;
  courseCode: string;
  source: string;
  title: string;
  content: string;
  tags: string[];
  origin?: "textbook" | "student_note";
  score?: number;
}

export const VTU_KNOWLEDGE_CHUNKS: VtuKnowledgeChunk[] = [
  {
    id: "rag-bcs501-1",
    courseCode: "BCS501",
    source: "Pressman, Software Engineering: A Practitioner's Approach, Ch. 2-3",
    title: "Process Models & Agile Cost of Change",
    content:
      "Waterfall works when requirements are well-defined and stable. Spiral adds explicit risk analysis in every loop. Agile/XP flattens the exponential cost-of-change curve using short iterations, TDD, pair programming, and continuous refactoring.",
    tags: ["waterfall", "spiral", "agile", "xp", "process", "bcs501", "se&pm"],
  },
  {
    id: "rag-bcs501-2",
    courseCode: "BCS501",
    source: "Hughes & Cotterell, Software Project Management, Ch. 5 & McCall",
    title: "COCOMO Estimation & McCall Quality Factors",
    content:
      "COCOMO estimates effort E = a*(KLOC)^b in person-months. McCall's 11 quality factors fall into Product Operation (correctness, reliability, efficiency, integrity, usability), Product Revision (maintainability, flexibility, testability), and Product Transition (portability, reusability, interoperability).",
    tags: ["cocomo", "estimation", "mccall", "quality", "boehm", "bcs501"],
  },
  {
    id: "rag-bcs502-1",
    courseCode: "BCS502",
    source: "Behrouz Forouzan, Data Communications and Networking, Ch. 2 & 10",
    title: "TCP/IP Layering & CRC Error Detection",
    content:
      "TCP/IP layers encapsulate Message -> Segment -> Datagram -> Frame -> Bits. In CRC, the sender appends r zero bits (degree of G(x)), divides using modulo-2 XOR (no carries/borrows), and transmits data + remainder; a zero remainder at the receiver indicates no error.",
    tags: ["osi", "tcp/ip", "crc", "xor", "dll", "mac", "csma", "bcs502", "network"],
  },
  {
    id: "rag-bcs502-2",
    courseCode: "BCS502",
    source: "Behrouz Forouzan, Ch. 20 & Kurose/Ross Ch. 3",
    title: "Unicast Routing (RIP, OSPF, BGP) & TCP Congestion Control",
    content:
      "RIP uses Distance Vector Routing (Bellman-Ford, hop count max 15). OSPF uses Link State Routing (Dijkstra SPF within an AS). BGP uses Path Vector across ASes. TCP manages flow control via rwnd and congestion control via slow start, AIMD congestion avoidance, and fast retransmit.",
    tags: ["rip", "ospf", "bgp", "routing", "tcp", "udp", "congestion", "dns", "http", "bcs502"],
  },
  {
    id: "rag-bcs503-1",
    courseCode: "BCS503",
    source: "Hopcroft, Motwani, Ullman, Automata Theory, Ch. 2-4",
    title: "DFA/NFA Equivalence & Pumping Lemma",
    content:
      "Every NFA and ε-NFA has an equivalent DFA via subset construction, recognizing the exact class of Regular Languages. The Pumping Lemma is used exclusively to prove a language is NOT regular by contradiction: |xy| <= n, |y| >= 1, and xy^i z must stay in L.",
    tags: ["dfa", "nfa", "epsilon", "pumping lemma", "regular", "automata", "bcs503"],
  },
  {
    id: "rag-bcs503-2",
    courseCode: "BCS503",
    source: "Hopcroft, Motwani, Ullman, Ch. 5-9",
    title: "CFG, CNF, PDA & Turing Undecidability",
    content:
      "Context-Free Grammars generate CFLs accepted by Pushdown Automata (using a LIFO stack). Chomsky Normal Form restricts productions to A -> BC or A -> a. Turing Machines recognize Recursively Enumerable languages; the Halting Problem is RE but undecidable.",
    tags: ["cfg", "cnf", "pda", "turing", "undecidability", "bcs503"],
  },
  {
    id: "rag-bail504-1",
    courseCode: "BAIL504",
    source: "VTU BAIL504 Lab Manual (Tableau & Power BI)",
    title: "Tableau Dimensions/Measures & Power BI ETL",
    content:
      "Tableau treats categorical fields as Dimensions and numeric aggregations as Measures; Joins combine tables via Inner, Left, Right, and Full Outer joins. Power BI uses Power Query Editor for ETL cleaning before building Visual, Page, and Report-level filters and Slicers.",
    tags: ["tableau", "power bi", "power query", "joins", "slicers", "bail504", "visualization"],
  },
  {
    id: "rag-bai515a-1",
    courseCode: "BAI515A",
    source: "Gonzalez & Woods, Digital Image Processing, Ch. 3-6, 9",
    title: "Fourier Filtering, HSI Color & Morphology",
    content:
      "Spatial convolution equals frequency multiplication (Convolution Theorem). Periodic noise is removed via frequency notch filtering. HSI decouples Intensity from Hue/Saturation. Morphological Opening (Erode->Dilate) removes speckles; Closing (Dilate->Erode) fills holes.",
    tags: ["fourier", "hsi", "morphology", "erosion", "dilation", "segmentation", "bai515a", "vision"],
  },
  {
    id: "rag-bai586-1",
    courseCode: "BAI586",
    source: "VTU 2022 Scheme Mini Project Guidelines (BAI586)",
    title: "CIE Evaluation & 7-Chapter Report Guidelines",
    content:
      "BAI586 is a 100% CIE course split into Report (50%, batch uniform), Presentation (25%, individual), and Viva Voce (25%, individual). Reports follow 7 chapters: Introduction, Literature Survey, SRS, System Design (DFD/UML), Implementation, Results (Precision/Recall/F1), Conclusion.",
    tags: ["mini project", "srs", "dfd", "f1", "precision", "recall", "viva", "bai586"],
  },
  {
    id: "rag-brmk557-1",
    courseCode: "BRMK557",
    source: "Dipankar Deb / VTU BRMK557 Prescribed Text",
    title: "FFP Ethics, Patentability & Landmark IP Cases",
    content:
      "Research misconduct is FFP (Fabrication, Falsification, Plagiarism). Patents require Novelty, Inventive Step, and Industrial Applicability (20 years); Copyright protects original expression. Landmark Indian cases (Turmeric, Neem, Basmati) defeated foreign patents using documented traditional prior art.",
    tags: ["ffp", "plagiarism", "patent", "copyright", "turmeric", "basmati", "gi", "brmk557"],
  },
  {
    id: "rag-bcs508-1",
    courseCode: "BCS508",
    source: "VTU BCS508 Syllabus & MoEFCC E-Waste Rules 2022",
    title: "SDGs, Environmental Acts & E-Waste EPR",
    content:
      "Water Act (1974), Air Act (1981), and EPA (1986) anchor Indian environmental law. E-Waste Management Rules (2022) enforce Extended Producer Responsibility (EPR) to prevent Lead, Mercury, Cadmium, and PCB leaching from discarded electronics.",
    tags: ["sdg", "fluorosis", "epr", "e-waste", "epa 1986", "bcs508", "environmental"],
  },
];

const RAG_STOPWORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "from",
  "into",
  "that",
  "this",
  "only",
  "used",
  "using",
  "what",
  "how",
  "are",
  "was",
  "were",
  "can",
  "will",
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2 && !RAG_STOPWORDS.has(w));
}

function charTrigrams(text: string): Map<string, number> {
  const clean = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  const vec = new Map<string, number>();
  if (clean.length < 3) {
    if (clean) vec.set(clean, 1);
    return vec;
  }
  for (let i = 0; i <= clean.length - 3; i++) {
    const tri = clean.slice(i, i + 3);
    vec.set(tri, (vec.get(tri) ?? 0) + 1);
  }
  return vec;
}

function cosineTrigram(a: Map<string, number>, b: Map<string, number>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (const [k, v] of a) {
    normA += v * v;
    const bv = b.get(k);
    if (bv) dot += v * bv;
  }
  for (const v of b.values()) normB += v * v;
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? dot / denom : 0;
}

/**
 * Hybrid BM25 + Character Trigram Vector Similarity ranker over any chunk corpus.
 * Handles exact keywords, course codes, acronyms, and morphological variants
 * (e.g. "undecidable" matching "undecidability") deterministically with zero external calls.
 */
export function rankHybridChunks(
  chunks: VtuKnowledgeChunk[],
  query: string,
  courseCode?: string,
  limit = 4,
): VtuKnowledgeChunk[] {
  const qTokens = tokenize(query);
  const qVec = charTrigrams(query);
  const N = Math.max(1, chunks.length);

  // Document frequency for BM25 IDF
  const df = new Map<string, number>();
  const docs = chunks.map((c) => {
    const docText = `${c.courseCode} ${c.title} ${c.content} ${c.tags.join(" ")}`;
    const terms = tokenize(docText);
    const unique = new Set(terms);
    for (const t of unique) df.set(t, (df.get(t) ?? 0) + 1);
    return { chunk: c, docText, terms };
  });

  const avgLen = docs.reduce((s, d) => s + d.terms.length, 0) / N || 1;
  const k1 = 1.4;
  const b = 0.65;

  const scored = docs
    .map(({ chunk, docText, terms }) => {
      let bm25 = 0;
      const tf = new Map<string, number>();
      for (const t of terms) tf.set(t, (tf.get(t) ?? 0) + 1);

      for (const qt of qTokens) {
        const freq = tf.get(qt) ?? 0;
        const tagHit = chunk.tags.some((tag) => tag.includes(qt) || qt.includes(tag)) ? 1 : 0;
        if (freq === 0 && tagHit === 0) continue;
        const nq = df.get(qt) ?? 0;
        const idf = Math.log(1 + (N - nq + 0.5) / (nq + 0.5));
        const weightedFreq = freq + tagHit * 2.5;
        bm25 +=
          idf * ((weightedFreq * (k1 + 1)) / (weightedFreq + k1 * (1 - b + (b * terms.length) / avgLen)));
      }

      const trigramSim = qVec.size > 0 ? cosineTrigram(qVec, charTrigrams(docText)) : 0;
      const courseMatch = courseCode && chunk.courseCode.toLowerCase() === courseCode.toLowerCase();
      const courseBoost = courseMatch ? (qTokens.length > 0 ? 1.8 : 2.5) : 0;
      const rawScore = bm25 + trigramSim * 4.5 + courseBoost;

      if (qTokens.length > 0 && bm25 === 0 && trigramSim < 0.08 && !courseMatch) {
        return { chunk, score: 0 };
      }
      return {
        chunk: { ...chunk, origin: chunk.origin ?? "textbook", score: Math.round(rawScore * 100) / 100 },
        score: rawScore,
      };
    })
    .filter((x) => x.score > 0.15)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map((x) => x.chunk);
}

export function retrieveVtuContext(query: string, courseCode?: string, limit = 2): VtuKnowledgeChunk[] {
  return rankHybridChunks(VTU_KNOWLEDGE_CHUNKS, query, courseCode, limit);
}

const MAX_STUDENT_NOTE_CHUNKS = 60;
const CHUNK_CHAR_SIZE = 460;
const CHUNK_OVERLAP = 80;

function ragNotesKey(accountId: string): string {
  return `rag:notes:${accountId}`;
}

export function chunkDocumentText(text: string, maxChunks = 20): string[] {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return [];
  if (cleaned.length <= CHUNK_CHAR_SIZE) return [cleaned];

  const chunks: string[] = [];
  let start = 0;
  while (start < cleaned.length && chunks.length < maxChunks) {
    let end = Math.min(cleaned.length, start + CHUNK_CHAR_SIZE);
    if (end < cleaned.length) {
      const lastSpace = cleaned.lastIndexOf(" ", end);
      if (lastSpace > start + 220) end = lastSpace;
    }
    const piece = cleaned.slice(start, end).trim();
    if (piece.length >= 20) chunks.push(piece);
    if (end >= cleaned.length) break;
    start = Math.max(start + 120, end - CHUNK_OVERLAP);
  }
  return chunks;
}

export async function listStudentRagNotes(accountId: string): Promise<VtuKnowledgeChunk[]> {
  const saved = await getStore().getJSON<VtuKnowledgeChunk[]>(ragNotesKey(accountId));
  return Array.isArray(saved) ? saved : [];
}

export async function indexStudentDocumentToRag(
  accountId: string,
  input: { courseCode: string; title: string; source: string; text: string },
): Promise<VtuKnowledgeChunk[]> {
  const existing = await listStudentRagNotes(accountId);
  const parts = chunkDocumentText(input.text);
  const tokens = tokenize(`${input.courseCode} ${input.title} ${input.text}`);
  const freq = new Map<string, number>();
  for (const t of tokens) freq.set(t, (freq.get(t) ?? 0) + 1);
  const topTags = [...freq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([k]) => k);
  if (input.courseCode) topTags.unshift(input.courseCode.toLowerCase());

  const added: VtuKnowledgeChunk[] = parts.map((content, idx) => ({
    id: `note-${nanoid(8)}`,
    courseCode: input.courseCode.toUpperCase(),
    source: input.source,
    title: parts.length > 1 ? `${input.title} (Part ${idx + 1}/${parts.length})` : input.title,
    content,
    tags: [...new Set(topTags)],
    origin: "student_note",
  }));

  const combined = [...added, ...existing].slice(0, MAX_STUDENT_NOTE_CHUNKS);
  await getStore().setJSON(ragNotesKey(accountId), combined);
  return added;
}

export async function deleteStudentRagNote(accountId: string, chunkId: string): Promise<boolean> {
  const existing = await listStudentRagNotes(accountId);
  const filtered = existing.filter((c) => c.id !== chunkId);
  if (filtered.length === existing.length) return false;
  await getStore().setJSON(ragNotesKey(accountId), filtered);
  return true;
}

export async function hybridSearchVtuContext(
  query: string,
  options?: { courseCode?: string; accountId?: string; limit?: number },
): Promise<VtuKnowledgeChunk[]> {
  const extra = options?.accountId ? await listStudentRagNotes(options.accountId) : [];
  const corpus: VtuKnowledgeChunk[] = [
    ...VTU_KNOWLEDGE_CHUNKS.map((c) => ({ ...c, origin: "textbook" as const })),
    ...extra,
  ];
  return rankHybridChunks(corpus, query, options?.courseCode, options?.limit ?? 6);
}

export const VTU_EXAM_QUESTIONS: VtuExamQuestion[] = [
  {
    id: "exam-bcs501-1",
    courseCode: "BCS501",
    module: "Module 3 & 5",
    marks: 10,
    question:
      "Explain Extreme Programming (XP) practices and contrast how Agile controls the cost of change compared to the Waterfall model. Also list McCall's three software quality factor categories.",
    referenceSource: "VTU BCS501 Model Paper · Pressman Ch. 3 & McCall",
    rubricPoints: [
      "User stories / iterative planning and short sprint feedback",
      "Pair programming, test-driven development (TDD), and continuous refactoring",
      "Flat cost-of-change curve vs exponential late defect cost in Waterfall",
      "McCall categories: Product Operation, Product Revision, and Product Transition",
    ],
    modelAnswer:
      "Extreme Programming (XP) is an Agile methodology built around planning (user stories), designing simply (refactoring), coding (pair programming, continuous integration), and testing (TDD test-first). Because defects and changing requirements are caught every sprint, Agile flattens the exponential cost-of-change curve seen in sequential Waterfall projects. McCall groups software quality into Product Operation (correctness, reliability, efficiency, integrity, usability), Product Revision (maintainability, flexibility, testability), and Product Transition (portability, reusability, interoperability).",
  },
  {
    id: "exam-bcs502-1",
    courseCode: "BCS502",
    module: "Module 2 & 3",
    marks: 10,
    question:
      "Explain Cyclic Redundancy Check (CRC) error detection with sender/receiver steps, and compare Distance Vector Routing (RIP) vs Link State Routing (OSPF).",
    referenceSource: "VTU BCS502 SEE Pattern · Forouzan Ch. 10 & 20",
    rubricPoints: [
      "Append r zero bits (degree of generator G(x)) and divide using modulo-2 XOR",
      "Zero remainder at receiver implies no detectable error",
      "RIP uses Distance Vector / Bellman-Ford sharing neighbor vectors",
      "OSPF uses Link State / Dijkstra shortest path with full topology flooding",
    ],
    modelAnswer:
      "In CRC, the sender appends r = deg(G) zero bits to the dataword and performs modulo-2 (bitwise XOR) division by generator polynomial G(x). The r-bit remainder replaces the zeros to form the transmitted codeword. The receiver divides the received frame by G(x) using XOR; a zero remainder accepts the frame, while non-zero signals corruption. For intra-AS routing, RIP uses Distance Vector Routing (Bellman-Ford, periodic neighbor tables), whereas OSPF uses Link State Routing (floods link-state packets so every router computes shortest paths via Dijkstra's algorithm).",
  },
  {
    id: "exam-bcs503-1",
    courseCode: "BCS503",
    module: "Module 2 & 4",
    marks: 10,
    question:
      "State the Pumping Lemma for Regular Languages and outline how it proves L = {0^n 1^n | n >= 0} is not regular. Also state the allowed production forms in Chomsky Normal Form (CNF).",
    referenceSource: "VTU BCS503 SEE Pattern · Hopcroft & Ullman Ch. 4 & 7",
    rubricPoints: [
      "Pumping length n exists for any regular language L with |w| >= n",
      "Decomposition w = xyz with |xy| <= n and |y| >= 1 such that xy^i z in L",
      "Choosing w = 0^n 1^n forces y to contain only 0s; pumping i=0 or i=2 breaks balance",
      "CNF productions take form A -> BC (two variables) or A -> a (single terminal)",
    ],
    modelAnswer:
      "Assume for contradiction L = {0^n 1^n} is regular with pumping length n. Pick w = 0^n 1^n (|w| = 2n >= n). By the Pumping Lemma, w = xyz with |xy| <= n and |y| >= 1, so y lies strictly inside the leading 0s (y = 0^k, k >= 1). Pumping up (i = 2) yields xy^2z = 0^(n+k) 1^n which has more 0s than 1s and is not in L, contradicting regularity. In Chomsky Normal Form (CNF), every non-start production must be A -> BC (two non-terminals) or A -> a (one terminal).",
  },
  {
    id: "exam-bai515a-1",
    courseCode: "BAI515A",
    module: "Module 4 & 5",
    marks: 10,
    question:
      "Why is the HSI color model preferred over RGB for image enhancement? Define Morphological Opening and Closing and explain their physical effects on binary images.",
    referenceSource: "VTU BAI515A Model Paper · Gonzalez & Woods Ch. 6 & 9",
    rubricPoints: [
      "HSI decouples Intensity (I) from Hue (H) and Saturation (S)",
      "Equalizing RGB channels separately shifts colors; equalizing I preserves hue",
      "Opening = Erosion followed by Dilation (removes small bright noise/speckles)",
      "Closing = Dilation followed by Erosion (fills small dark holes and narrow gaps)",
    ],
    modelAnswer:
      "The HSI model decouples brightness (Intensity) from chromatic information (Hue and Saturation). Enhancing or histogram-equalizing RGB channels independently alters color ratios and causes hue distortion, whereas processing only Intensity in HSI keeps colors natural. In morphology, Opening (A ∘ B = (A ⊖ B) ⊕ B) applies erosion then dilation to smooth outer contours and remove small foreground speckles, while Closing (A • B = (A ⊕ B) ⊖ B) applies dilation then erosion to bridge narrow breaks and fill tiny internal holes.",
  },
  {
    id: "exam-brmk557-1",
    courseCode: "BRMK557",
    module: "Module 1, 3 & 5",
    marks: 10,
    question:
      "Explain the three forms of research misconduct (FFP), list the three criteria for patentability, and summarize how India defended traditional knowledge in the Turmeric patent case.",
    referenceSource: "VTU BRMK557 SEE Pattern",
    rubricPoints: [
      "FFP stands for Fabrication, Falsification, and Plagiarism",
      "Patentability criteria: Novelty, Inventive Step (Non-obviousness), Industrial Applicability",
      "CSIR challenged the US Turmeric wound-healing patent",
      "Presented documented Sanskrit/traditional Indian prior art defeating novelty",
    ],
    modelAnswer:
      "Core research misconduct is defined as FFP: Fabrication (making up data), Falsification (manipulating data/results), and Plagiarism (using another's work without attribution). For an invention to receive a patent it must satisfy Novelty, Inventive Step (Non-obviousness), and Industrial Applicability. In the landmark Turmeric patent case, India's CSIR successfully challenged a US patent on turmeric's wound-healing properties by submitting documented ancient Sanskrit and Indian medical texts as prior art, proving the claim lacked novelty.",
  },
  {
    id: "exam-bail504-1",
    courseCode: "BAIL504",
    module: "Exp 1–8 Viva",
    marks: 10,
    question:
      "Distinguish Tableau Dimensions vs Measures and Power BI Visual, Page, and Report-level filters. Explain the ETL steps performed in Power Query Editor for an HR Attrition dataset.",
    referenceSource: "VTU BAIL504 Lab Viva Pattern",
    rubricPoints: [
      "Dimensions are categorical/discrete fields; Measures are numeric/aggregated",
      "Power Query Editor handles CSV/Excel import, null removal, and type casting",
      "Visual filter scopes one chart, Page filter one tab, Report filter all pages",
      "HR KPIs include employee count, active employees, and attrition rate",
    ],
    modelAnswer:
      "In Tableau, Dimensions are qualitative discrete fields (Department, Region) that slice views, while Measures are quantitative fields aggregated automatically (SUM, AVG). In Power BI, Power Query Editor performs ETL before visualization—loading CSV/Excel sources, trimming headers, fixing column types, and removing nulls. Filter propagation follows three scopes: Visual-level (single chart), Page-level (entire tab), and Report-level (all pages). For the HR Attrition case study, dashboards pair KPI cards (total employees, attrition %, active staff) with department-wise breakdowns.",
  },
  {
    id: "exam-bai586-1",
    courseCode: "BAI586",
    module: "Phase 1–3 CIE Viva",
    marks: 10,
    question:
      "Outline the 7-chapter VTU Mini Project report structure, state the CIE evaluation weightage split, and explain why Precision, Recall, and F1-score are preferred over raw Accuracy on imbalanced AIML datasets.",
    referenceSource: "VTU BAI586 Guidelines",
    rubricPoints: [
      "CIE split: Report 50% (uniform), Presentation 25% (individual), Viva 25% (individual)",
      "7 chapters: Intro, Literature Survey, SRS, System Design, Implementation, Results, Conclusion",
      "Raw accuracy misleads when negative class dominates (majority-class trap)",
      "Precision, Recall, and F1-score measure positive-class detection quality",
    ],
    modelAnswer:
      "VTU BAI586 is evaluated purely through CIE: Project Report (50%, batch uniform), Presentation (25%, individual), and Viva Voce (25%, individual). The report spans seven chapters: Introduction, Literature Survey, System Requirements Specification (SRS), System Design (Architecture/DFD/UML), Implementation, Results, and Conclusion & Future Scope. On imbalanced datasets (e.g., fraud or disease detection), predicting only the majority class yields high accuracy but zero recall; Precision, Recall, and their harmonic mean F1-score expose true minority-class performance.",
  },
  {
    id: "exam-bcs508-1",
    courseCode: "BCS508",
    module: "Module 2 & 5",
    marks: 10,
    question:
      "Explain the health hazards of excess fluoride in drinking water and toxic metals in e-waste. Summarize India's Environment Protection Act (1986) and Extended Producer Responsibility (EPR) under E-Waste Rules 2022.",
    referenceSource: "VTU BCS508 SEE Pattern",
    rubricPoints: [
      "Excess fluoride causes dental and skeletal fluorosis",
      "E-waste leaches heavy metals such as Lead, Mercury, Cadmium, and PCBs",
      "Environment Protection Act (1986) serves as umbrella legislation alongside Water/Air Acts",
      "E-Waste Rules 2022 mandate Extended Producer Responsibility (EPR) recycling targets",
    ],
    modelAnswer:
      "Excess fluoride in groundwater causes dental fluorosis (mottled teeth) and skeletal fluorosis (bone/joint deformity). Unmanaged e-waste leaches toxic substances including Lead (neurotoxicity), Mercury (renal/brain damage), Cadmium, and PCBs into soil and water. The Environment Protection Act (1986) provides India's umbrella framework complementing the Water Act (1974) and Air Act (1981). Under the E-Waste Management Rules (2022), Extended Producer Responsibility (EPR) obligates electronics manufacturers to meet certified collection and safe recycling targets.",
  },
];

export function getExamQuestions(courseCode?: string): VtuExamQuestion[] {
  if (!courseCode) return VTU_EXAM_QUESTIONS;
  return VTU_EXAM_QUESTIONS.filter((q) => q.courseCode.toLowerCase() === courseCode.toLowerCase());
}

const ExamEvalSchema = z.object({
  marksAwarded: z.number().min(0).max(10),
  coveredPoints: z.array(z.string()),
  missingPoints: z.array(z.string()),
  feedback: z.string().min(5),
});

export async function evaluateExamAnswer(
  questionId: string,
  answerText: string,
): Promise<VtuExamEvaluation | null> {
  const q = VTU_EXAM_QUESTIONS.find((item) => item.id === questionId);
  if (!q) return null;

  const llmRes = await chatJson(
    'You are a VTU B.E. AIML semester exam evaluator grading a 10-mark answer against the official marking rubric. Return STRICT JSON: {"marksAwarded": number (0-10), "coveredPoints": string[], "missingPoints": string[], "feedback": string}.',
    [
      `Course: ${q.courseCode} (${q.module})`,
      `Question (${q.marks} marks): ${q.question}`,
      `Rubric Points: ${q.rubricPoints.join(" | ")}`,
      `Model Answer: ${q.modelAnswer}`,
      `Student Answer: ${answerText.slice(0, 3000)}`,
    ].join("\n"),
    ExamEvalSchema,
    500,
  );

  if (llmRes) {
    return {
      questionId: q.id,
      marksAwarded: Math.min(q.marks, Math.max(0, Math.round(llmRes.marksAwarded * 10) / 10)),
      maxMarks: q.marks,
      coveredPoints: llmRes.coveredPoints,
      missingPoints: llmRes.missingPoints,
      feedback: llmRes.feedback,
      modelAnswer: q.modelAnswer,
    };
  }

  // Deterministic rubric scorer: checks meaningful keyword hits per rubric point.
  const lower = answerText.toLowerCase();
  const coveredPoints: string[] = [];
  const missingPoints: string[] = [];

  for (const pt of q.rubricPoints) {
    const terms = pt
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 3 && !["with", "from", "into", "that", "only", "used", "using"].includes(w));
    const hits = terms.filter((t) => lower.includes(t)).length;
    const threshold = Math.max(1, Math.ceil(terms.length * 0.35));
    if (hits >= threshold) coveredPoints.push(pt);
    else missingPoints.push(pt);
  }

  const ratio = q.rubricPoints.length ? coveredPoints.length / q.rubricPoints.length : 0;
  const lengthBonus = answerText.trim().length >= 120 && coveredPoints.length > 0 ? 0.5 : 0;
  const marksAwarded = Math.min(q.marks, Math.round((ratio * (q.marks - 0.5) + lengthBonus) * 2) / 2);

  return {
    questionId: q.id,
    marksAwarded,
    maxMarks: q.marks,
    coveredPoints,
    missingPoints,
    feedback:
      coveredPoints.length === q.rubricPoints.length
        ? `Excellent VTU answer (${marksAwarded}/${q.marks}): all key rubric points addressed clearly.`
        : `Scored ${marksAwarded}/${q.marks}. Include the missing rubric points below for full 10-mark credit.`,
    modelAnswer: q.modelAnswer,
  };
}
