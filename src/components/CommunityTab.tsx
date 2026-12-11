import { useCallback, useEffect, useState } from "react";
import type { LeaderboardEntry, UserProfile } from "../../shared/types";
import { api } from "../api";
import Avatar from "./Avatar";
import type { Profile } from "./ProfileSetup";
import { levelFromXp } from "../utils/leveling";

export default function CommunityTab({
  profile,
  onUpdateProfile,
}: {
  profile: Profile;
  onUpdateProfile: (p: Profile) => void;
}) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [account, setAccount] = useState<UserProfile | null>(null);
  const [username, setUsername] = useState(
    profile.name
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, "")
      .slice(0, 16) || "vtu_engineer",
  );
  const [friendName, setFriendName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const { entries: list } = await api.leaderboard();
      setEntries(list);
      if (profile.accountId) {
        try {
          const { user } = await api.getCommunityMe();
          setAccount(user);
          if (profile.communityId !== user.id || profile.communityUsername !== user.username) {
            onUpdateProfile({ ...profile, communityId: user.id, communityUsername: user.username });
          }
        } catch {
          setAccount(null);
        }
      }
    } catch {
      /* ignore transient fetch errors */
    }
  }, [profile, onUpdateProfile]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleJoin = async () => {
    const clean = username.trim();
    if (!/^[a-zA-Z0-9_]{2,20}$/.test(clean)) {
      setError("Username must be 2-20 characters (letters, numbers, underscores).");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const { user } = await api.createCommunityUser({
        username: clean,
        displayName: profile.name,
        cursus: profile.cursus,
        interests: profile.interests,
        avatar: profile.avatar,
      });
      onUpdateProfile({
        ...profile,
        communityId: user.id,
        communityUsername: user.username,
      });
      setAccount(user);
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleAddFriend = async () => {
    if (!account?.id || !friendName.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const { user } = await api.addFriend(account.id, friendName.trim());
      setAccount(user);
      setFriendName("");
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {!profile.accountId ? (
        <div className="panel panel-pad">
          <div className="label mb-1">Verified VTU Leaderboard</div>
          <h3 className="text-lg font-bold text-slate-900">Sign in with your VTU USN to join</h3>
          <p className="mt-1 text-sm text-slate-500">
            Leaderboard handles and XP are cryptographically bound to verified VTU accounts so scores cannot
            be spoofed. Sign out and create a VTU Student ID to compete with classmates.
          </p>
        </div>
      ) : !account ? (
        <div className="panel panel-pad">
          <div className="label mb-1">Join the leaderboard</div>
          <h3 className="text-lg font-bold text-slate-900">Claim your VidyaLoop handle</h3>
          <p className="mt-1 text-sm text-slate-500">
            Your verified study XP ({profile.xp} XP) will sync automatically as you complete modules.
          </p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && void handleJoin()}
              placeholder="your_handle"
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            />
            <button className="btn-primary sm:w-44" disabled={busy} onClick={() => void handleJoin()}>
              {busy ? "Joining…" : "Claim handle"}
            </button>
          </div>
          {error && <p className="mt-2 text-xs text-diagnostician">{error}</p>}
        </div>
      ) : (
        <div className="panel panel-pad">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Avatar config={profile.avatar} size={42} />
              <div>
                <div className="font-bold text-slate-900">{profile.name}</div>
                <div className="text-xs text-slate-400">@{account.username}</div>
              </div>
            </div>
            <div className="chip border border-brand-200 bg-brand-50 text-brand-700">
              Level {levelFromXp(account.xp)} · {account.xp} XP
            </div>
          </div>

          <div className="mt-4 border-t border-slate-100 pt-4">
            <div className="label mb-2">Classmates &amp; Friends ({account.friends.length})</div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                value={friendName}
                onChange={(e) => setFriendName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && void handleAddFriend()}
                placeholder="Add classmate by handle…"
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              />
              <button
                className="btn-ghost sm:w-36"
                disabled={busy || !friendName.trim()}
                onClick={() => void handleAddFriend()}
              >
                Add classmate
              </button>
            </div>
            {error && <p className="mt-2 text-xs text-diagnostician">{error}</p>}
            {account.friends.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {account.friends.map((f) => (
                  <span key={f} className="chip border border-slate-200 bg-slate-50 text-slate-700">
                    @{f}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="panel panel-pad">
        <div className="mb-3 flex items-center justify-between">
          <span className="label">VTU AIML Leaderboard</span>
          <button
            className="text-xs font-semibold text-brand-600 hover:text-brand-700"
            onClick={() => void refresh()}
          >
            Refresh
          </button>
        </div>

        {entries.length === 0 ? (
          <div className="py-6 text-center text-sm text-slate-400">
            No learners on the leaderboard yet — be the first to join!
          </div>
        ) : (
          <div className="space-y-2">
            {entries.map((e, i) => (
              <div
                key={e.username}
                className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2"
              >
                <div className="flex items-center gap-3">
                  <span className="w-5 text-center text-xs font-bold text-slate-400">#{i + 1}</span>
                  <Avatar config={e.avatar} size={30} />
                  <div>
                    <div className="text-sm font-semibold text-slate-800">{e.displayName}</div>
                    <div className="text-[11px] text-slate-400">@{e.username}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-brand-600">{e.xp} XP</div>
                  <div className="text-[10px] text-slate-400">Lv.{levelFromXp(e.xp)}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
