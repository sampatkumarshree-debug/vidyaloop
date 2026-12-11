import type { SpacedReviewItem } from "../../shared/types";

// ---------------------------------------------------------------------------
// SM-2 Spaced Repetition scheduler adapted to continuous mastery in [0, 1].
// Schedules module reviews so VTU students revisit weak concepts before CIEs.
// ---------------------------------------------------------------------------

const DAY_MS = 24 * 60 * 60 * 1000;

export function computeNextReview(
  prev: SpacedReviewItem | undefined,
  params: { moduleKey: string; courseCode: string; title: string; mastery: number; now?: number },
): SpacedReviewItem {
  const now = params.now ?? Date.now();
  // Map mastery [0, 1] onto SM-2 quality grade [0..5]
  const quality = Math.max(0, Math.min(5, Math.round(params.mastery * 5)));

  const prevEf = prev?.easiness ?? 2.5;
  const nextEf = Math.max(1.3, prevEf + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));

  let repetitions = prev?.repetitions ?? 0;
  let intervalDays = prev?.intervalDays ?? 1;

  if (quality < 3) {
    repetitions = 0;
    intervalDays = 1;
  } else {
    repetitions += 1;
    if (repetitions === 1) intervalDays = 1;
    else if (repetitions === 2) intervalDays = 4;
    else intervalDays = Math.max(1, Math.round(intervalDays * nextEf));
  }

  return {
    moduleKey: params.moduleKey,
    courseCode: params.courseCode,
    title: params.title,
    mastery: Number(params.mastery.toFixed(2)),
    repetitions,
    intervalDays,
    easiness: Number(nextEf.toFixed(2)),
    lastReviewedAt: now,
    nextReviewAt: now + intervalDays * DAY_MS,
  };
}

export function getDueReviews(
  reviews: Record<string, SpacedReviewItem>,
  now = Date.now(),
): SpacedReviewItem[] {
  return Object.values(reviews)
    .filter((r) => r.nextReviewAt <= now)
    .sort((a, b) => a.mastery - b.mastery || a.nextReviewAt - b.nextReviewAt);
}
