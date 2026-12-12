import { Suspense, lazy, useEffect, useMemo, useState, type KeyboardEvent } from "react";
import { useNavigate } from "react-router-dom";
import type {
  AggregateStats,
  CreateSessionRequest,
  CurriculumSubject,
  CurriculumTree,
  GoalPreset,
  SessionMode,
} from "../../shared/types";
import type { WorkspaceTab } from "../App";
import type { RuntimeInfo } from "../api";
import { cx } from "../util";
import Avatar from "./Avatar";
import type { Profile } from "./ProfileSetup";
import { ACCESSORY_UNLOCKS, levelFromXp } from "../utils/leveling";
import { EmptyState, Skeleton } from "./ui";

const CommunityTab = lazy(() => import("./CommunityTab"));
const EngineeringLabs = lazy(() => import("./EngineeringLabs"));
const EngineeringToolkit = lazy(() => import("./EngineeringToolkit"));
const ExamSimulator = lazy(() => import("./ExamSimulator"));
const GoalLauncher = lazy(() => import("./GoalLauncher"));
const LevelingTab = lazy(() => import("./LevelingTab"));

function TabSkeleton() {
  return (
    <div className="panel panel-pad space-y-4" aria-busy="true" aria-label="Loading module">
      <div className="flex items-center justify-between">
        <Skeleton className="h-5 w-44" />
        <Skeleton className="h-6 w-24 rounded-full" />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
      </div>
    </div>
  );
}

const TAB_ITEMS: [WorkspaceTab, string, string][] = [
  ["subjects", "Courses & Syllabus", "/"],
  ["toolkit", "Daily & CIE Toolkit", "/toolkit"],
  ["labs", "Engineering Labs", "/labs"],
  ["exam", "10-Mark Exam & RAG", "/exam"],
  ["autopilot", "AI Study Studio", "/autopilot"],
  ["levels", "Levels", "/levels"],
  ["community", "Community", "/community"],
];

export default function SubjectBrowser({
  activeTab,
  curriculum,
  curriculumLoading,
  curriculumError,
  onRetryCurriculum,
  presets,
  info,
  stats,
  starting,
  profile,
  onStartCategory,
  onStartGoal,
  onUpdateProfile,
}: {
  activeTab: WorkspaceTab;
  curriculum: CurriculumTree | null;
  curriculumLoading?: boolean;
  curriculumError?: Error | null;
  onRetryCurriculum?: () => void;
  presets: GoalPreset[];
  info: RuntimeInfo | null;
  stats: AggregateStats | null;
  starting: boolean;
  profile: Profile;
  onStartCategory: (a: {
    subjectId: string;
    categoryId: string;
    subjectName: string;
    categoryName: string;
    mode: SessionMode;
  }) => void;
  onStartGoal: (req: CreateSessionRequest) => void;
  onUpdateProfile: (p: Profile) => void;
}) {
  const navigate = useNavigate();
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (activeTab !== "subjects") setSubjectId(null);
  }, [activeTab]);

  const subjects = useMemo(() => curriculum?.vtu_aiml_5 ?? [], [curriculum]);
  const subject = subjects.find((s) => s.id === subjectId) ?? null;
  const level = levelFromXp(profile.xp);
  const nextUnlock = ACCESSORY_UNLOCKS.find((u) => u.level === level + 1);
  const totalCredits = useMemo(() => subjects.reduce((sum, s) => sum + (s.credits ?? 0), 0), [subjects]);

  const filteredSubjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return subjects;
    return subjects.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.code ?? "").toLowerCase().includes(q) ||
        (s.instructor ?? "").toLowerCase().includes(q) ||
        s.categories.some(
          (c) =>
            c.name.toLowerCase().includes(q) || (c.topics ?? []).some((t) => t.toLowerCase().includes(q)),
        ),
    );
  }, [subjects, query]);

  const handlePracticeFromToolkit = (
    s: CurriculumSubject,
    categoryId: string,
    categoryName: string,
    mode: SessionMode,
  ) => {
    onStartCategory({
      subjectId: s.id,
      categoryId,
      subjectName: s.code ? `${s.code} ${s.name}` : s.name,
      categoryName,
      mode,
    });
  };

  const onTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const nextIdx =
      e.key === "ArrowRight" ? (idx + 1) % TAB_ITEMS.length : (idx - 1 + TAB_ITEMS.length) % TAB_ITEMS.length;
    const [, , path] = TAB_ITEMS[nextIdx];
    navigate(path);
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-10">
      {/* Personalized VTU Engineer Hero Banner */}
      <div className="panel panel-pad mb-6 flex flex-col items-center justify-between gap-4 border-brand-100 bg-gradient-to-r from-white via-white to-brand-50/40 dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-brand-500/10 sm:flex-row">
        <div className="flex items-center gap-4">
          <Avatar config={profile.avatar} size={58} />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">
                Hi {profile.name}
              </h1>
              {profile.usn && (
                <span className="chip bg-slate-900 font-mono text-[11px] font-bold text-white dark:bg-slate-800">
                  {profile.usn}
                </span>
              )}
              <span className="chip border border-brand-200 bg-brand-50 text-brand-700 dark:border-brand-500/30 dark:bg-brand-500/15 dark:text-brand-200">
                Lv.{level} · {profile.xp} XP
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              B.E. AIML · VTU 5th Sem (2022 Scheme) · {subjects.length} Courses · {totalCredits} Credits
              {nextUnlock
                ? ` · Next unlock: "${nextUnlock.label}" at Lv.${nextUnlock.level}`
                : " · Max level unlocked"}
            </p>
          </div>
        </div>
        {stats && (
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="chip border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {stats.sessionsStarted} runs
            </span>
            <span className="chip border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {stats.conceptsMastered} mastered
            </span>
            <span className="chip border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {stats.remediationsInjected} adaptive reviews
            </span>
          </div>
        )}
      </div>

      {/* Navigation tabs synced with URL routes */}
      <div
        role="tablist"
        aria-label="VidyaLoop VTU workspace tabs"
        className="mx-auto mb-6 flex max-w-5xl flex-wrap gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80"
      >
        {TAB_ITEMS.map(([id, label, path], idx) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            onClick={() => {
              if (id === "subjects") setSubjectId(null);
              navigate(path);
            }}
            onKeyDown={(e) => onTabKeyDown(e, idx)}
            className={cx(
              "focus-ring flex-1 whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-semibold transition",
              activeTab === id
                ? "bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100"
                : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === "levels" ? (
        <Suspense fallback={<TabSkeleton />}>
          <LevelingTab xp={profile.xp} avatar={profile.avatar} />
        </Suspense>
      ) : activeTab === "community" ? (
        <Suspense fallback={<TabSkeleton />}>
          <CommunityTab profile={profile} onUpdateProfile={onUpdateProfile} />
        </Suspense>
      ) : activeTab === "labs" ? (
        <Suspense fallback={<TabSkeleton />}>
          <EngineeringLabs />
        </Suspense>
      ) : activeTab === "exam" ? (
        <Suspense fallback={<TabSkeleton />}>
          <ExamSimulator />
        </Suspense>
      ) : activeTab === "toolkit" ? (
        <Suspense fallback={<TabSkeleton />}>
          <EngineeringToolkit
            subjects={subjects}
            hasAccount={Boolean(profile.accountId)}
            onPracticeModule={handlePracticeFromToolkit}
          />
        </Suspense>
      ) : activeTab === "autopilot" ? (
        <Suspense fallback={<TabSkeleton />}>
          <GoalLauncher
            presets={presets}
            info={info}
            stats={stats}
            starting={starting}
            profileName={profile.name}
            embedded
            onStart={onStartGoal}
          />
        </Suspense>
      ) : !subject ? (
        <div className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Pick a VTU 5th Sem AIML course code, module, or lab phase to launch an adaptive tutoring loop.
            </p>
            <input
              type="search"
              aria-label="Search VTU courses, topics, or instructors"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search code (BCS502), topic, or instructor…"
              className="input sm:w-72"
            />
          </div>

          {curriculumError ? (
            <EmptyState
              title="Could not load VTU curriculum"
              description={curriculumError.message || "Check your server connection and try again."}
              actionLabel={onRetryCurriculum ? "Retry" : undefined}
              onAction={onRetryCurriculum}
              actionVariant="primary"
            />
          ) : curriculumLoading && subjects.length === 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-busy="true">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="panel panel-pad space-y-3">
                  <div className="flex justify-between">
                    <Skeleton className="h-5 w-16 rounded-full" />
                    <Skeleton className="h-5 w-14 rounded-full" />
                  </div>
                  <Skeleton className="h-5 w-4/5" />
                  <Skeleton className="h-3.5 w-1/2" />
                </div>
              ))}
            </div>
          ) : filteredSubjects.length === 0 ? (
            <EmptyState
              title={query ? `No courses matched "${query}"` : "No VTU courses loaded"}
              description={
                query
                  ? "Try searching by course code (e.g. BCS502), instructor name, or syllabus keyword."
                  : "No courses are currently available in this workspace."
              }
              actionLabel={query ? "Clear search" : onRetryCurriculum ? "Reload courses" : undefined}
              onAction={query ? () => setQuery("") : onRetryCurriculum}
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {filteredSubjects.map((s) => (
                <button
                  type="button"
                  key={s.id}
                  onClick={() => setSubjectId(s.id)}
                  className="panel panel-pad focus-ring group flex flex-col justify-between text-left transition hover:-translate-y-0.5 hover:shadow-lift"
                  style={{ borderTopColor: s.color, borderTopWidth: 3 }}
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      {s.code && (
                        <span className="chip bg-slate-900 !py-0.5 font-mono text-[10px] font-bold text-white dark:bg-slate-800">
                          {s.code}
                        </span>
                      )}
                      {s.courseType && (
                        <span className="chip bg-slate-100 !py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {s.courseType}
                          {s.credits ? ` · ${s.credits} Cr` : ""}
                        </span>
                      )}
                    </div>
                    <div className="mt-2 font-bold leading-snug text-slate-900 dark:text-slate-100">
                      {s.name}
                    </div>
                    {s.instructor && (
                      <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{s.instructor}</div>
                    )}
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span className="text-slate-400 dark:text-slate-500">
                      {s.categories.length} modules / phases
                    </span>
                    <span className="font-semibold text-brand-600 opacity-80 transition group-hover:opacity-100 dark:text-brand-400">
                      Open →
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="panel panel-pad space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setSubjectId(null)}
                className="btn-ghost !px-3 !py-1.5 text-xs"
              >
                ← All Courses
              </button>
              {subject.code && (
                <span className="chip bg-slate-900 font-mono text-xs font-bold text-white dark:bg-slate-800">
                  {subject.code}
                </span>
              )}
              <span className="font-bold text-slate-900 dark:text-slate-100" style={{ color: subject.color }}>
                {subject.name}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              {subject.courseType && (
                <span className="chip bg-slate-100 dark:bg-slate-800 dark:text-slate-300">
                  {subject.courseType}
                </span>
              )}
              {subject.instructor && <span>Instructor: {subject.instructor}</span>}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {subject.categories.map((c) => (
              <div
                key={c.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 transition hover:border-brand-200 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-brand-500/40"
              >
                <div>
                  <div className="text-sm font-bold text-slate-900 dark:text-slate-100">{c.name}</div>
                  {c.topics && c.topics.length > 0 && (
                    <ul className="mt-2 space-y-1">
                      {c.topics.map((t, idx) => (
                        <li key={idx} className="flex gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                          <span className="text-brand-500">•</span>
                          <span>{t}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={starting}
                    onClick={() =>
                      onStartCategory({
                        subjectId: subject.id,
                        categoryId: c.id,
                        subjectName: subject.code ? `${subject.code} ${subject.name}` : subject.name,
                        categoryName: c.name,
                        mode: "interactive",
                      })
                    }
                    className="btn-primary flex-1 !py-2 text-xs"
                  >
                    Practice Module
                  </button>
                  <button
                    type="button"
                    disabled={starting}
                    onClick={() =>
                      onStartCategory({
                        subjectId: subject.id,
                        categoryId: c.id,
                        subjectName: subject.code ? `${subject.code} ${subject.name}` : subject.name,
                        categoryName: c.name,
                        mode: "autopilot",
                      })
                    }
                    className="btn-ghost !px-3 !py-2 text-xs"
                    title="Watch the AI Tutor & Diagnostician walk through this module"
                  >
                    AI Walkthrough
                  </button>
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-400 dark:text-slate-500">
            Official VTU 2022 Scheme syllabus — grounded with textbook citations and SM-2 spaced repetition.
          </p>
        </div>
      )}
    </div>
  );
}
