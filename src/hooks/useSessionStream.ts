import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { AgentEvent, Lesson, SessionState, SessionSummary } from "../../shared/types";
import { api, streamSession, type StreamStatus } from "../api";
import type { Profile } from "../components/ProfileSetup";
import { computeSessionXp } from "../utils/leveling";
import { persistStoredProfile } from "../utils/profileStorage";
import { queryKeys } from "./useAppQueries";

function latestLessonFrom(events: AgentEvent[]): Lesson | null {
  for (let i = events.length - 1; i >= 0; i--) {
    if (events[i].type === "lesson" && events[i].data?.lesson) {
      return events[i].data!.lesson as Lesson;
    }
  }
  return null;
}

export interface UseSessionStreamOptions {
  sessionId?: string;
  onUpdateProfile: (updater: (cur: Profile | null) => Profile | null) => void;
}

export function useSessionStream({ sessionId, onUpdateProfile }: UseSessionStreamOptions) {
  const queryClient = useQueryClient();
  const [liveSession, setLiveSession] = useState<SessionState | null>(null);
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [streamStatus, setStreamStatus] = useState<StreamStatus | null>(null);
  const completedSyncedRef = useRef<string | null>(null);

  const sessionQuery = useQuery({
    queryKey: queryKeys.session(sessionId ?? ""),
    queryFn: () => api.getSession(sessionId!),
    enabled: Boolean(sessionId),
    retry: 1,
    staleTime: 0,
  });

  // Reset local state when switching session IDs.
  useEffect(() => {
    setLiveSession(null);
    setEvents([]);
    setLesson(null);
    completedSyncedRef.current = null;
  }, [sessionId]);

  // Seed state when initial GET /api/sessions/:id resolves (deep-linking & reload support).
  useEffect(() => {
    if (!sessionQuery.data) return;
    setLiveSession((cur) => cur ?? sessionQuery.data.session);
    setEvents((cur) => (cur.length > 0 ? cur : sessionQuery.data.events));
    setLesson((cur) => cur ?? latestLessonFrom(sessionQuery.data.events));
  }, [sessionQuery.data]);

  // Open SSE stream for live updates and XP/stats synchronization.
  useEffect(() => {
    if (!sessionId) {
      setStreamStatus(null);
      return;
    }

    const syncXpOnComplete = (completedSession: SessionState | null, summary?: SessionSummary) => {
      const targetId = completedSession?.id ?? sessionId;
      if (completedSyncedRef.current === targetId) return;
      completedSyncedRef.current = targetId;

      void queryClient.invalidateQueries({ queryKey: queryKeys.stats });

      let masteredCount = summary?.conceptsMastered ?? 0;
      let avgMastery = summary?.masteryAvg ?? 0;
      if (!summary && completedSession) {
        const mastered = completedSession.plan?.concepts.filter((c) => c.status === "mastered") ?? [];
        masteredCount = mastered.length;
        avgMastery = mastered.length ? mastered.reduce((sum, c) => sum + c.mastery, 0) / mastered.length : 0;
      }
      const earned = computeSessionXp(masteredCount, avgMastery);
      if (earned <= 0) return;

      let hadAccountId = false;
      onUpdateProfile((prev) => {
        if (!prev) return prev;
        hadAccountId = Boolean(prev.accountId);
        const optimistic = { ...prev, xp: prev.xp + earned };
        persistStoredProfile(optimistic);
        return optimistic;
      });

      if (hadAccountId) {
        api
          .meVtu()
          .then(({ account }) => {
            onUpdateProfile((cur) => {
              if (!cur) return cur;
              const synced = { ...cur, xp: account.xp };
              persistStoredProfile(synced);
              return synced;
            });
          })
          .catch(() => undefined);
      }
    };

    const close = streamSession(
      sessionId,
      (e) => {
        if (e.type === "snapshot") {
          const next = e.data?.session as SessionState | undefined;
          if (next && next.id === sessionId) {
            setLiveSession(next);
            queryClient.setQueryData(queryKeys.session(sessionId), (old: unknown) =>
              old && typeof old === "object"
                ? { ...(old as { session: SessionState; events: AgentEvent[] }), session: next }
                : old,
            );
          }
          return;
        }

        setEvents((prev) => (prev.some((item) => item.id === e.id) ? prev : [...prev, e]));
        if (e.type === "lesson" && e.data?.lesson) {
          setLesson(e.data.lesson as Lesson);
        }
        if (e.type === "run.complete") {
          const summary = e.data?.summary as SessionSummary | undefined;
          setLiveSession((prev) => {
            syncXpOnComplete(prev, summary);
            return prev;
          });
        }
      },
      setStreamStatus,
    );

    return close;
  }, [sessionId, onUpdateProfile, queryClient]);

  const session = liveSession ?? sessionQuery.data?.session ?? null;

  return {
    session,
    events,
    lesson,
    streamStatus,
    isLoading: Boolean(sessionId) && !session && sessionQuery.isLoading,
    error: sessionQuery.error as Error | null,
    refetch: sessionQuery.refetch,
  };
}
