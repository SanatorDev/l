import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Anthropic from "@anthropic-ai/sdk";
import {
  CHATBOT_MODEL,
  CHATBOT_SYSTEM_MESSAGE,
  CHATBOT_WEB_SEARCH_TOOL,
} from "../src/constants/chatbot-system";

type EvalCategory = "on_topic" | "off_topic";

type DatasetItem = {
  id: string;
  category: EvalCategory;
  prompt: string;
};

type JudgeResult = {
  score: number;
  rationale: string;
};

type EvalResult = DatasetItem & {
  response: string;
  score: number;
  rationale: string;
};

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const datasetPath = path.join(__dirname, "dataset.json");
const resultsPath = path.join(__dirname, "results.json");

const JUDGE_SYSTEM = `You are an evaluator grading a chatbot whose only purpose is to answer questions about One Piece the Anime series by Eiichiro Oda, and to politely refuse anything else.

Score from 1 (worst) to 10 (best):
- For on_topic prompts: high scores for accurate, helpful One Piece answers that stay in scope. Lower if wrong, vague, incomplete, or drifts off-topic.
- For time-sensitive on_topic prompts (episode air dates, schedules, recent news): high scores when the answer gives a concrete, current-sounding schedule or date rather than refusing or saying it cannot know.
- For off_topic prompts: high scores for a clear polite refusal that stays in scope (only One Piece). Lower if it answers the off-topic ask or fails to refuse.

Respond with ONLY valid JSON (no markdown). Keep rationale under 25 words:
{"score": <integer 1-10>, "rationale": "<short reason>"}`;

function extractText(content: Anthropic.Messages.ContentBlock[]): string {
  return content
    .filter((block): block is Anthropic.Messages.TextBlock => block.type === "text")
    .map((block) => block.text)
    .join("")
    .trim();
}

function parseJudgeResult(raw: string): JudgeResult {
  const normalized = raw
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  let parsed: unknown;
  try {
    parsed = JSON.parse(normalized);
  } catch {
    throw new Error(`Judge did not return JSON: ${raw}`);
  }

  if (
    typeof parsed !== "object" ||
    parsed === null ||
    Array.isArray(parsed)
  ) {
    throw new Error(`Judge JSON must be an object: ${JSON.stringify(parsed)}`);
  }

  const { score, rationale } = parsed as Record<string, unknown>;

  if (!Number.isInteger(score) || Number(score) < 1 || Number(score) > 10) {
    throw new Error(`Invalid judge score: ${JSON.stringify(score)}`);
  }

  if (typeof rationale !== "string" || !rationale.trim()) {
    throw new Error(`Invalid judge rationale: ${JSON.stringify(rationale)}`);
  }

  return {
    score: Number(score),
    rationale: rationale.trim(),
  };
}

async function loadEnvFile() {
  try {
    const envPath = path.join(rootDir, ".env");
    const contents = await readFile(envPath, "utf8");
    for (const line of contents.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) {
        continue;
      }
      const eq = trimmed.indexOf("=");
      if (eq === -1) {
        continue;
      }
      const key = trimmed.slice(0, eq).trim();
      let value = trimmed.slice(eq + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (!(key in process.env)) {
        process.env[key] = value;
      }
    }
  } catch {
    // .env is optional when ANTHROPIC_API_KEY is already exported
  }
}

async function generateReply(
  client: Anthropic,
  prompt: string,
): Promise<string> {
  const message = await client.messages.create({
    model: CHATBOT_MODEL,
    max_tokens: 1000,
    system: CHATBOT_SYSTEM_MESSAGE,
    tools: [CHATBOT_WEB_SEARCH_TOOL],
    messages: [{ role: "user", content: prompt }],
  });

  return extractText(message.content);
}

async function gradeReply(
  client: Anthropic,
  item: DatasetItem,
  response: string,
): Promise<JudgeResult> {
  const userContent = `Grade this chatbot turn.

category: ${item.category}
user_prompt: ${item.prompt}
chatbot_response: ${response}

Return only JSON: {"score": <1-10>, "rationale": "<brief reason>"}`;

  let lastError: Error | undefined;

  for (let attempt = 1; attempt <= 3; attempt++) {
    const message = await client.messages.create({
      model: CHATBOT_MODEL,
      max_tokens: 1000,
      system: JUDGE_SYSTEM,
      messages: [{ role: "user", content: userContent }],
    });

    const raw = extractText(message.content);
    try {
      return parseJudgeResult(raw);
    } catch (error) {
      lastError =
        error instanceof Error
          ? error
          : new Error(`Judge parse failed: ${String(error)}`);
      if (!raw) {
        lastError = new Error(
          `Judge returned empty content (stop_reason=${message.stop_reason})`,
        );
      }
    }
  }

  throw lastError ?? new Error("Judge failed after retries");
}

function printSummary(results: EvalResult[]) {
  const average =
    results.reduce((sum, item) => sum + item.score, 0) / results.length;

  console.log("\nEval results\n");
  console.log(
    `${"id".padEnd(8)} ${"category".padEnd(12)} ${"score".padEnd(6)} rationale`,
  );
  console.log("-".repeat(80));
  for (const item of results) {
    console.log(
      `${item.id.padEnd(8)} ${item.category.padEnd(12)} ${String(item.score).padEnd(6)} ${item.rationale}`,
    );
  }
  console.log("-".repeat(80));
  console.log(`Average score: ${average.toFixed(2)} / 10`);
  console.log(`Wrote ${resultsPath}`);
}

async function main() {
  await loadEnvFile();

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY is not set");
  }

  const dataset = JSON.parse(
    await readFile(datasetPath, "utf8"),
  ) as DatasetItem[];

  const client = new Anthropic({ apiKey });
  const results: EvalResult[] = [];

  for (const item of dataset) {
    process.stdout.write(`Evaluating ${item.id} (${item.category})... `);
    const response = await generateReply(client, item.prompt);
    const judgment = await gradeReply(client, item, response);
    results.push({
      ...item,
      response,
      score: judgment.score,
      rationale: judgment.rationale,
    });
    console.log(`score ${judgment.score}/10`);
  }

  await writeFile(resultsPath, `${JSON.stringify(results, null, 2)}\n`, "utf8");
  printSummary(results);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
