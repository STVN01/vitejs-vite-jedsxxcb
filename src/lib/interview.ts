import type { RubricKey } from "./score.ts";

export type InterviewQuestion = {
  question: string;
  listenFor: string;
};

const QUESTIONS: Record<RubricKey, InterviewQuestion[]> = {
  technical_skills: [
    {
      question: "Which tool named in the job have you used?",
      listenFor: "The name of the tool and one thing made with it.",
    },
    {
      question: "What would you build first if you started this job?",
      listenFor: "A small task, not a list of every skill.",
    },
  ],
  experience_relevance: [
    {
      question: "Which task in the job description have you done before?",
      listenFor: "The task, where it happened, and what changed.",
    },
    {
      question: "What part of that work matches this job most closely?",
      listenFor: "One overlap between the CV and the job.",
    },
  ],
  education_fit: [
    {
      question: "Which requirement in the job is closest to your studies?",
      listenFor: "The subject, and one thing practised rather than only attended.",
    },
    {
      question: "What could you learn quickly because of that study?",
      listenFor: "One named skill and why the study makes it easier.",
    },
  ],
  evidence_quality: [
    {
      question: "Which line on your CV can you put a number on?",
      listenFor: "A count, a time, or a result.",
    },
    {
      question: "What changed because of that work?",
      listenFor: "One result, not a list of duties.",
    },
  ],
};

export function questionsForGap(gap: RubricKey): InterviewQuestion[] {
  return QUESTIONS[gap];
}