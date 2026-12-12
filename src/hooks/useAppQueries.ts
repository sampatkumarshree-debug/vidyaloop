import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api";

export const queryKeys = {
  info: ["runtime", "info"] as const,
  presets: ["curriculum", "presets"] as const,
  curriculum: ["curriculum", "tree"] as const,
  stats: ["analytics", "stats"] as const,
  meVtu: ["auth", "me"] as const,
  session: (id: string) => ["session", id] as const,
  leaderboard: ["community", "leaderboard"] as const,
  communityMe: ["community", "me"] as const,
};

export function useAppQueries(hasStoredProfile: boolean) {
  const queryClient = useQueryClient();

  const infoQuery = useQuery({
    queryKey: queryKeys.info,
    queryFn: api.info,
    staleTime: 60_000,
  });

  const presetsQuery = useQuery({
    queryKey: queryKeys.presets,
    queryFn: () => api.presets().then((r) => r.presets),
    staleTime: 5 * 60_000,
  });

  const curriculumQuery = useQuery({
    queryKey: queryKeys.curriculum,
    queryFn: () => api.curriculum().then((r) => r.curriculum),
    staleTime: 5 * 60_000,
  });

  const statsQuery = useQuery({
    queryKey: queryKeys.stats,
    queryFn: () => api.stats().then((r) => r.stats),
    staleTime: 30_000,
  });

  const meQuery = useQuery({
    queryKey: queryKeys.meVtu,
    queryFn: () => api.meVtu().then((r) => r.account),
    enabled: !hasStoredProfile,
    retry: false,
    staleTime: 60_000,
  });

  const refreshStats = () => queryClient.invalidateQueries({ queryKey: queryKeys.stats });

  return {
    infoQuery,
    presetsQuery,
    curriculumQuery,
    statsQuery,
    meQuery,
    refreshStats,
  };
}
