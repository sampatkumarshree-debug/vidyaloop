import type { CurriculumTree, CurriculumSubject, Cursus } from "../../shared/types";
import { VTU_AIML_5_SUBJECTS } from "./vtuAiml5";

// ---------------------------------------------------------------------------
// VTU Engineering Curriculum Tree (B.E. AIML — 5th Semester, 2022 Scheme).
// ---------------------------------------------------------------------------

export const CURRICULUM: CurriculumTree = {
  vtu_aiml_5: VTU_AIML_5_SUBJECTS,
};

// --------------------------------- Helpers ----------------------------------

/** Find a subject by id within the VTU curriculum, or undefined if missing. */
export function findSubject(cursus: Cursus, subjectId: string): CurriculumSubject | undefined {
  return CURRICULUM[cursus]?.find((subject) => subject.id === subjectId);
}

/** Resolve a category/module display name from cursus + subject + category ids. */
export function findCategoryName(cursus: Cursus, subjectId: string, categoryId: string): string | undefined {
  const subject = findSubject(cursus, subjectId);
  return subject?.categories.find((category) => category.id === categoryId)?.name;
}
