import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api";
import { queryKeys } from "../hooks/useAppQueries";
import Avatar from "./Avatar";
import type { Profile } from "./ProfileSetup";
import { levelFromXp } from "../utils/leveling";
import { EmptyState } from "./ui";

export default function CommunityTab({
  profile,
  onUpdateProfile,
}: {
  profile: Profile;
  onUpdateProfile: (p: Profile) => void;
}) {
  const queryClient = useQueryClient();
  const [username, setUsername] = useState(
    profile.name
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, "")
      .slice(0, 16) || "vtu_engineer",
  );
  const [friendName, setFriendName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const leaderboardQuery = useQuery({
    queryKey: queryKeys.leaderboard,
    queryFn: () => api.leaderboard().then((r) => r.entries),
    staleTime: 30_000,
  });

  const communityMeQuery = useQuery({
    queryKey: queryKeys.communityMe,
    queryFn: () => api.getCommunityMe().then((r) => r.user),
    enabled: Boolean(profile.accountId),
    retry: false,
    staleTime: 60_000,
  });

  const account = communityMeQuery.data ?? null;
  const entries = leaderboardQuery.data ?? [];

  useEffect(() => {
    if (!account) return;
    if (profile.communityId !== account.id || profile.communityUsername !== account.username) {
      onUpdateProfile({ ...profile, communityId: account.id, communityUsername: account.username });
    }
  }, [account, profile, onUpdateProfile]);

  const refreshAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.leaderboard }),
      profile.accountId
        ? queryClient.invalidateQueries({ queryKey: queryKeys.communityMe })
        : Promise.resolve(),
    ]);
  };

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
      queryClient.setQueryData(queryKeys.communityMe, user);
      await queryClient.invalidateQueries({ queryKey: queryKeys.leaderboard });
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
      queryClient.setQueryData(queryKeys.communityMe, user);
      setFriendName("");
      await queryClient.invalidateQueries({ queryKey: queryKeys.leaderboard });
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
          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Sign in with your VTU USN to join
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Leaderboard handles and XP are cryptographically bound to verified VTU accounts so scores cannot
            be spoofed. Sign out and create a VTU Student ID to compete with classmates.
          </p>
        </div>
      ) : !account ? (
        <div className="panel panel-pad">
          <div className="label mb-1">Join the leaderboard</div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Claim your VidyaLoop handle
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Your verified study XP ({profile.xp} XP) will sync automatically as you complete modules.
          </p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <input
              aria-label="Choose your VidyaLoop community handle"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && void handleJoin()}
              placeholder="your_handle"
              className="input flex-1"
            />
            <button
              type="button"
              className="btn-primary sm:w-44"
              disabled={busy}
              onClick={() => void handleJoin()}
            >
              {busy ? "Joining…" : "Claim handle"}
            </button>
          </div>
          {error && (
            <p role="alert" className="mt-2 text-xs text-diagnostician">
              {error}
            </p>
          )}
        </div>
      ) : (
        <div className="panel panel-pad">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Avatar config={profile.avatar} size={42} />
              <div>
                <div className="font-bold text-slate-900 dark:text-slate-100">{profile.name}</div>
                <div className="text-xs text-slate-400">@{account.username}</div>
              </div>
            </div>
            <div className="chip border border-brand-200 bg-brand-50 text-brand-700 dark:border-brand-500/30 dark:bg-brand-500/15 dark:text-brand-200">
              Level {levelFromXp(account.xp)} · {account.xp} XP
            </div>
          </div>

          <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="label mb-2">Classmates &amp; Friends ({account.friends.length})</div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                aria-label="Classmate handle to add"
                value={friendName}
                onChange={(e) => setFriendName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && void handleAddFriend()}
                placeholder="Add classmate by handle…"
                className="input flex-1"
              />
              <button
                type="button"
                className="btn-ghost sm:w-36"
                disabled={busy || !friendName.trim()}
                onClick={() => void handleAddFriend()}
              >
                Add classmate
              </button>
            </div>
            {error && (
              <p role="alert" className="mt-2 text-xs text-diagnostician">
                {error}
              </p>
            )}
            {account.friends.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {account.friends.map((f) => (
                  <span
                    key={f}
                    className="chip border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    @{f}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-xs text-slate-400 dark:text-slate-500">
                No classmates added yet. Enter a friend&apos;s handle above to study together.
              </p>
            )}
          </div>
        </div>
      )}

      <div className="panel panel-pad">
        <div className="mb-3 flex items-center justify-between">
          <span className="label">VTU AIML Leaderboard</span>
          <button
            type="button"
            className="focus-ring rounded text-xs font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400"
            onClick={() => void refreshAll()}
          >
            Refresh
          </button>
        </div>
        {leaderboardQuery.isError ? (
          <EmptyState
            title="Could not load leaderboard"
            description={(leaderboardQuery.error as Error)?.message || "Please try refreshing in a moment."}
            actionLabel="Retry"
            onAction={() => void leaderboardQuery.refetch()}
          />
        ) : entries.length === 0 ? (
          <EmptyState
            title="Leaderboard is empty"
            description="Claim your VTU handle and complete your first module to take #1 on the board."
          />
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {entries.map((entry, idx) => (
              <div key={entry.username} className="flex items-center justify-between gap-3 py-2.5">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="w-5 text-center font-mono text-xs font-bold text-slate-400">
                    #{idx + 1}
                  </span>
                  <Avatar config={entry.avatar} size={32} />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                      {entry.displayName}
                    </div>
                    <div className="text-[11px] text-slate-400">@{entry.username}</div>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-sm font-bold text-brand-600 dark:text-brand-400">{entry.xp} XP</div>
                  <div className="text-[10px] text-slate-400">Lv. {levelFromXp(entry.xp)}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
