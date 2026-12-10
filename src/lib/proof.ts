import type { ProjectIdea } from "./project.ts";
import type { InterviewQuestion } from "./interview.ts";
import type { StudyPlan } from "./plan.ts";

export type ProofPack = {
  title: string;
  score: number;
  gap: string;
  points: number;
  project: ProjectIdea | null;
  questions: InterviewQuestion[] | null;
  plan: StudyPlan | null;
  missing: string[];
};

export function buildProof(input: {
  title: string;
  score: number;
  gap: string;
  points: number;
  project: ProjectIdea | null;
  questions: InterviewQuestion[] | null;
  plan: StudyPlan | null;
}): ProofPack {
  const missing: string[] = [];
  if (input.project === null) missing.push("a project");
  if (input.questions === null) missing.push("interview questions");
  if (input.plan === null) missing.push("a study plan");
  return { ...input, missing };
}