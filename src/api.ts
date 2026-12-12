import type {
  AgentEvent,
  AggregateStats,
  AvatarConfig,
  CreateSessionRequest,
  CurriculumTree,
  Cursus,
  GoalPreset,
  LeaderboardEntry,
  SessionState,
  SpacedReviewItem,
  StudentWorkspace,
  UploadResponse,
  UserProfile,
  VtuExamEvaluation,
  VtuExamQuestion,
  VtuStudentAccount,
} from "../shared/types";
import type { VtuKnowledgeChunk } from "../server/domain/vtuKnowledgeIndex";

export interface RuntimeInfo {
  provider: string;
  llmLive: boolean;
  storeBackend: string;
  maxRunSteps: number;
}

async function jget<T>(url: string): Promise<T> {
  const res = await fetch(url, { credentials: "same-origin" });
  if (!res.ok) throw new Error(`GET ${url} -> ${res.status}`);
  return res.json() as Promise<T>;
}

async function jsend<T>(method: "POST" | "PATCH" | "PUT", url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(data?.error ?? `${method} ${url} -> ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  info: () => jget<RuntimeInfo>("/api/info"),
  presets: () => jget<{ presets: GoalPreset[] }>("/api/presets"),
  curriculum: () => jget<{ curriculum: CurriculumTree }>("/api/curriculum"),
  stats: () => jget<{ stats: AggregateStats }>("/api/stats"),
  getSession: (id: string) =>
    jget<{ session: SessionState; events: AgentEvent[] }>(`/api/sessions/${encodeURIComponent(id)}`),
  createSession: (body: CreateSessionRequest) =>
    jsend<{ session: SessionState }>("POST", "/api/sessions", body),
  answer: (id: string, questionId: string, answer: number | string) =>
    jsend<{ ok: boolean }>("POST", `/api/sessions/${id}/answer`, { questionId, answer }),
  uploadDocument: async (id: string, file: File): Promise<UploadResponse> => {
    const form = new FormData();
    form.append("file", file);
    const res = await fetch(`/api/sessions/${id}/document`, {
      method: "POST",
      credentials: "same-origin",
      body: form,
    });
    if (!res.ok) {
      const detail = await res.json().catch(() => ({ error: res.statusText }));
      throw new Error(detail.error ?? `upload failed (${res.status})`);
    }
    return res.json() as Promise<UploadResponse>;
  },
  registerVtu: (body: {
    usn: string;
    name: string;
    password: string;
    cursus: Cursus;
    niveau: string;
    interests: string[];
    avatar: AvatarConfig;
  }) => jsend<{ account: VtuStudentAccount }>("POST", "/api/auth/register", body),
  loginVtu: (body: { usn: string; password: string }) =>
    jsend<{ account: VtuStudentAccount }>("POST", "/api/auth/login", body),
  meVtu: () => jget<{ account: VtuStudentAccount }>("/api/auth/me"),
  logoutVtu: () => jsend<{ ok: boolean }>("POST", "/api/auth/logout"),
  updateVtuProfile: (body: Partial<Pick<VtuStudentAccount, "name" | "interests" | "avatar">>) =>
    jsend<{ account: VtuStudentAccount }>("PATCH", "/api/auth/profile", body),
  getWorkspace: () => jget<{ workspace: StudentWorkspace }>("/api/student/workspace"),
  saveWorkspace: (ws: StudentWorkspace) =>
    jsend<{ workspace: StudentWorkspace }>("PUT", "/api/student/workspace", ws),
  getDueReviews: () => jget<{ due: SpacedReviewItem[]; totalTracked: number }>("/api/student/review-due"),
  getExamQuestions: (course?: string) =>
    jget<{ questions: VtuExamQuestion[] }>(
      course ? `/api/exam/questions?course=${encodeURIComponent(course)}` : "/api/exam/questions",
    ),
  evaluateExam: (questionId: string, answer: string) =>
    jsend<{ evaluation: VtuExamEvaluation }>("POST", "/api/exam/evaluate", { questionId, answer }),
  evaluateExamPhoto: async (
    questionId: string,
    file: File,
  ): Promise<{ extractedText: string; evaluation: VtuExamEvaluation }> => {
    const form = new FormData();
    form.append("questionId", questionId);
    form.append("file", file);
    const res = await fetch("/api/exam/evaluate-photo", {
      method: "POST",
      credentials: "same-origin",
      body: form,
    });
    if (!res.ok) {
      const detail = await res.json().catch(() => ({ error: res.statusText }));
      throw new Error(detail.error ?? `photo grading failed (${res.status})`);
    }
    return res.json() as Promise<{ extractedText: string; evaluation: VtuExamEvaluation }>;
  },
  ragSearch: (q: string, course?: string) =>
    jget<{ chunks: VtuKnowledgeChunk[] }>(
      `/api/rag/search?q=${encodeURIComponent(q)}${course ? `&course=${encodeURIComponent(course)}` : ""}`,
    ),
  getRagNotes: () => jget<{ notes: VtuKnowledgeChunk[] }>("/api/rag/notes"),
  indexRagNoteText: (body: { courseCode: string; title: string; content: string }) =>
    jsend<{ added: VtuKnowledgeChunk[]; totalNotes: number }>("POST", "/api/rag/index-note", body),
  indexRagNoteFile: async (
    courseCode: string,
    title: string,
    file: File,
  ): Promise<{ added: VtuKnowledgeChunk[]; totalNotes: number }> => {
    const form = new FormData();
    form.append("courseCode", courseCode);
    form.append("title", title);
    form.append("file", file);
    const res = await fetch("/api/rag/index-note", {
      method: "POST",
      credentials: "same-origin",
      body: form,
    });
    if (!res.ok) {
      const detail = await res.json().catch(() => ({ error: res.statusText }));
      throw new Error(detail.error ?? `note indexing failed (${res.status})`);
    }
    return res.json() as Promise<{ added: VtuKnowledgeChunk[]; totalNotes: number }>;
  },
  deleteRagNote: async (chunkId: string): Promise<{ ok: boolean }> => {
    const res = await fetch(`/api/rag/notes/${encodeURIComponent(chunkId)}`, {
      method: "DELETE",
      credentials: "same-origin",
    });
    if (!res.ok) throw new Error(`DELETE /api/rag/notes/${chunkId} -> ${res.status}`);
    return res.json() as Promise<{ ok: boolean }>;
  },
  createCommunityUser: (body: {
    username: string;
    displayName: string;
    cursus: Cursus;
    interests: string[];
    avatar: AvatarConfig;
  }) => jsend<{ user: UserProfile }>("POST", "/api/community/users", body),
  getCommunityMe: () => jget<{ user: UserProfile }>("/api/community/me"),
  getCommunityUser: (id: string) => jget<{ user: UserProfile }>(`/api/community/users/${id}`),
  addFriend: (id: string, username: string) =>
    jsend<{ user: UserProfile }>("POST", `/api/community/users/${id}/friends`, { username }),
  leaderboard: () => jget<{ entries: LeaderboardEntry[] }>("/api/community/leaderboard"),
};

export type StreamStatus = "connecting" | "live" | "reconnecting";

export function streamSession(
  id: string,
  onEvent: (e: AgentEvent) => void,
  onStatus?: (status: StreamStatus) => void,
): () => void {
  onStatus?.("connecting");
  const es = new EventSource(`/events/${id}`);
  es.onopen = () => onStatus?.("live");
  es.onerror = () => onStatus?.("reconnecting");
  es.onmessage = (e) => {
    onStatus?.("live");
    try {
      onEvent(JSON.parse(e.data) as AgentEvent);
    } catch {
      /* ignore keep-alive comments */
    }
  };
  return () => es.close();
}
