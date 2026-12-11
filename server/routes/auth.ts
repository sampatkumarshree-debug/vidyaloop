import { Router } from "express";
import { z } from "zod";
import { getVtuStudent, loginVtuStudent, registerVtuStudent, updateVtuStudent } from "../community/auth";
import { clearAuthCookie, requireAuth, setAuthCookie, type AuthRequest } from "../middleware/auth";

export const authRouter = Router();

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

const usnSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{5,20}$/, "Enter a valid VTU USN (e.g. 1XX22AI045)");

const registerSchema = z.object({
  usn: usnSchema,
  name: z.string().trim().min(2).max(40),
  password: z.string().min(4).max(80),
  cursus: z.enum(["vtu_aiml_5"]).default("vtu_aiml_5"),
  niveau: z.string().trim().max(40).default("5th Sem AIML (2022 Scheme)"),
  interests: z.array(z.string().trim().min(1).max(40)).max(10).default([]),
  avatar: avatarSchema,
});

const loginSchema = z.object({
  usn: usnSchema,
  password: z.string().min(4).max(80),
});

const patchSchema = z.object({
  name: z.string().trim().min(2).max(40).optional(),
  interests: z.array(z.string().trim().min(1).max(40)).max(10).optional(),
  avatar: avatarSchema.optional(),
});

authRouter.post("/register", async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "invalid registration" });
  }
  try {
    const account = await registerVtuStudent(parsed.data);
    setAuthCookie(res, account.id);
    res.status(201).json({ account });
  } catch (err) {
    res.status(409).json({ error: (err as Error).message });
  }
});

authRouter.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "invalid credentials" });
  }
  try {
    const account = await loginVtuStudent(parsed.data.usn, parsed.data.password);
    setAuthCookie(res, account.id);
    res.json({ account });
  } catch (err) {
    res.status(401).json({ error: (err as Error).message });
  }
});

authRouter.get("/me", requireAuth, async (req: AuthRequest, res) => {
  const account = await getVtuStudent(req.authAccountId!);
  if (!account) {
    clearAuthCookie(res);
    return res.status(401).json({ error: "session expired" });
  }
  res.json({ account });
});

authRouter.post("/logout", (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

authRouter.patch("/profile", requireAuth, async (req: AuthRequest, res) => {
  const parsed = patchSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "invalid profile update" });
  }
  const account = await updateVtuStudent(req.authAccountId!, parsed.data);
  if (!account) return res.status(404).json({ error: "account not found" });
  res.json({ account });
});
