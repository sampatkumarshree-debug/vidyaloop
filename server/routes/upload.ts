import { Router } from "express";
import multer from "multer";
import { loadSession, keys } from "../store/sessionStore";
import { getStore } from "../redis";
import {
  detectSupportedUpload,
  extractDocumentText,
  hasImageMagicBytes,
  hasPdfMagicBytes,
} from "../services/documentExtractor";
import { reviewDocument } from "../agents/reviewer";
import { emitEvent } from "../events";
import type { Blueprint } from "../agents/types";

export { hasImageMagicBytes, hasPdfMagicBytes };

export const uploadRouter = Router();

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
const SAFE_ID = /^[a-zA-Z0-9_-]{4,32}$/;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_BYTES },
});

// Upload a photo or PDF of the learner's work; extract text and have the
// Reviewer agent evaluate it against the concept currently being studied.
uploadRouter.post("/:id/document", upload.single("file"), async (req, res) => {
  const sessionId = req.params.id;
  if (!SAFE_ID.test(sessionId)) {
    return res.status(400).json({ error: "invalid session id" });
  }
  const session = await loadSession(sessionId);
  if (!session) return res.status(404).json({ error: "session not found" });
  if (!req.file) return res.status(400).json({ error: "no file uploaded" });

  const kind = detectSupportedUpload(req.file.mimetype, req.file.buffer, req.file.originalname);
  if (!kind) {
    return res.status(415).json({ error: "please upload a valid image (JPG, PNG, GIF, WEBP) or PDF file" });
  }

  const { text, ok } = await extractDocumentText(kind, req.file.buffer);

  const blueprint = await getStore().getJSON<Blueprint>(keys.blueprint(sessionId));
  const kb = blueprint?.concepts.find((c) => c.key === session.currentConceptId);

  const review = await reviewDocument(text, ok, kb?.title, kb?.keyPoints ?? []);

  await emitEvent({
    sessionId,
    agent: "diagnostician",
    type: "evaluation",
    title: `Reviewed your uploaded ${kind === "pdf" ? "PDF" : "work"}`,
    detail: review.verdict,
    data: { review },
  });

  res.json({ review });
});
