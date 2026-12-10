import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import type { IncomingMessage } from 'node:http';
import { suggestScores } from './src/lib/suggest.ts';
import type { RubricKey } from './src/lib/score.ts';
import { projectForGap } from "./src/lib/project.ts";
import type { ProjectIdea } from "./src/lib/project.ts";
import { questionsForGap } from "./src/lib/interview.ts";
import type { InterviewQuestion } from "./src/lib/interview.ts";
import { planForGap } from "./src/lib/plan.ts";
import type { StudyPlan } from "./src/lib/plan.ts";

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

const RUBRIC_KEYS = [
  'technical_skills',
  'experience_relevance',
  'education_fit',
  'evidence_quality',
] as const;

function clampScores(value: unknown): Record<RubricKey, number> | null {
  if (typeof value !== 'object' || value === null) return null;
  const record = value as Record<string, unknown>;
  const scores = {} as Record<RubricKey, number>;
  for (const key of RUBRIC_KEYS) {
    const mark = Number(record[key]);
    if (!Number.isFinite(mark)) return null;
    scores[key] = Math.min(10, Math.max(0, mark));
  }
  return scores;
}

async function askModel(cv: string, job: string, apiKey: string) {
  const response = await fetch(
    'https://api.groq.com/openai/v1/chat/completions',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'openai/gpt-oss-20b',
        temperature: 0,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'Score the CV against the job. Return only JSON with integer fields technical_skills, experience_relevance, education_fit, and evidence_quality, each from 0 to 10. Do not return the match score out of 100.',
          },
          { role: 'user', content: `CV:\n${cv}\n\nJob:\n${job}` },
        ],
      }),
    }
  );
  if (!response.ok) throw new Error(`Groq replied ${response.status}`);
  const data = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const text = data.choices?.[0]?.message?.content ?? '';
  return clampScores(JSON.parse(text));
}

function asProject(value: unknown): ProjectIdea | null {
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  if (typeof record.title !== "string") return null;
  if (typeof record.task !== "string") return null;
  if (typeof record.proof !== "string") return null;
  return { title: record.title, task: record.task, proof: record.proof };
}

async function askProject(gap: string, cv: string, job: string, apiKey: string) {
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "openai/gpt-oss-20b",
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "Suggest one small project that would raise the named gap. Return only JSON with string fields title, task, and proof. Each field is one sentence. Do not return scores.",
        },
        { role: "user", content: `Gap: ${gap}\n\nCV:\n${cv}\n\nJob:\n${job}` },
      ],
    }),
  });
  if (!response.ok) throw new Error(`Groq replied ${response.status}`);
  const data = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const text = data.choices?.[0]?.message?.content ?? "";
  return asProject(JSON.parse(text));
}

function asQuestions(value: unknown): InterviewQuestion[] | null {
  if (!Array.isArray(value) || value.length !== 2) return null;
  const questions: InterviewQuestion[] = [];
  for (const item of value) {
    if (typeof item !== "object" || item === null) return null;
    const record = item as Record<string, unknown>;
    if (typeof record.question !== "string") return null;
    if (typeof record.listenFor !== "string") return null;
    questions.push({ question: record.question, listenFor: record.listenFor });
  }
  return questions;
}

async function askInterview(gap: string, cv: string, job: string, apiKey: string) {
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "openai/gpt-oss-20b",
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "Write two interview questions that test the named gap. Return only JSON: {\"questions\":[{\"question\":\"\",\"listenFor\":\"\"},{\"question\":\"\",\"listenFor\":\"\"}]}. Each field is one sentence. Do not return scores.",
        },
        { role: "user", content: `Gap: ${gap}\n\nCV:\n${cv}\n\nJob:\n${job}` },
      ],
    }),
  });
  if (!response.ok) throw new Error(`Groq replied ${response.status}`);
  const data = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const text = data.choices?.[0]?.message?.content ?? "";
  const parsed = JSON.parse(text) as { questions?: unknown };
  return asQuestions(parsed.questions);
}

function asPlan(value: unknown): StudyPlan | null {
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  if (typeof record.title !== "string") return null;
  if (typeof record.hours !== "string") return null;
  if (!Array.isArray(record.steps) || record.steps.length !== 3) return null;
  if (!record.steps.every((step) => typeof step === "string")) return null;
  return {
    title: record.title,
    steps: record.steps as string[],
    hours: record.hours,
  };
}

async function askPlan(gap: string, cv: string, job: string, apiKey: string) {
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "openai/gpt-oss-20b",
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "Write a three-step study plan for the named gap. Return only JSON: {\"title\":\"\",\"steps\":[\"\",\"\",\"\"],\"hours\":\"\"}. Each step is one sentence. Do not return scores.",
        },
        { role: "user", content: `Gap: ${gap}\n\nCV:\n${cv}\n\nJob:\n${job}` },
      ],
    }),
  });
  if (!response.ok) throw new Error(`Groq replied ${response.status}`);
  const data = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const text = data.choices?.[0]?.message?.content ?? "";
  return asPlan(JSON.parse(text));
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [
      react(),
      {
        name: 'suggest-api',
        configureServer(server) {
          server.middlewares.use(async (req, res, next) => {
            const isSuggest = req.url === "/api/suggest";
const isProject = req.url === "/api/project";
const isInterview = req.url === "/api/interview";
const isPlan = req.url === "/api/plan";
if (req.method !== "POST" || (!isSuggest && !isProject && !isInterview && !isPlan)) {
  next();
  return;
}
const body = JSON.parse(await readBody(req)) as {
  cv?: string;
  job?: string;
  gap?: string;
};
const cv = body.cv ?? "";
const job = body.job ?? "";

if (isProject) {
  const gap =
    body.gap === "technical_skills" ||
    body.gap === "experience_relevance" ||
    body.gap === "education_fit" ||
    body.gap === "evidence_quality"
      ? body.gap
      : "evidence_quality";
  let project = projectForGap(gap);
  let source = "stand-in";
  if (env.GROQ_API_KEY) {
    try {
      const fromModel = await askProject(gap, cv, job, env.GROQ_API_KEY);
      if (fromModel) {
        project = fromModel;
        source = "model";
      }
    } catch {
      source = "stand-in";
    }
  }
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify({ project, source }));
  return;
}

if (isInterview) {
  const gap =
    body.gap === "technical_skills" ||
    body.gap === "experience_relevance" ||
    body.gap === "education_fit" ||
    body.gap === "evidence_quality"
      ? body.gap
      : "evidence_quality";
  let questions = questionsForGap(gap);
  let source = "stand-in";
  if (env.GROQ_API_KEY) {
    try {
      const fromModel = await askInterview(gap, cv, job, env.GROQ_API_KEY);
      if (fromModel) {
        questions = fromModel;
        source = "model";
      }
    } catch {
      source = "stand-in";
    }
  }
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify({ questions, source }));
  return;
}

if (isPlan) {
  const gap =
    body.gap === "technical_skills" ||
    body.gap === "experience_relevance" ||
    body.gap === "education_fit" ||
    body.gap === "evidence_quality"
      ? body.gap
      : "evidence_quality";
  let plan = planForGap(gap);
  let source = "stand-in";
  if (env.GROQ_API_KEY) {
    try {
      const fromModel = await askPlan(gap, cv, job, env.GROQ_API_KEY);
      if (fromModel) {
        plan = fromModel;
        source = "model";
      }
    } catch {
      source = "stand-in";
    }
  }
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify({ plan, source }));
  return;
}

            let scores = suggestScores(cv, job);
            let source = 'stand-in';
            let detail = 'No GROQ_API_KEY in .env.';
            if (env.GROQ_API_KEY) {
              try {
                const fromModel = await askModel(cv, job, env.GROQ_API_KEY);
                if (fromModel) {
                  scores = fromModel;
                  source = 'model';
                  detail = '';
                } else {
                  detail = 'The model reply was not four scores.';
                }
              } catch (error) {
                detail =
                  error instanceof Error
                    ? error.message
                    : 'The model request failed.';
              }
            }
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ scores, source, detail }));
          });
        },
      },
    ],
  };
});
