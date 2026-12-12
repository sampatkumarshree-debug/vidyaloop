import type { SessionState } from "../../shared/types";
import type { RuntimeInfo, StreamStatus } from "../api";
import type { Theme } from "../hooks/useTheme";
import { cx } from "../util";
import Logo from "./Logo";
import Avatar from "./Avatar";
import type { Profile } from "./ProfileSetup";

function GearIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" />
      <path d="M12 20v2" />
      <path d="m4.93 4.93 1.41 1.41" />
      <path d="m17.66 17.66 1.41 1.41" />
      <path d="M2 12h2" />
      <path d="M20 12h2" />
      <path d="m6.34 17.66-1.41 1.41" />
      <path d="m19.07 4.93-1.41 1.41" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
  );
}

export default function Header({
  info,
  session,
  streamStatus,
  profile,
  advanced,
  theme,
  onToggleTheme,
  onToggleAdvanced,
  onEditProfile,
  onGoHome,
  onLogout,
}: {
  info: RuntimeInfo | null;
  session?: SessionState | null;
  streamStatus?: StreamStatus | null;
  profile?: Profile | null;
  advanced: boolean;
  theme?: Theme;
  onToggleTheme?: () => void;
  onToggleAdvanced: () => void;
  onEditProfile?: () => void;
  onGoHome?: () => void;
  onLogout?: () => void;
}) {
  return (
    <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 sm:px-6">
      <div className="flex items-center gap-2.5">
        <Logo onClick={onGoHome} />
        {profile && (
          <>
            <button
              type="button"
              onClick={onGoHome}
              className="focus-ring ml-1 flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-3 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700"
              title="Back to VTU dashboard"
            >
              <Avatar config={profile.avatar} size={28} />
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-100">{profile.name}</span>
              {profile.usn && (
                <span className="hidden rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-600 dark:bg-slate-700 dark:text-slate-200 sm:inline">
                  {profile.usn}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={onEditProfile}
              className="focus-ring grid h-8 w-8 place-items-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 hover:text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              title="VTU profile settings"
              aria-label="VTU profile settings"
            >
              <GearIcon />
            </button>
          </>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {session && streamStatus && session.status !== "completed" && (
          <span
            role="status"
            aria-live="polite"
            className={cx(
              "chip border",
              streamStatus === "live"
                ? "border-tutor/30 bg-tutor/5 text-tutor dark:bg-tutor/15"
                : "border-assessor/30 bg-assessor/5 text-assessor dark:bg-assessor/15",
            )}
          >
            <span
              className={cx(
                "h-1.5 w-1.5 rounded-full",
                streamStatus === "live" ? "bg-tutor animate-pulse-soft" : "bg-assessor",
              )}
            />
            {streamStatus === "live" ? "Live stream" : "Reconnecting…"}
          </span>
        )}

        {advanced && info && (
          <>
            <span className="chip border border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              <span className="label !text-[10px]">LLM</span>
              <span className={info.llmLive ? "text-tutor" : "text-slate-600 dark:text-slate-200"}>
                {info.llmLive ? info.provider : "simulation"}
              </span>
            </span>
            <span className="chip border border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              <span className="label !text-[10px]">storage</span>
              <span className="text-slate-600 dark:text-slate-200">{info.storeBackend}</span>
            </span>
          </>
        )}

        {onToggleTheme && (
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            aria-pressed={theme === "dark"}
            title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="focus-ring grid h-8 w-8 place-items-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700"
          >
            {theme === "dark" ? <SunIcon /> : <MoonIcon />}
          </button>
        )}

        {session ? (
          <>
            <button
              type="button"
              onClick={onToggleAdvanced}
              aria-pressed={advanced}
              className={cx(
                "focus-ring chip border transition",
                advanced
                  ? "border-brand-200 bg-brand-50 text-brand-700 dark:border-brand-500/40 dark:bg-brand-500/15 dark:text-brand-200"
                  : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700",
              )}
              title="See the AI agents working behind the scenes"
            >
              <span className={cx("h-2 w-2 rounded-full", advanced ? "bg-brand-600" : "bg-slate-300")} />
              Coach view
            </button>
            <button
              type="button"
              onClick={onGoHome}
              className="focus-ring chip border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              title="Exit current session"
            >
              ← Home
            </button>
          </>
        ) : (
          onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="focus-ring chip border border-slate-200 bg-white text-slate-600 transition hover:border-diagnostician/40 hover:text-diagnostician dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-diagnostician/50"
              title="Sign out"
            >
              Sign out
            </button>
          )
        )}
      </div>
    </header>
  );
}
