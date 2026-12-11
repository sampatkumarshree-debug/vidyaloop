import { describe, it, expect, beforeAll } from "vitest";
import { initStore } from "../server/redis";
import { createUser, getUser, addFriend, awardXp, leaderboard } from "../server/community/users";
import type { AvatarConfig } from "../shared/types";

const avatar: AvatarConfig = {
  skin: "#f1c27d",
  hair: "short",
  hairColor: "#1f2937",
  shirt: "#4f46e5",
  pants: "#334155",
  shoes: "#f43f5e",
};

beforeAll(async () => {
  await initStore();
});

describe("community accounts", () => {
  it("creates a user, enforces unique usernames, befriends, and ranks by XP", async () => {
    const a = await createUser({
      username: "shree_ai",
      displayName: "Shree",
      cursus: "vtu_aiml_5",
      interests: ["AI & ML"],
      avatar,
    });
    const b = await createUser({
      username: "kiran_cv",
      displayName: "Kiran",
      cursus: "vtu_aiml_5",
      interests: ["Computer Vision"],
      avatar,
    });
    expect(a.id).toBeTruthy();
    expect((await getUser(a.id))?.username).toBe("shree_ai");

    // Username uniqueness.
    await expect(
      createUser({ username: "shree_ai", displayName: "x", cursus: "vtu_aiml_5", interests: [], avatar }),
    ).rejects.toThrow();

    // Mutual friendship.
    const updated = await addFriend(a.id, "kiran_cv");
    expect(updated.friends).toContain("kiran_cv");
    expect((await getUser(b.id))?.friends).toContain("shree_ai");

    // XP + leaderboard ordering.
    await awardXp(b.id, 50);
    await awardXp(a.id, 10);
    const board = await leaderboard(10);
    const kiran = board.findIndex((e) => e.username === "kiran_cv");
    const shree = board.findIndex((e) => e.username === "shree_ai");
    expect(kiran).toBeGreaterThanOrEqual(0);
    expect(kiran).toBeLessThan(shree);
  });
});
