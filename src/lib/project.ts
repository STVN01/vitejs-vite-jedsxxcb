import type { RubricKey } from "./score.ts";

// Three sentences. title is the name, task is what to do, proof is the evidence it leaves.
export type ProjectIdea = {
  title: string;
  task: string;
  proof: string;
};

// One fixed project for each gap, so a failed model still has an answer you can predict.
const IDEAS: Record<RubricKey, ProjectIdea> = {
  technical_skills: {
    title: "A tiny tool for the named skill",
    task: "Build one small program that does a task the job description asks for.",
    proof: "Save the program and one sentence that says what it did.",
  },
  experience_relevance: {
    title: "Do one task from the job",
    task: "Carry out one task the job description names, using something you already have access to.",
    proof: "Write what you did and what changed.",
  },
  education_fit: {
    title: "One short course the job points to",
    task: "Complete one short lesson on a subject the job description requires.",
    proof: "Keep the certificate or the notes.",
  },
  evidence_quality: {
    title: "Put one number on work you already did",
    task: "Take one line from your CV and add a count, a time, or a result.",
    proof: "The new CV line contains a digit.",
  },
};

// RubricKey is one of the four gap names. Record says every one of them has a ProjectIdea.
export function projectForGap(gap: RubricKey): ProjectIdea {
  return IDEAS[gap];
}