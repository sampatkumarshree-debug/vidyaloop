import { nanoid } from "nanoid";
import { getStore } from "../redis";
import type { AvatarConfig, Cursus, LeaderboardEntry, UserProfile } from "../../shared/types";

// ---------------------------------------------------------------------------
// Community profiles & leaderboard, backed by the shared Store (Postgres/Redis/File).
// Profiles are bound 1:1 to authenticated VTU accounts when created via HTTP.
// ---------------------------------------------------------------------------

const ALL_USERS_KEY = "vidyaloop:users:all";
const keys = {
  user: (id: string) => `vidyaloop:user:${id}`,
  username: (u: string) => `vidyaloop:username:${u.toLowerCase()}`,
  byAccount: (accountId: string) => `vidyaloop:user:byAccount:${accountId}`,
};

export interface CreateUserInput {
  accountId?: string;
  username: string;
  displayName: string;
  cursus: Cursus;
  interests: string[];
  avatar: AvatarConfig;
  initialXp?: number;
}

export async function createUser(input: CreateUserInput): Promise<UserProfile> {
  const store = getStore();
  if (input.accountId) {
    const existing = await getUserByAccountId(input.accountId);
    if (existing) return existing;
  }

  const taken = await store.getJSON<string>(keys.username(input.username));
  if (taken) throw new Error("username already taken");

  const user: UserProfile = {
    id: nanoid(10),
    accountId: input.accountId,
    username: input.username,
    displayName: input.displayName || input.username,
    cursus: input.cursus,
    interests: input.interests,
    avatar: input.avatar,
    xp: Math.max(0, input.initialXp ?? 0),
    streak: 0,
    friends: [],
    createdAt: Date.now(),
  };

  await store.setJSON(keys.user(user.id), user);
  await store.setJSON(keys.username(input.username), user.id);
  if (input.accountId) {
    await store.setJSON(keys.byAccount(input.accountId), user.id);
  }
  await store.rpushCapped(ALL_USERS_KEY, user.id, 100_000);
  return user;
}

export async function getUser(id: string): Promise<UserProfile | null> {
  return getStore().getJSON<UserProfile>(keys.user(id));
}

export async function getUserByAccountId(accountId: string): Promise<UserProfile | null> {
  const id = await getStore().getJSON<string>(keys.byAccount(accountId));
  return id ? getUser(id) : null;
}

export async function getUserByUsername(username: string): Promise<UserProfile | null> {
  const id = await getStore().getJSON<string>(keys.username(username));
  return id ? getUser(id) : null;
}

// Mutual friendship by username.
export async function addFriend(userId: string, friendUsername: string): Promise<UserProfile> {
  const store = getStore();
  const user = await getUser(userId);
  const friend = await getUserByUsername(friendUsername);
  if (!user) throw new Error("user not found");
  if (!friend) throw new Error("friend not found");
  if (friend.id === user.id) throw new Error("cannot add yourself");

  if (!user.friends.includes(friend.username)) user.friends.push(friend.username);
  if (!friend.friends.includes(user.username)) friend.friends.push(user.username);
  await store.setJSON(keys.user(user.id), user);
  await store.setJSON(keys.user(friend.id), friend);
  return user;
}

export async function awardXp(userId: string, amount: number): Promise<number> {
  const store = getStore();
  const user = await getUser(userId);
  if (!user) throw new Error("user not found");
  user.xp = Math.max(0, user.xp + amount);
  await store.setJSON(keys.user(user.id), user);
  return user.xp;
}

export async function awardXpByAccountId(accountId: string, amount: number): Promise<number | null> {
  const user = await getUserByAccountId(accountId);
  if (!user) return null;
  return awardXp(user.id, Math.max(0, amount));
}

export async function leaderboard(limit = 20): Promise<LeaderboardEntry[]> {
  const store = getStore();
  const safeLimit = Math.max(1, Math.min(100, limit));
  const ids = await store.lrange(ALL_USERS_KEY, -500, -1);
  const users = (await Promise.all(ids.map((id) => getUser(id)))).filter((u): u is UserProfile => u !== null);
  return users
    .sort((a, b) => b.xp - a.xp)
    .slice(0, safeLimit)
    .map((u) => ({ username: u.username, displayName: u.displayName, avatar: u.avatar, xp: u.xp }));
}
