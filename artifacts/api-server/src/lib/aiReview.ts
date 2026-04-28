import { openai } from "./openai";
import { logger } from "./logger";
import type { Issue, Metrics } from "./db";

export interface AIReviewResult {
  overall_score: number;
  summary: string;
  issues: Issue[];
  metrics: Metrics;
}

const SYSTEM_PROMPT = `You are an expert code reviewer. You analyze code for bugs, security issues, performance problems, style, best practices, readability, and error handling. You ALWAYS respond with a single valid JSON object that exactly matches the schema requested. No markdown, no prose, no code fences. Just JSON.`;

function buildUserPrompt(language: string, code: string): string {
  return `Analyze the following ${language} code and return a JSON response with EXACTLY this shape:

{
  "overall_score": <integer 0-100>,
  "summary": "<2-3 sentence overview of the code's quality>",
  "issues": [
    {
      "severity": "critical" | "warning" | "info" | "suggestion",
      "category": "bug" | "security" | "performance" | "style" | "best_practice" | "readability" | "error_handling",
      "title": "<short title>",
      "description": "<what's wrong and why it matters>",
      "line_number": <integer line number, 1-indexed; use the closest relevant line>,
      "suggestion": "<concrete fix suggestion>"
    }
  ],
  "metrics": {
    "readability": <integer 0-100>,
    "security": <integer 0-100>,
    "performance": <integer 0-100>,
    "maintainability": <integer 0-100>,
    "best_practices": <integer 0-100>
  }
}

Rules:
- Return between 3 and 12 issues. If the code is genuinely flawless, return an empty issues array but still grade it.
- Use "critical" only for real bugs, security vulnerabilities, or data loss risks.
- Be specific. Reference variable names and line numbers from the actual code.
- overall_score should reflect a holistic judgment, weighted toward critical issues.

Code (language: ${language}):
\`\`\`${language}
${code}
\`\`\``;
}

function clampScore(n: unknown): number {
  const v = typeof n === "number" ? n : Number(n);
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(100, Math.round(v)));
}

const VALID_SEVERITY = new Set([
  "critical",
  "warning",
  "info",
  "suggestion",
]);
const VALID_CATEGORY = new Set([
  "bug",
  "security",
  "performance",
  "style",
  "best_practice",
  "readability",
  "error_handling",
]);

function normalizeResult(raw: unknown): AIReviewResult {
  if (!raw || typeof raw !== "object") {
    throw new Error("AI response was not an object");
  }
  const r = raw as Record<string, unknown>;

  const issuesRaw = Array.isArray(r["issues"]) ? r["issues"] : [];
  const issues: Issue[] = [];
  for (const item of issuesRaw) {
    if (!item || typeof item !== "object") continue;
    const i = item as Record<string, unknown>;
    const severity = String(i["severity"] ?? "info");
    const category = String(i["category"] ?? "best_practice");
    if (!VALID_SEVERITY.has(severity)) continue;
    if (!VALID_CATEGORY.has(category)) continue;
    issues.push({
      severity: severity as Issue["severity"],
      category: category as Issue["category"],
      title: String(i["title"] ?? "Issue"),
      description: String(i["description"] ?? ""),
      line_number: Number.isFinite(Number(i["line_number"]))
        ? Math.max(1, Math.round(Number(i["line_number"])))
        : 1,
      suggestion: String(i["suggestion"] ?? ""),
    });
  }

  const metricsRaw =
    r["metrics"] && typeof r["metrics"] === "object"
      ? (r["metrics"] as Record<string, unknown>)
      : {};
  const metrics: Metrics = {
    readability: clampScore(metricsRaw["readability"]),
    security: clampScore(metricsRaw["security"]),
    performance: clampScore(metricsRaw["performance"]),
    maintainability: clampScore(metricsRaw["maintainability"]),
    best_practices: clampScore(metricsRaw["best_practices"]),
  };

  return {
    overall_score: clampScore(r["overall_score"]),
    summary: String(r["summary"] ?? "No summary provided."),
    issues,
    metrics,
  };
}

export async function reviewCode(
  language: string,
  code: string,
): Promise<AIReviewResult> {
  const completion = await openai.chat.completions.create({
    model: "gpt-5.4",
    max_completion_tokens: 8192,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: buildUserPrompt(language, code) },
    ],
  });

  const content = completion.choices[0]?.message?.content;
  if (!content) {
    throw new Error("AI returned empty response");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch (err) {
    logger.error({ err, content: content.slice(0, 500) }, "Failed to parse AI JSON");
    throw new Error("AI response was not valid JSON");
  }

  return normalizeResult(parsed);
}
