import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import type {
  AgentEvent,
  AggregateStats,
  CreateSessionRequest,
  CurriculumTree,
  GoalPreset,
  Lesson,
  SessionMode,
  SessionState,
} from "../shared/types";
import { NIVEAUX } from "../shared/types";
import { api, streamSession, type RuntimeInfo, type StreamStatus } from "./api";
import Header from "./components/Header";
import type { Profile } from "./components/ProfileSetup";
import { computeSessionXp } from "./utils/leveling";

const LoginPage = lazy(() => import("./components/LoginPage"));
const SubjectBrowser = lazy(() => import("./components/SubjectBrowser"));
const ControlRoom = lazy(() => import("./components/ControlRoom"));
const ProfileSetup = lazy(() => import("./components/ProfileSetup"));

function ViewLoader({ label = "Loading VidyaLoop workspace…" }: { label?: string }) {
  return (
    <div className="mx-auto my-12 max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
      <div className="mx-auto mb-3 h-7 w-7 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
      <p className="text-xs font-semibold text-slate-600">{label}</p>
    </div>
  );
}

const PROFILE_KEY = "vidyaloop.profile.v1";

function loadProfile(): Profile | null {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<Profile>;
    if (!p.name || !p.avatar || typeof p.avatar.skin !== "string" || !p.avatar.hair) {
      return null;
    }
    return {
      accountId: p.accountId,
      usn: p.usn,
      name: p.name,
      cursus: "vtu_aiml_5",
      niveau: NIVEAUX.vtu_aiml_5[0],
      interests: Array.isArray(p.interests) ? p.interests : [],
      avatar: p.avatar,
      xp: typeof p.xp === "number" ? p.xp : 0,
      communityId: p.communityId,
      communityUsername: p.communityUsername,
    };
  } catch {
    return null;
  }
}

export default function App() {
  const [info, setInfo] = useState<RuntimeInfo | null>(null);
  const [presets, setPresets] = useState<GoalPreset[]>([]);
  const [curriculum, setCurriculum] = useState<CurriculumTree | null>(null);
  const [stats, setStats] = useState<AggregateStats | null>(null);

  const [profile, setProfile] = useState<Profile | null>(() => loadProfile());
  const [editingProfile, setEditingProfile] = useState(false);

  const [session, setSession] = useState<SessionState | null>(null);
  const [streamStatus, setStreamStatus] = useState<StreamStatus | null>(null);
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [advanced, setAdvanced] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const refreshStats = useCallback(() => {
    api
      .stats()
      .then((r) => setStats(r.stats))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    api
      .info()
      .then(setInfo)
      .catch(() => undefined);
    api
      .presets()
      .then((r) => setPresets(r.presets))
      .catch(() => undefined);
    api
      .curriculum()
      .then((r) => setCurriculum(r.curriculum))
      .catch(() => undefined);
    refreshStats();

    // Restore authenticated VTU cookie session if localStorage was cleared.
    if (!loadProfile()) {
      api
        .meVtu()
        .then(({ account }) => {
          const restored: Profile = {
            accountId: account.id,
            usn: account.usn,
            name: account.name,
            cursus: "vtu_aiml_5",
            niveau: account.niveau,
            interests: account.interests,
            avatar: account.avatar,
            xp: account.xp,
          };
          localStorage.setItem(PROFILE_KEY, JSON.stringify(restored));
          setProfile(restored);
        })
        .catch(() => undefined);
    }
  }, [refreshStats]);

  useEffect(() => {
    if (!session?.id) {
      setStreamStatus(null);
      return;
    }
    const close = streamSession(
      session.id,
      (e) => {
        if (e.type === "snapshot") {
          const next = e.data?.session as SessionState | undefined;
          if (next) setSession((prev) => (prev && prev.id === next.id ? next : prev));
          return;
        }
        setEvents((prev) => [...prev, e]);
        if (e.type === "lesson" && e.data?.lesson) setLesson(e.data.lesson as Lesson);
        if (e.type === "run.complete") {
          refreshStats();
          setSession((prev) => {
            if (!prev) return prev;
            const mastered = prev.plan?.concepts.filter((c) => c.status === "mastered") ?? [];
            const avgMastery = mastered.length
              ? mastered.reduce((s, c) => s + c.mastery, 0) / mastered.length
              : 0;
            const earned = computeSessionXp(mastered.length, avgMastery);
            if (earned > 0) {
              setProfile((p) => {
                if (!p) return p;
                const updated = { ...p, xp: p.xp + earned };
                try {
                  localStorage.setItem(PROFILE_KEY, JSON.stringify(updated));
                } catch {
                  /* ignore storage errors */
                }
                if (p.accountId) {
                  // Server already credited XP authoritatively in orchestrator; sync canonical value.
                  api
                    .meVtu()
                    .then(({ account }) => {
                      setProfile((cur) => {
                        if (!cur) return cur;
                        const synced = { ...cur, xp: account.xp };
                        try {
                          localStorage.setItem(PROFILE_KEY, JSON.stringify(synced));
                        } catch {
                          /* ignore */
                        }
                        return synced;
                      });
                    })
                    .catch(() => undefined);
                }
                return updated;
              });
            }
            return prev;
          });
        }
      },
      setStreamStatus,
    );
    return close;
  }, [session?.id, refreshStats]);

  const saveProfile = useCallback((p: Profile) => {
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
    } catch {
      /* ignore storage errors */
    }
    if (p.accountId) {
      api.updateVtuProfile({ name: p.name, interests: p.interests, avatar: p.avatar }).catch(() => undefined);
    }
    setProfile(p);
    setEditingProfile(false);
  }, []);

  const handleLogout = useCallback(() => {
    api.logoutVtu().catch(() => undefined);
    try {
      localStorage.removeItem(PROFILE_KEY);
    } catch {
      /* ignore */
    }
    setSession(null);
    setEvents([]);
    setLesson(null);
    setEditingProfile(false);
    setProfile(null);
  }, []);

  const handleStart = useCallback(
    async (req: CreateSessionRequest) => {
      setStarting(true);
      setErrorBanner(null);
      try {
        const enriched: CreateSessionRequest = profile
          ? {
              ...req,
              learnerName: profile.name,
              interests: profile.interests,
              avatar: profile.avatar,
              cursus: "vtu_aiml_5",
              niveau: profile.niveau,
              accountId: profile.accountId,
            }
          : req;
        const { session: created } = await api.createSession(enriched);
        setEvents([]);
        setLesson(null);
        setSession(created);
      } catch (err) {
        setErrorBanner((err as Error).message || "Could not start the session. Is the server running?");
      } finally {
        setStarting(false);
      }
    },
    [profile],
  );

  const handleStartCategory = useCallback(
    (a: {
      subjectId: string;
      categoryId: string;
      subjectName: string;
      categoryName: string;
      mode: SessionMode;
    }) => {
      void handleStart({
        goal: `${a.categoryName} — ${a.subjectName}`,
        mode: a.mode,
        subjectId: a.subjectId,
        categoryId: a.categoryId,
      });
    },
    [handleStart],
  );

  const handleAnswer = useCallback(
    async (questionId: string, answer: number | string) => {
      if (!session) return;
      setSubmitting(true);
      setErrorBanner(null);
      try {
        await api.answer(session.id, questionId, answer);
      } catch (err) {
        setErrorBanner((err as Error).message || "Failed to submit answer.");
      } finally {
        setSubmitting(false);
      }
    },
    [session],
  );

  const handleRestart = useCallback(() => {
    setSession(null);
    setEvents([]);
    setLesson(null);
    setErrorBanner(null);
    refreshStats();
  }, [refreshStats]);

  if (!profile) {
    return (
      <Suspense fallback={<ViewLoader label="Loading VTU Portal…" />}>
        <LoginPage onAuthenticated={saveProfile} />
      </Suspense>
    );
  }

  if (editingProfile) {
    return (
      <div className="min-h-full">
        <Header
          info={info}
          session={session}
          streamStatus={streamStatus}
          profile={profile}
          advanced={advanced}
          onToggleAdvanced={() => setAdvanced((v) => !v)}
          onEditProfile={() => setEditingProfile(false)}
          onGoHome={() => {
            setEditingProfile(false);
            handleRestart();
          }}
          onLogout={handleLogout}
        />
        <Suspense fallback={<ViewLoader label="Loading profile editor…" />}>
          <ProfileSetup initial={profile} onDone={saveProfile} onCancel={() => setEditingProfile(false)} />
        </Suspense>
      </div>
    );
  }

  return (
    <div className="min-h-full">
      <Header
        info={info}
        session={session}
        streamStatus={streamStatus}
        profile={profile}
        advanced={advanced}
        onToggleAdvanced={() => setAdvanced((v) => !v)}
        onEditProfile={() => setEditingProfile(true)}
        onGoHome={handleRestart}
        onLogout={handleLogout}
      />

      {errorBanner && (
        <div className="mx-auto mt-3 flex max-w-5xl items-center justify-between gap-3 rounded-xl border border-diagnostician/30 bg-diagnostician/5 px-4 py-2.5 text-sm text-diagnostician">
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            className="text-xs font-semibold underline hover:no-underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {session ? (
        <Suspense fallback={<ViewLoader label="Opening Control Room…" />}>
          <ControlRoom
            session={session}
            events={events}
            lesson={lesson}
            submitting={submitting}
            advanced={advanced}
            onAnswer={handleAnswer}
            onRestart={handleRestart}
          />
        </Suspense>
      ) : (
        <Suspense fallback={<ViewLoader label="Loading VTU 5th Sem dashboard…" />}>
          <SubjectBrowser
            curriculum={curriculum}
            presets={presets}
            info={info}
            stats={stats}
            starting={starting}
            profile={profile}
            onStartCategory={handleStartCategory}
            onStartGoal={handleStart}
            onUpdateProfile={saveProfile}
          />
        </Suspense>
      )}
    </div>
  );
}
