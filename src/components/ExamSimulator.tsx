import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { VtuExamEvaluation } from "../../shared/types";
import type { VtuKnowledgeChunk } from "../../server/domain/vtuKnowledgeIndex";
import { api } from "../api";
import { cx } from "../util";
import { EmptyState } from "./ui";

export default function ExamSimulator() {
  const courseSelectId = useId();
  const noteCourseId = useId();
  const [courseFilter, setCourseFilter] = useState("ALL");
  const [selectedId, setSelectedId] = useState<string>("");
  const [answer, setAnswer] = useState("");
  const [evaluating, setEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState<VtuExamEvaluation | null>(null);
  const [extractedOcr, setExtractedOcr] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showModel, setShowModel] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  // RAG search & personal notes indexing state
  const [ragQuery, setRagQuery] = useState("");
  const [ragResults, setRagResults] = useState<VtuKnowledgeChunk[]>([]);
  const [ragError, setRagError] = useState<string | null>(null);
  const [myNotes, setMyNotes] = useState<VtuKnowledgeChunk[]>([]);
  const [noteCourse, setNoteCourse] = useState("BCS502");
  const [noteTitle, setNoteTitle] = useState("");
  const [noteText, setNoteText] = useState("");
  const [indexingNote, setIndexingNote] = useState(false);
  const [noteMsg, setNoteMsg] = useState<string | null>(null);
  const noteFileRef = useRef<HTMLInputElement | null>(null);

  const questionsQuery = useQuery({
    queryKey: ["exam", "questions", courseFilter],
    queryFn: () =>
      api.getExamQuestions(courseFilter === "ALL" ? undefined : courseFilter).then((r) => r.questions),
    staleTime: 5 * 60_000,
  });

  const notesQuery = useQuery({
    queryKey: ["rag", "notes"],
    queryFn: () => api.getRagNotes().then((r) => r.notes),
    retry: false,
    staleTime: 60_000,
  });

  useEffect(() => {
    if (notesQuery.data) setMyNotes(notesQuery.data);
  }, [notesQuery.data]);

  const questions = useMemo(() => questionsQuery.data ?? [], [questionsQuery.data]);

  useEffect(() => {
    if (questions.length > 0 && !questions.some((q) => q.id === selectedId)) {
      setSelectedId(questions[0].id);
    }
    setEvaluation(null);
    setExtractedOcr(null);
    setShowModel(false);
  }, [courseFilter, questions, selectedId]);

  const active = questions.find((q) => q.id === selectedId) ?? questions[0] ?? null;

  const handleGradeText = async () => {
    if (!active || answer.trim().length < 5) return;
    setEvaluating(true);
    setError(null);
    setExtractedOcr(null);
    try {
      const { evaluation: res } = await api.evaluateExam(active.id, answer);
      setEvaluation(res);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setEvaluating(false);
    }
  };

  const handlePhoto = async (file: File) => {
    if (!active) return;
    setEvaluating(true);
    setError(null);
    try {
      const { extractedText, evaluation: res } = await api.evaluateExamPhoto(active.id, file);
      setExtractedOcr(extractedText);
      setEvaluation(res);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setEvaluating(false);
    }
  };

  const handleRagSearch = async () => {
    if (!ragQuery.trim()) return;
    setRagError(null);
    try {
      const { chunks } = await api.ragSearch(ragQuery, courseFilter === "ALL" ? undefined : courseFilter);
      setRagResults(chunks);
    } catch (e) {
      setRagError((e as Error).message || "Could not search RAG index.");
    }
  };

  const handleIndexNoteText = async () => {
    if (noteTitle.trim().length < 2 || noteText.trim().length < 20) return;
    setIndexingNote(true);
    setNoteMsg(null);
    try {
      const res = await api.indexRagNoteText({
        courseCode: noteCourse,
        title: noteTitle.trim(),
        content: noteText.trim(),
      });
      setMyNotes((prev) => [...res.added, ...prev].slice(0, 60));
      setNoteTitle("");
      setNoteText("");
      setNoteMsg(`Indexed ${res.added.length} searchable chunk(s) into ${noteCourse}.`);
    } catch (e) {
      setNoteMsg((e as Error).message);
    } finally {
      setIndexingNote(false);
    }
  };

  const handleIndexNoteFile = async (file: File) => {
    const title = noteTitle.trim() || file.name.replace(/\.[^.]+$/, "");
    setIndexingNote(true);
    setNoteMsg(null);
    try {
      const res = await api.indexRagNoteFile(noteCourse, title, file);
      setMyNotes((prev) => [...res.added, ...prev].slice(0, 60));
      setNoteTitle("");
      setNoteMsg(`Extracted & indexed ${res.added.length} chunk(s) from ${file.name}.`);
    } catch (e) {
      setNoteMsg((e as Error).message);
    } finally {
      setIndexingNote(false);
    }
  };

  const handleDeleteNote = async (chunkId: string) => {
    try {
      await api.deleteRagNote(chunkId);
      setMyNotes((prev) => prev.filter((n) => n.id !== chunkId));
      setRagResults((prev) => prev.filter((n) => n.id !== chunkId));
    } catch (e) {
      setNoteMsg((e as Error).message || "Could not remove note.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="panel panel-pad space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="label">VTU SEE / CIE 10-Mark Exam Simulator</div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Rubric-Graded Long Answers &amp; Handwritten OCR
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor={courseSelectId} className="sr-only">
              Filter VTU exam papers by course
            </label>
            <select
              id={courseSelectId}
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              className="focus-ring rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="ALL">All VTU Exam Papers</option>
              <option value="BCS501">BCS501 · SE &amp; PM</option>
              <option value="BCS502">BCS502 · Computer Networks</option>
              <option value="BCS503">BCS503 · Theory of Computation</option>
              <option value="BAIL504">BAIL504 · Data Visualization Lab</option>
              <option value="BAI515A">BAI515A · Computer Vision</option>
              <option value="BAI586">BAI586 · Mini Project Viva</option>
              <option value="BRMK557">BRMK557 · RM &amp; IPR</option>
              <option value="BCS508">BCS508 · EVS &amp; E-Waste</option>
            </select>
          </div>
        </div>

        {questionsQuery.isError ? (
          <EmptyState
            title="Could not load exam questions"
            description={(questionsQuery.error as Error)?.message || "Try reloading the exam bank."}
            actionLabel="Retry"
            onAction={() => void questionsQuery.refetch()}
          />
        ) : active ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex flex-wrap items-center gap-2">
                <span className="chip bg-slate-900 font-mono text-[10px] font-bold text-white dark:bg-slate-800">
                  {active.courseCode}
                </span>
                <span className="chip bg-brand-50 text-[10px] font-semibold text-brand-700 dark:bg-brand-500/15 dark:text-brand-200">
                  {active.module}
                </span>
                <span className="chip bg-assessor/10 text-[10px] font-bold text-assessor">
                  {active.marks} Marks
                </span>
                <span className="ml-auto text-[11px] text-slate-400">{active.referenceSource}</span>
              </div>
              <p className="mt-2.5 text-sm font-semibold leading-relaxed text-slate-900 dark:text-slate-100">
                {active.question}
              </p>
            </div>

            <textarea
              aria-label="Your 10-mark exam answer"
              rows={5}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Write your 10-mark structured answer here (definitions, steps, comparisons, formulas)..."
              className="input rounded-xl p-3"
            />

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-primary flex-1"
                disabled={evaluating || answer.trim().length < 5}
                onClick={() => void handleGradeText()}
              >
                {evaluating ? "Grading against VTU rubric…" : "Grade Typed Answer (/10)"}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*,.pdf,application/pdf"
                className="hidden"
                aria-label="Upload handwritten answer photo or PDF"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handlePhoto(f);
                }}
              />
              <button
                type="button"
                className="btn-ghost"
                disabled={evaluating}
                onClick={() => fileRef.current?.click()}
              >
                Upload Photo / PDF (JPG / PNG / PDF)
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-diagnostician/30 bg-diagnostician/5 px-3 py-2 text-xs text-diagnostician"
              >
                {error}
              </div>
            )}

            {evaluation && (
              <div
                role="status"
                aria-live="polite"
                className="animate-slide-in space-y-3 rounded-xl border border-brand-200 bg-brand-50/30 p-4 dark:border-brand-500/30 dark:bg-brand-500/10"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {evaluation.feedback}
                  </div>
                  <span
                    className={cx(
                      "chip text-sm font-extrabold",
                      evaluation.marksAwarded >= 7
                        ? "bg-tutor/15 text-tutor"
                        : evaluation.marksAwarded >= 4
                          ? "bg-assessor/15 text-assessor"
                          : "bg-diagnostician/15 text-diagnostician",
                    )}
                  >
                    {evaluation.marksAwarded} / {evaluation.maxMarks} Marks
                  </span>
                </div>

                {evaluation.coveredPoints.length > 0 && (
                  <div>
                    <div className="label mb-1 !text-tutor">Rubric Points Covered</div>
                    <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-200">
                      {evaluation.coveredPoints.map((p, i) => (
                        <li key={i}>✓ {p}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {evaluation.missingPoints.length > 0 && (
                  <div>
                    <div className="label mb-1 !text-diagnostician">Missing for Full Marks</div>
                    <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-200">
                      {evaluation.missingPoints.map((p, i) => (
                        <li key={i}>→ {p}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {extractedOcr && (
                  <div className="rounded-lg border border-slate-200 bg-white p-2.5 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                    <span className="font-semibold">Extracted Text:</span> {extractedOcr}
                  </div>
                )}

                <button
                  type="button"
                  aria-expanded={showModel}
                  onClick={() => setShowModel((v) => !v)}
                  className="focus-ring rounded text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
                >
                  {showModel ? "Hide" : "Show"} VTU Model Answer
                </button>
                {showModel && (
                  <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                    {evaluation.modelAnswer}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : null}
      </div>

      {/* Textbook & PYQ Hybrid RAG Search */}
      <div className="panel panel-pad space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="label">VTU Hybrid RAG Search (BM25 + Trigram Vector + My Notes)</div>
          <span className="chip bg-brand-50 text-[10px] font-semibold text-brand-700 dark:bg-brand-500/15 dark:text-brand-200">
            {myNotes.length} personal note chunks indexed
          </span>
        </div>
        <div className="flex gap-2">
          <input
            aria-label="Search VTU RAG knowledge base"
            value={ragQuery}
            onChange={(e) => setRagQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && void handleRagSearch()}
            placeholder="Search any VTU concept (e.g. CRC, Pumping Lemma, McCall, HSI, EPR)..."
            className="input flex-1"
          />
          <button type="button" className="btn-primary !px-4" onClick={() => void handleRagSearch()}>
            Search Notes
          </button>
        </div>

        {ragError && (
          <p role="alert" className="text-xs text-diagnostician">
            {ragError}
          </p>
        )}

        {ragResults.length > 0 && (
          <div className="grid gap-2 sm:grid-cols-2">
            {ragResults.map((chunk) => (
              <div
                key={chunk.id}
                className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="chip bg-slate-900 font-mono text-[10px] text-white dark:bg-slate-800">
                      {chunk.courseCode}
                    </span>
                    <span
                      className={cx(
                        "chip text-[10px] font-semibold",
                        chunk.origin === "student_note"
                          ? "bg-tutor/15 text-tutor"
                          : "bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200",
                      )}
                    >
                      {chunk.origin === "student_note" ? "My Note" : "Textbook"}
                    </span>
                  </div>
                  <span className="truncate text-[10px] text-slate-400">
                    {typeof chunk.score === "number" ? `Score ${chunk.score}` : chunk.source}
                  </span>
                </div>
                <div className="mt-1.5 text-sm font-bold text-slate-900 dark:text-slate-100">
                  {chunk.title}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {chunk.content}
                </p>
                <div className="mt-1.5 truncate text-[10px] text-slate-400">{chunk.source}</div>
              </div>
            ))}
          </div>
        )}

        <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
          <div className="label mb-2">Index Your Own Module PDF / Photo / Notes into Personal RAG</div>
          <div className="grid gap-2 sm:grid-cols-4">
            <div>
              <label htmlFor={noteCourseId} className="sr-only">
                Note course code
              </label>
              <select
                id={noteCourseId}
                value={noteCourse}
                onChange={(e) => setNoteCourse(e.target.value)}
                className="focus-ring w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="BCS501">BCS501 · SE &amp; PM</option>
                <option value="BCS502">BCS502 · Networks</option>
                <option value="BCS503">BCS503 · TOC</option>
                <option value="BAIL504">BAIL504 · DV Lab</option>
                <option value="BAI515A">BAI515A · CV</option>
                <option value="BAI586">BAI586 · Mini Project</option>
                <option value="BRMK557">BRMK557 · RM &amp; IPR</option>
                <option value="BCS508">BCS508 · EVS</option>
              </select>
            </div>
            <input
              aria-label="Personal note title"
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Note title (e.g. Module 3 OSPF Notes)"
              className="input py-2 text-xs sm:col-span-2"
            />
            <div>
              <input
                ref={noteFileRef}
                type="file"
                accept="image/*,.pdf,application/pdf"
                className="hidden"
                aria-label="Upload PDF or image to personal RAG"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleIndexNoteFile(f);
                }}
              />
              <button
                type="button"
                className="btn-ghost w-full !py-2 text-xs"
                disabled={indexingNote}
                onClick={() => noteFileRef.current?.click()}
              >
                {indexingNote ? "Indexing…" : "Index PDF / Photo"}
              </button>
            </div>
          </div>
          <div className="mt-2 flex gap-2">
            <textarea
              aria-label="Personal note content"
              rows={2}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Or paste VTU module summary / PYQ notes here (20+ chars) to make them searchable above..."
              className="input flex-1 text-xs"
            />
            <button
              type="button"
              className="btn-primary !px-3 text-xs"
              disabled={indexingNote || noteTitle.trim().length < 2 || noteText.trim().length < 20}
              onClick={() => void handleIndexNoteText()}
            >
              Save Note
            </button>
          </div>
          {noteMsg && (
            <p role="status" className="mt-1.5 text-xs font-medium text-brand-700 dark:text-brand-300">
              {noteMsg}
            </p>
          )}
          {myNotes.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {myNotes.slice(0, 8).map((n) => (
                <span
                  key={n.id}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                    {n.courseCode}
                  </span>
                  <span className="max-w-[140px] truncate">{n.title}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${n.title}`}
                    onClick={() => void handleDeleteNote(n.id)}
                    className="focus-ring ml-1 rounded text-slate-400 hover:text-diagnostician"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
