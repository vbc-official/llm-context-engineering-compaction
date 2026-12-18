#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const SKILL_SPEC = {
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

function buildTemplate() {
  const tpl = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    tpl[item.field] = "";
  }
  return tpl;
}

function validateInput(payload) {
  const present = [];
  const missing = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const val = payload[item.field];
    if (val === undefined || val === null || String(val).trim() === "") missing.push(item.field);
    else present.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const score = total > 0 ? Math.round((present.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missing.length === 0, readinessPercent: score, presentFields: present, missingFields: missing };
}

function renderFullPlaybook(payload) {
  const val = validateInput(payload || {});
  const out = [
    `# Playbook: [${SKILL_SPEC.id}] ${SKILL_SPEC.title}`,
    `Ready: ${val.ready} (${val.readinessPercent}%)`,
    "",
    "## Steps",
  ];
  SKILL_SPEC.workflowSteps.forEach((s, i) => {
    out.push(`${i + 1}. ${s.stepTitle}`);
    s.actions.forEach((a) => out.push(`   - ${a}`));
  });
  out.push("", "## Rules");
  SKILL_SPEC.rules.forEach((r) => out.push(`- ${r}`));
  return out.join("\n");
}

function main() {
  const args = process.argv.slice(2);
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const target = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(target, JSON.stringify(buildTemplate(), null, 2) + "\n", "utf8");
    console.log("Created template:", target);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const result = validateInput(JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")));
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  if (args.includes("--checklist")) {
    SKILL_SPEC.checklist.forEach((item, i) => console.log(`${i + 1}. [ ] ${item}`));
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    requiredFields: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (require.main === module) {
  main();
}

module.exports = { SKILL_SPEC, buildTemplate, validateInput };
