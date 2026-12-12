import { useEffect, useState } from "react";
import type { SessionState } from "../../shared/types";
import { AGENT_META } from "../agents";
import { cx } from "../util";
import Avatar from "./Avatar";

export default function AssessmentPanel({
  session,
  submitting,
  onAnswer,
}: {
  session: SessionState;
  submitting: boolean;
  onAnswer: (questionId: string, answer: number | string) => void;
}) {
  const diag = AGENT_META.diagnostician;
  const question = session.pendingQuestions?.[0] ?? null;
  const evaln = session.lastEvaluation;
  const awaiting = session.status === "awaiting_input" && !!question;
  const [text, setText] = useState("");

  useEffect(() => {
    setText("");
  }, [question?.id]);

  // Keyboard shortcuts: press 1-4 or A-D to answer MCQs swiftly.
  useEffect(() => {
    if (!awaiting || submitting || !question || question.type !== "mcq" || !question.choices) return;
    const choiceCount = question.choices.length;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      const upper = e.key.toUpperCase();
      let idx = -1;
      if (e.key >= "1" && e.key <= "9") idx = Number(e.key) - 1;
      else if (upper >= "A" && upper <= "D") idx = upper.charCodeAt(0) - 65;
      if (idx >= 0 && idx < choiceCount) {
        e.preventDefault();
        onAnswer(question.id, idx);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [awaiting, submitting, question, onAnswer]);

  return (
    <div className="panel panel-pad">
      <div className="mb-3 flex items-center gap-2">
        {session.learner.avatar && <Avatar config={session.learner.avatar} size={22} />}
        <span className="label">Exercise</span>
        {question && (
          <span className="chip bg-slate-100 !py-0.5 text-[10px] capitalize text-slate-500 dark:bg-slate-800 dark:text-slate-300">
            {question.difficulty}
          </span>
        )}
        {awaiting && (
          <span className="chip ml-auto bg-assessor/10 !py-0.5 text-[10px] text-assessor">your turn</span>
        )}
      </div>

      {question ? (
        <div className="animate-slide-in">
          <p className="whitespace-pre-line text-sm font-semibold text-slate-800 dark:text-slate-100">
            {question.prompt}
          </p>

          {question.type === "mcq" && question.choices && (
            <div role="group" aria-label="Multiple choice options" className="mt-3 grid gap-2">
              {question.choices.map((choice, i) => {
                const letter = String.fromCharCode(65 + i);
                return (
                  <button
                    type="button"
                    key={i}
                    disabled={!awaiting || submitting}
                    aria-label={`Option ${letter}: ${choice}`}
                    onClick={() => onAnswer(question.id, i)}
                    className={cx(
                      "focus-ring rounded-lg border px-3 py-2.5 text-left text-sm transition",
                      awaiting
                        ? "border-slate-200 bg-white text-slate-700 hover:border-brand-400 hover:bg-brand-50 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:hover:border-brand-500 dark:hover:bg-brand-500/15"
                        : "border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500",
                    )}
                  >
                    <span className="mr-2 font-mono text-xs text-slate-400 dark:text-slate-500">
                      {letter}
                    </span>
                    {choice}
                  </button>
                );
              })}
              {awaiting && (
                <div className="text-[11px] text-slate-400 dark:text-slate-500">
                  Tip: press A–D or 1–{question.choices.length} to answer
                </div>
              )}
            </div>
          )}

          {question.type === "open" && awaiting && (
            <div className="mt-3 flex gap-2">
              <input
                aria-label="Your answer"
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && text.trim() && onAnswer(question.id, text)}
                placeholder="Type your answer…"
                className="input flex-1"
              />
              <button
                type="button"
                className="btn-primary !px-4"
                disabled={submitting || !text.trim()}
                onClick={() => onAnswer(question.id, text)}
              >
                Submit
              </button>
            </div>
          )}

          {!awaiting && session.mode === "autopilot" && (
            <div className="mt-3 text-xs text-slate-400 dark:text-slate-500">
              The demo student is answering…
            </div>
          )}
        </div>
      ) : (
        <div className="grid h-24 place-items-center text-sm text-slate-400 dark:text-slate-500">
          No exercise right now.
        </div>
      )}

      {evaln && (
        <div
          role="status"
          aria-live="polite"
          className={cx(
            "animate-slide-in mt-4 rounded-lg border p-3",
            evaln.correct
              ? "border-tutor/40 bg-tutor/5 dark:bg-tutor/10"
              : "border-diagnostician/40 bg-diagnostician/5 dark:bg-diagnostician/10",
          )}
        >
          <div className="flex items-center gap-2 text-sm font-semibold">
            <span style={{ color: evaln.correct ? AGENT_META.tutor.hex : diag.hex }}>
              {evaln.correct ? "✓ Correct" : "✕ Let's review this"}
            </span>
          </div>
          <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-200">{evaln.feedback}</p>
          {evaln.misconception && (
            <p className="mt-2 text-xs text-diagnostician">
              <span className="font-semibold">Common mistake:</span> {evaln.misconception}
            </p>
          )}
          {evaln.prerequisiteGap && (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold">To revisit:</span> {evaln.prerequisiteGap}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
