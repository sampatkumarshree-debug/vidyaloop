import { getStore } from "../redis";
import { computeNextReview } from "../agents/spacedRepetition";
import { VTU_AIML_5_SUBJECTS } from "../domain/vtuAiml5";
import type { CourseAttendance, CourseMarks, StudentWorkspace } from "../../shared/types";

const workspaceKey = (accountId: string) => `vidyaloop:workspace:${accountId}`;

export function createDefaultWorkspace(): StudentWorkspace {
  const attendance: Record<string, CourseAttendance> = {};
  const marks: Record<string, CourseMarks> = {};
  for (const s of VTU_AIML_5_SUBJECTS) {
    const code = s.code ?? s.id.toUpperCase();
    attendance[code] = { attended: 18, total: 20 };
    marks[code] =
      s.courseType === "PROJ"
        ? { cie1: 23, cie2: 24, assignment: 0, see: 0 }
        : { cie1: 20, cie2: 21, assignment: 8, see: 74 };
  }
  return {
    completedModules: [],
    tasks: [
      {
        id: "seed-1",
        courseCode: "BCS503",
        tag: "CIE Prep",
        text: "Practice Pumping Lemma & DFA minimization problems",
        done: false,
      },
      {
        id: "seed-2",
        courseCode: "BCS502",
        tag: "Revision",
        text: "Trace CRC XOR division and OSPF vs RIP routing",
        done: false,
      },
      {
        id: "seed-3",
        courseCode: "BAIL504",
        tag: "Lab Record",
        text: "Export Power BI HR attrition dashboard screenshots",
        done: false,
      },
      {
        id: "seed-4",
        courseCode: "BAI586",
        tag: "Mini Project",
        text: "Review SRS & Architecture DFD with Mr. Sandeep Telkar",
        done: false,
      },
    ],
    attendance,
    marks,
    pomodorosDone: 0,
    reviews: {},
    updatedAt: 0,
  };
}

export async function loadWorkspace(accountId: string): Promise<StudentWorkspace> {
  const existing = await getStore().getJSON<StudentWorkspace>(workspaceKey(accountId));
  return existing ?? createDefaultWorkspace();
}

export async function saveWorkspace(accountId: string, ws: StudentWorkspace): Promise<StudentWorkspace> {
  const next: StudentWorkspace = { ...ws, updatedAt: Date.now() };
  await getStore().setJSON(workspaceKey(accountId), next);
  return next;
}

export async function recordModuleReview(
  accountId: string,
  params: { moduleKey: string; courseCode: string; title: string; mastery: number },
): Promise<StudentWorkspace> {
  const ws = await loadWorkspace(accountId);
  const prev = ws.reviews[params.moduleKey];
  ws.reviews[params.moduleKey] = computeNextReview(prev, params);
  if (params.mastery >= 0.7 && !ws.completedModules.includes(params.moduleKey)) {
    ws.completedModules.push(params.moduleKey);
  }
  return saveWorkspace(accountId, ws);
}
