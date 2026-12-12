import { NIVEAUX } from "../../shared/types";
import type { Profile } from "../components/ProfileSetup";

export const PROFILE_KEY = "vidyaloop.profile.v1";

export function loadStoredProfile(): Profile | null {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<Profile>;
    if (!p.name || !p.avatar || typeof p.avatar.skin !== "string" || !p.avatar.hair) {
      return null;
    }
    return {
      accountId: p.accountId,
      usn: p.usn,
      name: p.name,
      cursus: "vtu_aiml_5",
      niveau: NIVEAUX.vtu_aiml_5[0],
      interests: Array.isArray(p.interests) ? p.interests : [],
      avatar: p.avatar,
      xp: typeof p.xp === "number" ? p.xp : 0,
      communityId: p.communityId,
      communityUsername: p.communityUsername,
    };
  } catch {
    return null;
  }
}

export function persistStoredProfile(profile: Profile | null): void {
  try {
    if (!profile) {
      localStorage.removeItem(PROFILE_KEY);
    } else {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    }
  } catch {
    /* ignore storage errors */
  }
}
