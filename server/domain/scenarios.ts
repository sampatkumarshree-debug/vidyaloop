// Per-subject narrative flavor for personalized exercise scenes.
export const SCENARIOS: Record<string, string> = {
  bcs501: "leads an engineering sprint team and must pick the right process and estimation strategy",
  bcs502: "debugs a stalled university campus network and must trace the packet across layers",
  bcs503: "unlocks an ancient state-machine vault by proving language equivalence",
  bail504: "prepares an executive analytics dashboard under a tight lab viva deadline",
  bai515a: "calibrates an autonomous drone camera pipeline to restore and segment noisy frames",
  bai586: "defends an AIML mini-project architecture and model metrics before the CIE panel",
  brmk557: "reviews a patent filing and prior-art dossier at the innovation cell",
  bcs508: "audits a green-campus e-waste recycling plant under Indian environmental rules",
  recursion: "is trapped in a hall of mirrors and must reason step by step to find the way out",
};

export const DEFAULT_SCENARIO =
  "solves a real-world engineering design challenge to advance to the next milestone";

export function scenarioFor(topicId: string): string {
  return SCENARIOS[topicId] ?? DEFAULT_SCENARIO;
}
