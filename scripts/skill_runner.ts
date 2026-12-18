import fs from "node:fs";
import path from "node:path";

export interface SkillInputSpec {
  field: string;
  detail: string;
}

export interface WorkflowStepSpec {
  stepTitle: string;
  actions: string[];
}

export interface SkillSpecification {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  language: string;
  inputsRequired: SkillInputSpec[];
  workflowSteps: WorkflowStepSpec[];
  rules: string[];
  pitfalls: string[];
  checklist: string[];
}

export interface ValidationSummary {
  slug: string;
  ready: boolean;
  readinessPercent: number;
  presentFields: string[];
  missingFields: string[];
}

export const SKILL_SPEC: SkillSpecification = {
  "id": "183",
  "slug": "llm-context-engineering-compaction",
  "title": "Context Window Budgeting, Summarization, and State Compaction",
  "description": "Manages LLM context windows systematically through token budgeting, progressive tool-output trimming, structured state compaction, and anchored rolling summaries for long-running sessions.",
  "category": "AI, LLM & Agent Engineering",
  "language": "en",
  "nd30Compliant": false,
  "inputsRequired": [
    {
      "field": "Model Context Limit",
      "detail": "Hard token ceiling and empirical 'effective reasoning' ceiling for the target model."
    },
    {
      "field": "Pinned Invariants",
      "detail": "Items that must never be compacted (system prompt, active user goal, safety rules, current task list)."
    },
    {
      "field": "Turn & Tool Profile",
      "detail": "Average tokens per user turn, assistant turn, and raw tool response."
    },
    {
      "field": "External Storage",
      "detail": "Pointer store (files, DB, artifact IDs) where full raw outputs can be offloaded."
    }
  ],
  "workflowSteps": [
    {
      "stepTitle": "Allocate an Explicit Token Budget",
      "actions": [
        "Partition the context window into fixed buckets: System/Tools (15%), Pinned State (10%), Working History (50%), Reserved Output + Safety Buffer (25%).",
        "Count tokens before every model call using the target model's tokenizer or provider count endpoint."
      ]
    },
    {
      "stepTitle": "Offload and Trim Heavy Tool Outputs",
      "actions": [
        "Save large raw tool outputs (logs, search dumps, file contents) to external storage and keep only a concise summary + reference pointer in chat history.",
        "Replace old tool-call results (older than `N` turns) with a one-line status note ('Read config.json: confirmed port 8080')."
      ]
    },
    {
      "stepTitle": "Run Anchored Structured Compaction",
      "actions": [
        "When working history exceeds the 70% watermark, summarize the oldest turns into a structured state block: `UserGoal`, `KeyDecisions`, `VerifiedFacts`, `ModifiedArtifacts`, `OpenQuestions`.",
        "Keep the most recent `K` turns (for example, last 3 to 5 turns) verbatim so immediate conversational flow remains sharp."
      ]
    },
    {
      "stepTitle": "Preserve Prompt Cache Prefix",
      "actions": [
        "Place the compacted state block immediately after the static system/tool prefix or in a designated state slot so static prefixes remain cacheable.",
        "Avoid rewriting the system prompt during compaction."
      ]
    },
    {
      "stepTitle": "Verify No Critical Constraints Were Dropped",
      "actions": [
        "Run a lightweight check or assertion ensuring user constraints (format, language, exclusions) remain present in the compacted state.",
        "Test multi-turn recall across 3+ compaction cycles to confirm zero goal drift."
      ]
    }
  ],
  "rules": [
    "Compaction Trigger Formula: Trigger compaction when `used_tokens >= 0.75 * effective_context_limit` (never wait for 100%).",
    "Tool-Output Cap: Never inject an un-truncated tool response larger than 15% of the remaining working budget; spill to an artifact/file and summarize.",
    "Verbatim Tail Rule: Always retain at least the latest 2 to 4 user/assistant exchanges verbatim after compaction."
  ],
  "pitfalls": [
    "Summarizing an already-summarized prose blob repeatedly ('telephone game'), which erases exact IDs, numbers, and constraints.",
    "Letting raw HTML, stack traces, or 50-row JSON dumps accumulate in message history across 10 turns.",
    "Truncating from the top blindly and accidentally deleting the original user objective or system constraints."
  ],
  "checklist": [
    "Token budget allocator table per prompt component.",
    "Tool-output offloading and aging policy.",
    "Structured compaction prompt and schema (`KeyDecisions`, `VerifiedFacts`, `OpenQuestions`).",
    "Multi-turn compaction stress test verifying constraint retention."
  ]
};

export function createInputTemplate(): Record<string, string> {
  const template: Record<string, string> = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    template[item.field] = "";
  }
  return template;
}

export function validateSkillInput(payload: Record<string, unknown>): ValidationSummary {
  const presentFields: string[] = [];
  const missingFields: string[] = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const raw = payload[item.field];
    const hasValue = raw !== undefined && raw !== null && String(raw).trim().length > 0;
    if (hasValue) presentFields.push(item.field);
    else missingFields.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const readinessPercent = total > 0 ? Math.round((presentFields.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missingFields.length === 0, readinessPercent, presentFields, missingFields };
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.includes("--checklist")) {
    console.log(SKILL_SPEC.checklist.map((item, idx) => `${idx + 1}. [ ] ${item}`).join("\n"));
    return;
  }
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const outPath = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(outPath, JSON.stringify(createInputTemplate(), null, 2) + "\n", "utf8");
    console.log("Wrote template:", outPath);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")) as Record<string, unknown>;
    const result = validateSkillInput(parsed);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    inputs: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (process.argv[1] && process.argv[1].endsWith("skill_runner.ts")) {
  runCli();
}
