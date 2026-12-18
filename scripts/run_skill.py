#!/usr/bin/env python3
"""Python runner and input validator for llm-context-engineering-compaction."""

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

SKILL_SPEC: Dict[str, Any] = json.loads(r"""{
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
}""")


def build_template() -> Dict[str, str]:
    """Create starter JSON keyed by every required field."""
    return {item["field"]: "" for item in SKILL_SPEC["inputsRequired"]}


def validate_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Validate input JSON against required fields."""
    missing: List[str] = []
    present: List[str] = []
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        val = payload.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            missing.append(field)
        else:
            present.append(field)
    total = len(SKILL_SPEC["inputsRequired"])
    score = round((len(present) / total) * 100, 1) if total else 100.0
    return {
        "skill": SKILL_SPEC["slug"],
        "ready": len(missing) == 0,
        "readinessPercent": score,
        "presentFields": present,
        "missingFields": missing,
    }


def render_runbook(payload: Dict[str, Any]) -> str:
    """Render structured Markdown runbook from supplied inputs."""
    lines = [
        f"# Runbook: [{SKILL_SPEC['id']}] {SKILL_SPEC['title']}",
        f"- Category: {SKILL_SPEC['category']}",
        "",
        "## Provided Inputs",
    ]
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        lines.append(f"- **{field}**: {payload.get(field, '<missing>')}")
    lines.append("")
    lines.append("## Workflow Steps")
    for idx, step in enumerate(SKILL_SPEC["workflowSteps"], start=1):
        lines.append(f"{idx}. **{step['stepTitle']}**")
        for act in step["actions"]:
            lines.append(f"   - {act}")
    lines.append("")
    lines.append("## Checklist")
    for chk in SKILL_SPEC["checklist"]:
        lines.append(f"- [ ] {chk}")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=f"Runner for {SKILL_SPEC['slug']}")
    parser.add_argument("--info", action="store_true")
    parser.add_argument("--checklist", action="store_true")
    parser.add_argument("--template", metavar="FILE")
    parser.add_argument("--validate", metavar="FILE")
    parser.add_argument("--runbook", metavar="FILE")
    args = parser.parse_args()

    if args.template:
        out_path = Path(args.template)
        out_path.write_text(json.dumps(build_template(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote starter input template to {out_path}")
        return 0
    if args.validate:
        data = json.loads(Path(args.validate).read_text(encoding="utf-8"))
        report = validate_payload(data)
        print(json.dumps(report, indent=2, ensure_ascii=False))
        return 0 if report["ready"] else 2
    if args.runbook:
        data = json.loads(Path(args.runbook).read_text(encoding="utf-8"))
        print(render_runbook(data))
        return 0
    if args.checklist:
        for idx, chk in enumerate(SKILL_SPEC["checklist"], start=1):
            print(f"{idx}. [ ] {chk}")
        return 0

    print(json.dumps({
        "id": SKILL_SPEC["id"],
        "slug": SKILL_SPEC["slug"],
        "title": SKILL_SPEC["title"],
        "category": SKILL_SPEC["category"],
        "requiredInputCount": len(SKILL_SPEC["inputsRequired"]),
        "workflowStepCount": len(SKILL_SPEC["workflowSteps"]),
    }, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
