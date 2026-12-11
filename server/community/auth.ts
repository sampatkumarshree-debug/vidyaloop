import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { nanoid } from "nanoid";
import { getStore } from "../redis";
import type { AvatarConfig, Cursus, VtuStudentAccount } from "../../shared/types";

// ---------------------------------------------------------------------------
// VTU Engineering Student Authentication & Account Store.
// Passwords are salted and hashed with Node's crypto.scryptSync and compared
// with timingSafeEqual. Persisted behind the Store abstraction (Redis/File/Memory).
// ---------------------------------------------------------------------------

interface StoredAccount extends VtuStudentAccount {
  salt: string;
  passwordHash: string;
}

const keys = {
  byId: (id: string) => `vidyaloop:auth:id:${id}`,
  byUsn: (usn: string) => `vidyaloop:auth:usn:${usn.toUpperCase()}`,
};

function hashPassword(password: string, salt: string): string {
  return scryptSync(password, salt, 64).toString("hex");
}

function toPublic(acc: StoredAccount): VtuStudentAccount {
  const { salt: _s, passwordHash: _p, ...pub } = acc;
  return pub;
}

export async function registerVtuStudent(input: {
  usn: string;
  name: string;
  password: string;
  cursus: Cursus;
  niveau: string;
  interests: string[];
  avatar: AvatarConfig;
}): Promise<VtuStudentAccount> {
  const store = getStore();
  const normalizedUsn = input.usn.trim().toUpperCase();
  const existingId = await store.getJSON<string>(keys.byUsn(normalizedUsn));
  if (existingId) throw new Error("USN is already registered — sign in instead");

  const salt = randomBytes(16).toString("hex");
  const acc: StoredAccount = {
    id: nanoid(12),
    usn: normalizedUsn,
    name: input.name.trim(),
    cursus: input.cursus,
    niveau: input.niveau,
    interests: input.interests,
    avatar: input.avatar,
    xp: 0,
    createdAt: Date.now(),
    salt,
    passwordHash: hashPassword(input.password, salt),
  };

  await store.setJSON(keys.byId(acc.id), acc);
  await store.setJSON(keys.byUsn(normalizedUsn), acc.id);
  return toPublic(acc);
}

export async function loginVtuStudent(usn: string, password: string): Promise<VtuStudentAccount> {
  const store = getStore();
  const normalizedUsn = usn.trim().toUpperCase();
  const id = await store.getJSON<string>(keys.byUsn(normalizedUsn));
  if (!id) throw new Error("Invalid USN or password");

  const acc = await store.getJSON<StoredAccount>(keys.byId(id));
  if (!acc) throw new Error("Invalid USN or password");

  const candidate = Buffer.from(hashPassword(password, acc.salt), "hex");
  const expected = Buffer.from(acc.passwordHash, "hex");
  if (candidate.length !== expected.length || !timingSafeEqual(candidate, expected)) {
    throw new Error("Invalid USN or password");
  }
  return toPublic(acc);
}

export async function getVtuStudent(id: string): Promise<VtuStudentAccount | null> {
  const acc = await getStore().getJSON<StoredAccount>(keys.byId(id));
  return acc ? toPublic(acc) : null;
}

export async function awardAccountXp(id: string, amount: number): Promise<number | null> {
  const store = getStore();
  const acc = await store.getJSON<StoredAccount>(keys.byId(id));
  if (!acc) return null;
  acc.xp = Math.max(0, acc.xp + Math.max(0, Math.round(amount)));
  await store.setJSON(keys.byId(id), acc);
  return acc.xp;
}

export async function updateVtuStudent(
  id: string,
  patch: Partial<Pick<VtuStudentAccount, "name" | "interests" | "avatar" | "xp">>,
): Promise<VtuStudentAccount | null> {
  const store = getStore();
  const acc = await store.getJSON<StoredAccount>(keys.byId(id));
  if (!acc) return null;
  if (patch.name) acc.name = patch.name.trim();
  if (patch.interests) acc.interests = patch.interests;
  if (patch.avatar) acc.avatar = patch.avatar;
  if (typeof patch.xp === "number") acc.xp = Math.max(0, patch.xp);
  await store.setJSON(keys.byId(id), acc);
  return toPublic(acc);
}
