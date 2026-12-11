import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import {
  deleteStudentRagNote,
  evaluateExamAnswer,
  getExamQuestions,
  hybridSearchVtuContext,
  indexStudentDocumentToRag,
  listStudentRagNotes,
} from "../domain/vtuKnowledgeIndex";
import { extractAccountId, requireAuth, type AuthRequest } from "../middleware/auth";
import { detectSupportedUpload, extractDocumentText } from "../services/documentExtractor";

export const examRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
});

examRouter.get("/exam/questions", (req, res) => {
  const course = typeof req.query.course === "string" ? req.query.course : undefined;
  res.json({ questions: getExamQuestions(course) });
});

examRouter.post("/exam/evaluate", async (req, res) => {
  const parsed = z
    .object({
      questionId: z.string().min(1),
      answer: z.string().trim().min(5).max(5000),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "provide questionId and at least 5 characters of answer text" });
  }
  const evaluation = await evaluateExamAnswer(parsed.data.questionId, parsed.data.answer);
  if (!evaluation) return res.status(404).json({ error: "exam question not found" });
  res.json({ evaluation });
});

examRouter.post("/exam/evaluate-photo", upload.single("file"), async (req, res) => {
  const questionId = typeof req.body?.questionId === "string" ? req.body.questionId : "";
  if (!questionId) return res.status(400).json({ error: "questionId is required" });
  if (!req.file) return res.status(400).json({ error: "no file uploaded" });

  const kind = detectSupportedUpload(req.file.mimetype, req.file.buffer, req.file.originalname);
  if (!kind) {
    return res.status(415).json({ error: "please upload a valid image (JPG, PNG, GIF, WEBP) or PDF file" });
  }

  const { text, ok } = await extractDocumentText(kind, req.file.buffer);
  if (!ok || text.length < 5) {
    return res.status(422).json({
      error:
        kind === "pdf"
          ? "no selectable text found in this PDF — upload a text-based PDF or a JPG/PNG photo"
          : "could not read handwriting clearly — upload a sharper photo",
    });
  }
  const evaluation = await evaluateExamAnswer(questionId, text);
  if (!evaluation) return res.status(404).json({ error: "exam question not found" });
  res.json({ extractedText: text, evaluation });
});

examRouter.get("/rag/search", async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q : "";
  const course = typeof req.query.course === "string" ? req.query.course : undefined;
  if (!q.trim() && !course) return res.json({ chunks: [] });
  const accountId = extractAccountId(req) ?? undefined;
  const chunks = await hybridSearchVtuContext(q, { courseCode: course, accountId, limit: 6 });
  res.json({ chunks });
});

examRouter.get("/rag/notes", requireAuth, async (req: AuthRequest, res) => {
  const notes = await listStudentRagNotes(req.authAccountId!);
  res.json({ notes });
});

examRouter.post("/rag/index-note", requireAuth, upload.single("file"), async (req: AuthRequest, res) => {
  const courseCode = typeof req.body?.courseCode === "string" ? req.body.courseCode.trim().toUpperCase() : "";
  const title = typeof req.body?.title === "string" ? req.body.title.trim() : "";

  if (!/^[A-Z]{2,5}[0-9]{3}[A-Z]?$/.test(courseCode)) {
    return res.status(400).json({ error: "valid VTU course code is required (e.g. BCS502, BAI515A)" });
  }
  if (!title || title.length < 2 || title.length > 100) {
    return res.status(400).json({ error: "note title must be 2-100 characters" });
  }

  let text = typeof req.body?.content === "string" ? req.body.content.trim() : "";
  let source = "Student Notes";

  if (req.file) {
    const kind = detectSupportedUpload(req.file.mimetype, req.file.buffer, req.file.originalname);
    if (!kind) {
      return res.status(415).json({ error: "please upload a valid image (JPG, PNG, GIF, WEBP) or PDF file" });
    }
    const extracted = await extractDocumentText(kind, req.file.buffer);
    if (!extracted.ok || extracted.text.length < 20) {
      return res.status(422).json({
        error:
          kind === "pdf"
            ? "could not extract selectable text from this PDF"
            : "could not extract enough readable text from this image",
      });
    }
    text = extracted.text;
    source = `${req.file.originalname || (kind === "pdf" ? "Uploaded PDF" : "Note Photo")} (My Notes)`;
  }

  if (text.length < 20 || text.length > 50_000) {
    return res.status(400).json({ error: "note text must be between 20 and 50,000 characters" });
  }

  const added = await indexStudentDocumentToRag(req.authAccountId!, { courseCode, title, source, text });
  const allNotes = await listStudentRagNotes(req.authAccountId!);
  res.status(201).json({ added, totalNotes: allNotes.length });
});

examRouter.delete("/rag/notes/:chunkId", requireAuth, async (req: AuthRequest, res) => {
  const removed = await deleteStudentRagNote(req.authAccountId!, req.params.chunkId);
  if (!removed) return res.status(404).json({ error: "note chunk not found" });
  res.json({ ok: true });
});
