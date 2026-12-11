import { Router } from "express";
import { z } from "zod";
import { createUser, getUser, getUserByAccountId, addFriend, leaderboard } from "../community/users";
import { getVtuStudent } from "../community/auth";
import { requireAuth, type AuthRequest } from "../middleware/auth";

export const communityRouter = Router();

const avatarSchema = z.object({
  skin: z.string().max(16),
  hair: z.enum(["short", "long", "buzz", "ponytail", "curly", "bald"]),
  hairColor: z.string().max(16),
  shirt: z.string().max(16),
  pants: z.string().max(16),
  shoes: z.string().max(16),
  accessory: z
    .enum([
      "none",
      "tophat",
      "sword",
      "crown",
      "graduation",
      "cap",
      "shield",
      "wizard",
      "star",
      "flame",
      "gem",
      "cape",
      "halo",
    ])
    .optional(),
});

const createSchema = z.object({
  username: z
    .string()
    .trim()
    .min(2)
    .max(20)
    .regex(/^[a-zA-Z0-9_]+$/, "letters, numbers and underscores only"),
  displayName: z.string().trim().max(40).optional(),
  cursus: z.enum(["vtu_aiml_5"]).default("vtu_aiml_5"),
  interests: z.array(z.string().trim().min(1).max(40)).max(10).default([]),
  avatar: avatarSchema,
});

communityRouter.get("/leaderboard", async (_req, res) => {
  res.json({ entries: await leaderboard(20) });
});

communityRouter.get("/me", requireAuth, async (req: AuthRequest, res) => {
  const user = await getUserByAccountId(req.authAccountId!);
  if (!user) return res.status(404).json({ error: "community handle not claimed yet" });
  res.json({ user });
});

communityRouter.post("/users", requireAuth, async (req: AuthRequest, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ error: "invalid request", details: parsed.error.flatten() });
  try {
    const account = await getVtuStudent(req.authAccountId!);
    const user = await createUser({
      ...parsed.data,
      accountId: req.authAccountId!,
      displayName: account?.name ?? parsed.data.displayName ?? parsed.data.username,
      initialXp: account?.xp ?? 0,
    });
    res.status(201).json({ user });
  } catch (err) {
    res.status(409).json({ error: (err as Error).message });
  }
});

communityRouter.get("/users/:id", requireAuth, async (req, res) => {
  const user = await getUser(req.params.id);
  if (!user) return res.status(404).json({ error: "user not found" });
  res.json({ user });
});

communityRouter.post("/users/:id/friends", requireAuth, async (req: AuthRequest, res) => {
  const target = await getUser(req.params.id);
  if (!target) return res.status(404).json({ error: "user not found" });
  if (target.accountId !== req.authAccountId) {
    return res.status(403).json({ error: "cannot modify another student's friends list" });
  }

  const username = z.string().trim().min(2).max(20).safeParse(req.body?.username);
  if (!username.success) return res.status(400).json({ error: "username required" });
  try {
    const user = await addFriend(req.params.id, username.data);
    res.json({ user });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});
