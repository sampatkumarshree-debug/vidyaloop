import { Suspense, lazy, useCallback, useEffect, useState, type ReactNode } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";
import { Toaster, toast } from "sonner";
import type { CreateSessionRequest, SessionMode } from "../shared/types";
import { NIVEAUX } from "../shared/types";
import { api } from "./api";
import Header from "./components/Header";
import type { Profile } from "./components/ProfileSetup";
import { ControlRoomSkeleton, DashboardSkeleton, EmptyState } from "./components/ui";
import { useAppQueries } from "./hooks/useAppQueries";
import { useSessionStream } from "./hooks/useSessionStream";
import { useTheme } from "./hooks/useTheme";
import { loadStoredProfile, persistStoredProfile } from "./utils/profileStorage";

const LoginPage = lazy(() => import("./components/LoginPage"));
const SubjectBrowser = lazy(() => import("./components/SubjectBrowser"));
const ControlRoom = lazy(() => import("./components/ControlRoom"));
const ProfileSetup = lazy(() => import("./components/ProfileSetup"));

export type WorkspaceTab = "subjects" | "toolkit" | "labs" | "exam" | "autopilot" | "levels" | "community";

function RequireProfile({
  profile,
  checkingAuth,
  children,
}: {
  profile: Profile | null;
  checkingAuth: boolean;
  children: ReactNode;
}) {
  const location = useLocation();
  if (!profile) {
    if (checkingAuth) return <DashboardSkeleton />;
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  return <>{children}</>;
}

function SessionRoute({
  profile,
  info,
  advanced,
  theme,
  onToggleTheme,
  onToggleAdvanced,
  onUpdateProfile,
  onLogout,
}: {
  profile: Profile;
  info: ReturnType<typeof useAppQueries>["infoQuery"]["data"];
  advanced: boolean;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onToggleAdvanced: () => void;
  onUpdateProfile: (updater: (cur: Profile | null) => Profile | null) => void;
  onLogout: () => void;
}) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const { session, events, lesson, streamStatus, isLoading, error, refetch } = useSessionStream({
    sessionId: id,
    onUpdateProfile,
  });

  const handleAnswer = useCallback(
    async (questionId: string, answer: number | string) => {
      if (!session) return;
      setSubmitting(true);
      try {
        await api.answer(session.id, questionId, answer);
      } catch (err) {
        toast.error((err as Error).message || "Failed to submit answer.");
      } finally {
        setSubmitting(false);
      }
    },
    [session],
  );

  const handleGoHome = useCallback(() => {
    navigate("/");
  }, [navigate]);

  return (
    <div className="min-h-full">
      <Header
        info={info ?? null}
        session={session}
        streamStatus={streamStatus}
        profile={profile}
        advanced={advanced}
        theme={theme}
        onToggleTheme={onToggleTheme}
        onToggleAdvanced={onToggleAdvanced}
        onEditProfile={() => navigate("/profile")}
        onGoHome={handleGoHome}
        onLogout={onLogout}
      />

      {isLoading ? (
        <ControlRoomSkeleton />
      ) : error || !session ? (
        <div className="mx-auto max-w-xl px-4 py-12">
          <EmptyState
            title="Session unavailable"
            description={error?.message || "This learning session may have expired or does not exist."}
            actionLabel="Retry loading"
            onAction={() => void refetch()}
            actionVariant="primary"
          />
          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={handleGoHome}
              className="focus-ring text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300"
            >
              ← Back to VTU dashboard
            </button>
          </div>
        </div>
      ) : (
        <Suspense fallback={<ControlRoomSkeleton />}>
          <ControlRoom
            session={session}
            events={events}
            lesson={lesson}
            submitting={submitting}
            advanced={advanced}
            onAnswer={handleAnswer}
            onRestart={handleGoHome}
          />
        </Suspense>
      )}
    </div>
  );
}

function NotFoundView({ onGoHome }: { onGoHome: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <EmptyState
        title="404 — Page not found"
        description="The VidyaLoop route you requested does not exist. Jump back to your VTU 5th Sem dashboard."
        actionLabel="Go to Dashboard"
        onAction={onGoHome}
        actionVariant="primary"
      />
    </div>
  );
}

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();

  const [profile, setProfile] = useState<Profile | null>(() => loadStoredProfile());
  const [starting, setStarting] = useState(false);
  const [advanced, setAdvanced] = useState(false);

  const { infoQuery, presetsQuery, curriculumQuery, statsQuery, meQuery, refreshStats } = useAppQueries(
    Boolean(profile),
  );

  // Restore authenticated VTU cookie session if localStorage was cleared.
  useEffect(() => {
    if (profile || !meQuery.data) return;
    const account = meQuery.data;
    const restored: Profile = {
      accountId: account.id,
      usn: account.usn,
      name: account.name,
      cursus: "vtu_aiml_5",
      niveau: account.niveau || NIVEAUX.vtu_aiml_5[0],
      interests: account.interests,
      avatar: account.avatar,
      xp: account.xp,
    };
    persistStoredProfile(restored);
    setProfile(restored);
  }, [profile, meQuery.data]);

  // Surface critical curriculum load failure with a toast + retry action.
  useEffect(() => {
    if (curriculumQuery.isError) {
      toast.error("Could not load VTU curriculum.", {
        id: "curriculum-load-error",
        action: { label: "Retry", onClick: () => void curriculumQuery.refetch() },
      });
    }
  }, [curriculumQuery.isError, curriculumQuery]);

  const saveProfile = useCallback((p: Profile) => {
    persistStoredProfile(p);
    if (p.accountId) {
      api
        .updateVtuProfile({ name: p.name, interests: p.interests, avatar: p.avatar })
        .catch((err) => toast.error((err as Error).message || "Could not sync profile to server."));
    }
    setProfile(p);
  }, []);

  const handleAuthenticated = useCallback(
    (p: Profile) => {
      saveProfile(p);
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from && from !== "/login" ? from : "/", { replace: true });
    },
    [saveProfile, location.state, navigate],
  );

  const handleLogout = useCallback(() => {
    api.logoutVtu().catch(() => undefined);
    persistStoredProfile(null);
    setProfile(null);
    toast.success("Signed out of VidyaLoop");
    navigate("/login", { replace: true });
  }, [navigate]);

  const handleStart = useCallback(
    async (req: CreateSessionRequest) => {
      setStarting(true);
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
        void refreshStats();
        navigate(`/session/${created.id}`);
      } catch (err) {
        toast.error((err as Error).message || "Could not start the session. Is the server running?");
      } finally {
        setStarting(false);
      }
    },
    [profile, navigate, refreshStats],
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

  const renderWorkspace = (tab: WorkspaceTab) => (
    <RequireProfile profile={profile} checkingAuth={meQuery.isLoading}>
      <div className="min-h-full">
        <Header
          info={infoQuery.data ?? null}
          profile={profile}
          advanced={advanced}
          theme={theme}
          onToggleTheme={toggleTheme}
          onToggleAdvanced={() => setAdvanced((v) => !v)}
          onEditProfile={() => navigate("/profile")}
          onGoHome={() => navigate("/")}
          onLogout={handleLogout}
        />
        <Suspense fallback={<DashboardSkeleton />}>
          {profile && (
            <SubjectBrowser
              activeTab={tab}
              curriculum={curriculumQuery.data ?? null}
              curriculumLoading={curriculumQuery.isLoading}
              curriculumError={curriculumQuery.error as Error | null}
              onRetryCurriculum={() => void curriculumQuery.refetch()}
              presets={presetsQuery.data ?? []}
              info={infoQuery.data ?? null}
              stats={statsQuery.data ?? null}
              starting={starting}
              profile={profile}
              onStartCategory={handleStartCategory}
              onStartGoal={handleStart}
              onUpdateProfile={saveProfile}
            />
          )}
        </Suspense>
      </div>
    </RequireProfile>
  );

  return (
    <>
      <Toaster richColors position="top-right" theme={theme} />
      <Routes>
        <Route
          path="/login"
          element={
            profile ? (
              <Navigate to="/" replace />
            ) : (
              <Suspense fallback={<DashboardSkeleton />}>
                <LoginPage onAuthenticated={handleAuthenticated} />
              </Suspense>
            )
          }
        />

        <Route path="/" element={renderWorkspace("subjects")} />
        <Route path="/toolkit" element={renderWorkspace("toolkit")} />
        <Route path="/labs" element={renderWorkspace("labs")} />
        <Route path="/exam" element={renderWorkspace("exam")} />
        <Route path="/autopilot" element={renderWorkspace("autopilot")} />
        <Route path="/levels" element={renderWorkspace("levels")} />
        <Route path="/community" element={renderWorkspace("community")} />

        <Route
          path="/profile"
          element={
            <RequireProfile profile={profile} checkingAuth={meQuery.isLoading}>
              {profile && (
                <div className="min-h-full">
                  <Header
                    info={infoQuery.data ?? null}
                    profile={profile}
                    advanced={advanced}
                    theme={theme}
                    onToggleTheme={toggleTheme}
                    onToggleAdvanced={() => setAdvanced((v) => !v)}
                    onEditProfile={() => navigate("/")}
                    onGoHome={() => navigate("/")}
                    onLogout={handleLogout}
                  />
                  <Suspense fallback={<DashboardSkeleton />}>
                    <ProfileSetup
                      initial={profile}
                      onDone={(updated) => {
                        saveProfile(updated);
                        toast.success("Profile updated");
                        navigate("/");
                      }}
                      onCancel={() => navigate("/")}
                    />
                  </Suspense>
                </div>
              )}
            </RequireProfile>
          }
        />

        <Route
          path="/session/:id"
          element={
            <RequireProfile profile={profile} checkingAuth={meQuery.isLoading}>
              {profile && (
                <SessionRoute
                  profile={profile}
                  info={infoQuery.data}
                  advanced={advanced}
                  theme={theme}
                  onToggleTheme={toggleTheme}
                  onToggleAdvanced={() => setAdvanced((v) => !v)}
                  onUpdateProfile={setProfile}
                  onLogout={handleLogout}
                />
              )}
            </RequireProfile>
          }
        />

        <Route path="*" element={<NotFoundView onGoHome={() => navigate("/")} />} />
      </Routes>
    </>
  );
}
