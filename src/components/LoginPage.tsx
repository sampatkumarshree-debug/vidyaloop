import { useState } from "react";
import type { AvatarConfig, HairStyle } from "../../shared/types";
import { NIVEAUX } from "../../shared/types";
import { api } from "../api";
import { cx } from "../util";
import Avatar, { CLOTHING_COLORS, HAIR_COLORS, HAIR_STYLES, SKIN_TONES, randomAvatar } from "./Avatar";
import type { Profile } from "./ProfileSetup";

type AuthMode = "login" | "register";

const ENGINEERING_INTERESTS = [
  "AI & ML",
  "Computer Vision",
  "Computer Networks",
  "Theory of Computation",
  "System Design",
  "Data Visualization",
  "Research & IPR",
  "Open Source",
];

const HAIR_LABEL: Record<HairStyle, string> = {
  short: "Short",
  long: "Long",
  buzz: "Buzz",
  ponytail: "Ponytail",
  curly: "Curly",
  bald: "Bald",
};

export default function LoginPage({ onAuthenticated }: { onAuthenticated: (p: Profile) => void }) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [usn, setUsn] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState<AvatarConfig>(() => randomAvatar());
  const [interests, setInterests] = useState<string[]>(["AI & ML", "Computer Vision"]);
  const [busy, setBusy] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleInterest = (tag: string) =>
    setInterests((cur) => (cur.includes(tag) ? cur.filter((t) => t !== tag) : [...cur, tag]));

  const handleLogin = async () => {
    const cleanUsn = usn.trim().toUpperCase();
    if (!cleanUsn || password.length < 4) {
      setError("Enter your VTU USN and password (at least 4 characters).");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const { account } = await api.loginVtu({ usn: cleanUsn, password });
      onAuthenticated({
        accountId: account.id,
        usn: account.usn,
        name: account.name,
        cursus: "vtu_aiml_5",
        niveau: account.niveau || NIVEAUX.vtu_aiml_5[0],
        interests: account.interests,
        avatar: account.avatar,
        xp: account.xp,
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async () => {
    const cleanUsn = usn.trim().toUpperCase();
    const cleanName = name.trim();
    if (!/^[A-Z0-9]{5,20}$/.test(cleanUsn)) {
      setError("Enter a valid VTU USN (e.g. 1XX22AI045).");
      return;
    }
    if (cleanName.length < 2) {
      setError("Enter your full name (at least 2 characters).");
      return;
    }
    if (password.length < 4) {
      setError("Choose a password with at least 4 characters.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const { account } = await api.registerVtu({
        usn: cleanUsn,
        name: cleanName,
        password,
        cursus: "vtu_aiml_5",
        niveau: NIVEAUX.vtu_aiml_5[0],
        interests,
        avatar,
      });
      onAuthenticated({
        accountId: account.id,
        usn: account.usn,
        name: account.name,
        cursus: "vtu_aiml_5",
        niveau: account.niveau,
        interests: account.interests,
        avatar: account.avatar,
        xp: account.xp,
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleGuestDemo = () => {
    onAuthenticated({
      usn: "VTU22AI001",
      name: "VTU Engineer",
      cursus: "vtu_aiml_5",
      niveau: NIVEAUX.vtu_aiml_5[0],
      interests: ["AI & ML", "Computer Vision"],
      avatar,
      xp: 0,
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 lg:grid lg:grid-cols-12">
      {/* Left Hero Panel: VTU Engineering Brand Showcase */}
      <aside className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 px-6 py-10 text-white sm:px-10 lg:col-span-6 lg:px-14 lg:py-14">
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage: "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.22) 1px, transparent 0)",
            backgroundSize: "24px 24px",
          }}
        />
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <svg width="38" height="38" viewBox="0 0 32 32" aria-hidden="true">
              <defs>
                <linearGradient id="login-vl-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#6366f1" />
                  <stop offset="100%" stopColor="#10b981" />
                </linearGradient>
              </defs>
              <rect width="32" height="32" rx="8" fill="url(#login-vl-grad)" />
              <path
                d="M9 16c0-2.7 2-4.6 4.4-4.6 1.8 0 3.1 1.2 4.1 2.7L16 15.9c-.7-1-1.4-1.8-2.6-1.8-1.1 0-1.9.8-1.9 1.9s.8 1.9 1.9 1.9c1.5 0 2.5-1.3 3.4-2.8.9-1.5 2-3.7 4.6-3.7 2.4 0 4.4 1.9 4.4 4.6s-2 4.6-4.4 4.6c-1.8 0-3.1-1.2-4.1-2.7l1.5-1.8c.7 1 1.4 1.8 2.6 1.8 1.1 0 1.9-.8 1.9-1.9s-.8-1.9-1.9-1.9c-1.5 0-2.5 1.3-3.4 2.8-.9 1.5-2 3.7-4.6 3.7C11 20.6 9 18.7 9 16z"
                fill="white"
              />
            </svg>
            <div>
              <div className="text-xl font-extrabold tracking-tight">VidyaLoop</div>
              <div className="text-xs text-indigo-200/80">VTU 2022 Scheme · B.E. AIML Portal</div>
            </div>
          </div>

          <div className="mt-10">
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              5th Semester AIML · Autonomous Study Workspace
            </span>
            <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-[42px]">
              Built for VTU Engineers.
              <span className="block bg-gradient-to-r from-indigo-300 to-emerald-300 bg-clip-text text-transparent">
                Master every module &amp; CIE.
              </span>
            </h1>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-slate-300 sm:text-base">
              An autonomous multi-agent study companion mapped directly to your VTU 5th Sem AIML syllabus
              (BCS501–BCS508) — combining adaptive tutoring, instant gap remediation, SGPA tracking, and daily
              exam prep.
            </p>
          </div>

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {[
              ["8 VTU Courses Mapped", "BCS501–BCS508 modules, DV Lab & Mini Project guidelines."],
              ["Emergent AI Tutor", "Diagnoses concept gaps & injects micro-lessons automatically."],
              ["Daily & CIE Toolkit", "Pomodoro timer, task queue, SGPA estimator & viva cheat sheets."],
              ["Notes OCR Reviewer", "Upload handwritten derivations or diagrams for instant review."],
            ].map(([title, desc]) => (
              <div
                key={title}
                className="rounded-xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm"
              >
                <div className="text-sm font-bold text-white">{title}</div>
                <div className="mt-1 text-xs leading-relaxed text-slate-300/85">{desc}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-5 text-xs text-slate-400">
          <span>VidyaLoop Engineering · VTU 5th Sem AIML</span>
          <span>Owner: Shree Sampthkumar</span>
        </div>
      </aside>

      {/* Right Auth Panel */}
      <main className="flex items-center justify-center bg-slate-50 px-4 py-10 dark:bg-slate-950 sm:px-8 lg:col-span-6">
        <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-lift dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          {/* Segmented Tabs */}
          <div className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            {(
              [
                ["login", "Student Sign In"],
                ["register", "New VTU Account"],
              ] as [AuthMode, string][]
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  setError(null);
                }}
                className={cx(
                  "rounded-lg py-2.5 text-sm font-semibold transition",
                  mode === m ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700",
                )}
              >
                {label}
              </button>
            ))}
          </div>

          {mode === "login" ? (
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                void handleLogin();
              }}
            >
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">Welcome back, Engineer</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Sign in with your VTU USN to resume your modules, XP, and daily tasks.
                </p>
              </div>

              <div>
                <label className="label">VTU USN</label>
                <input
                  value={usn}
                  onChange={(e) => setUsn(e.target.value.toUpperCase())}
                  placeholder="e.g. 1XX22AI045"
                  autoComplete="username"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm uppercase text-slate-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                />
              </div>

              <div>
                <label className="label">Password</label>
                <div className="relative mt-1">
                  <input
                    type={showPass ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 pr-16 text-sm text-slate-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 hover:text-slate-600"
                  >
                    {showPass ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {error && (
                <div className="rounded-lg border border-diagnostician/30 bg-diagnostician/5 px-3 py-2 text-xs text-diagnostician">
                  {error}
                </div>
              )}

              <button type="submit" disabled={busy} className="btn-primary w-full py-3">
                {busy ? "Signing in…" : "Sign in to VTU Workspace →"}
              </button>

              <div className="relative py-2">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center text-[11px] uppercase tracking-wide">
                  <span className="bg-white px-2 text-slate-400">or instant access</span>
                </div>
              </div>

              <button type="button" onClick={handleGuestDemo} className="btn-ghost w-full py-2.5 text-xs">
                Explore as Guest VTU Student
              </button>
            </form>
          ) : (
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                void handleRegister();
              }}
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">Create VTU Student ID</h2>
                  <p className="mt-0.5 text-xs text-slate-500">B.E. AIML · 5th Semester (2022 Scheme)</p>
                </div>
                <div className="flex items-center gap-2">
                  <Avatar config={avatar} size={46} />
                  <button
                    type="button"
                    onClick={() => setAvatar(randomAvatar())}
                    className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                    title="Randomize avatar"
                  >
                    Shuffle
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label">Full Name</label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Shree Sampthkumar"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                  />
                </div>
                <div>
                  <label className="label">VTU USN</label>
                  <input
                    value={usn}
                    onChange={(e) => setUsn(e.target.value.toUpperCase())}
                    placeholder="e.g. 1XX22AI045"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm uppercase outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                  />
                </div>
              </div>

              <div>
                <label className="label">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 4 characters"
                  autoComplete="new-password"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                />
              </div>

              {/* Compact Avatar Customizer */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="label">Avatar Style</span>
                  <div className="flex flex-wrap gap-1">
                    {HAIR_STYLES.map((h) => (
                      <button
                        type="button"
                        key={h}
                        onClick={() => setAvatar((a) => ({ ...a, hair: h }))}
                        className={cx(
                          "rounded px-2 py-0.5 text-[11px] font-medium transition",
                          avatar.hair === h
                            ? "bg-brand-600 text-white"
                            : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100",
                        )}
                      >
                        {HAIR_LABEL[h]}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] font-semibold text-slate-400 mr-1">Skin</span>
                    {SKIN_TONES.slice(0, 5).map((s) => (
                      <button
                        type="button"
                        key={s}
                        onClick={() => setAvatar((a) => ({ ...a, skin: s }))}
                        className={cx(
                          "h-5 w-5 rounded-full ring-2 ring-offset-1",
                          avatar.skin === s ? "ring-brand-600" : "ring-transparent",
                        )}
                        style={{ background: s }}
                        aria-label={s}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] font-semibold text-slate-400 mr-1">Hair</span>
                    {HAIR_COLORS.slice(0, 5).map((c) => (
                      <button
                        type="button"
                        key={c}
                        onClick={() => setAvatar((a) => ({ ...a, hairColor: c }))}
                        className={cx(
                          "h-5 w-5 rounded-full ring-2 ring-offset-1",
                          avatar.hairColor === c ? "ring-brand-600" : "ring-transparent",
                        )}
                        style={{ background: c }}
                        aria-label={c}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] font-semibold text-slate-400 mr-1">Tee</span>
                    {CLOTHING_COLORS.slice(0, 5).map((c) => (
                      <button
                        type="button"
                        key={c}
                        onClick={() => setAvatar((a) => ({ ...a, shirt: c }))}
                        className={cx(
                          "h-5 w-5 rounded ring-2 ring-offset-1",
                          avatar.shirt === c ? "ring-brand-600" : "ring-transparent",
                        )}
                        style={{ background: c }}
                        aria-label={c}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <div className="label mb-1.5">Engineering Interests</div>
                <div className="flex flex-wrap gap-1.5">
                  {ENGINEERING_INTERESTS.map((tag) => (
                    <button
                      type="button"
                      key={tag}
                      onClick={() => toggleInterest(tag)}
                      className={cx(
                        "chip border text-[11px] transition",
                        interests.includes(tag)
                          ? "border-brand-400 bg-brand-50 text-brand-700"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
                      )}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <div className="rounded-lg border border-diagnostician/30 bg-diagnostician/5 px-3 py-2 text-xs text-diagnostician">
                  {error}
                </div>
              )}

              <button type="submit" disabled={busy} className="btn-primary w-full py-3">
                {busy ? "Creating VTU Profile…" : "Create Account & Enter Workspace →"}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
