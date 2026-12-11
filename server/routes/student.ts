import { Router } from "express";
import { z } from "zod";
import { requireAuth, type AuthRequest } from "../middleware/auth";
import { loadWorkspace, saveWorkspace } from "../community/studentWorkspace";
import { getDueReviews } from "../agents/spacedRepetition";

export const studentRouter = Router();

const workspaceSchema = z.object({
  completedModules: z.array(z.string().max(80)).max(200),
  tasks: z
    .array(
      z.object({
        id: z.string().max(40),
        courseCode: z.string().max(16),
        tag: z.enum(["CIE Prep", "Lab Record", "Assignment", "Mini Project", "Revision"]),
        text: z.string().min(1).max(200),
        done: z.boolean(),
      }),
    )
    .max(200),
  attendance: z.record(
    z.string().max(16),
    z.object({
      attended: z.number().int().min(0).max(500),
      total: z.number().int().min(0).max(500),
    }),
  ),
  marks: z.record(
    z.string().max(16),
    z.object({
      cie1: z.number().min(0).max(25),
      cie2: z.number().min(0).max(25),
      assignment: z.number().min(0).max(25),
      see: z.number().min(0).max(100),
    }),
  ),
  pomodorosDone: z.number().int().min(0).max(10_000),
  reviews: z.record(
    z.string().max(80),
    z.object({
      moduleKey: z.string(),
      courseCode: z.string(),
      title: z.string(),
      mastery: z.number().min(0).max(1),
      repetitions: z.number().int().min(0),
      intervalDays: z.number().int().min(1),
      easiness: z.number().min(1.3),
      nextReviewAt: z.number(),
      lastReviewedAt: z.number(),
    }),
  ),
  prevSempas: z
    .array(
      z.object({
        sem: z.number().int().min(1).max(8),
        credits: z.number().min(1).max(40),
        sgpa: z.number().min(0).max(10),
      }),
    )
    .max(8)
    .optional(),
  timetable: z
    .record(
      z.string().max(16),
      z
        .array(
          z.object({
            id: z.string().max(40),
            time: z.string().max(30),
            courseCode: z.string().max(16),
            kind: z.enum(["Theory", "Lab", "Project"]),
          }),
        )
        .max(12),
    )
    .optional(),
});

studentRouter.get("/workspace", requireAuth, async (req: AuthRequest, res) => {
  const workspace = await loadWorkspace(req.authAccountId!);
  res.json({ workspace });
});

studentRouter.put("/workspace", requireAuth, async (req: AuthRequest, res) => {
  const parsed = workspaceSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "invalid workspace payload" });
  }
  const workspace = await saveWorkspace(req.authAccountId!, { ...parsed.data, updatedAt: Date.now() });
  res.json({ workspace });
});

studentRouter.get("/review-due", requireAuth, async (req: AuthRequest, res) => {
  const workspace = await loadWorkspace(req.authAccountId!);
  const due = getDueReviews(workspace.reviews);
  res.json({ due, totalTracked: Object.keys(workspace.reviews).length });
});
