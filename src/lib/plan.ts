import type { RubricKey } from "./score.ts";

export type StudyPlan = {
  title: string;
  steps: string[];
  hours: string;
};

const PLANS: Record<RubricKey, StudyPlan> = {
  technical_skills: {
    title: "Use the named tool once",
    steps: [
      "Open the tool the job description names.",
      "Do one small task from that description.",
      "Write one sentence about what the tool produced.",
    ],
    hours: "2 hours",
  },
  experience_relevance: {
    title: "Repeat one task from the job",
    steps: [
      "Choose one task the job description asks for.",
      "Do a small version of it with what you already have.",
      "Write what you did and what changed.",
    ],
    hours: "2 hours",
  },
  education_fit: {
    title: "Finish one lesson the job points to",
    steps: [
      "Find one short lesson on a subject the job requires.",
      "Complete it.",
      "Keep the notes or the certificate.",
    ],
    hours: "2 hours",
  },
  evidence_quality: {
    title: "Put one measured result on the CV",
    steps: [
      "Pick the line about the lab.",
      "Count one real result from that work.",
      "Rewrite the line so the number is in it.",
    ],
    hours: "1 hour",
  },
};

export function planForGap(gap: RubricKey): StudyPlan {
  return PLANS[gap];
}