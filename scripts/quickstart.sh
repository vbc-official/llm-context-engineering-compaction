#!/usr/bin/env bash
set -euo pipefail

SKILL_ID="183"
SKILL_SLUG="llm-context-engineering-compaction"
REPO_URL="https://github.com/vbc-official/llm-context-engineering-compaction.git"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

show_help() {
  cat <<EOF
Usage: bash scripts/quickstart.sh [--info | --inputs | --checklist | --template FILE | --validate FILE | --install DIR]
Skill: [${SKILL_ID}] ${SKILL_SLUG}
EOF
}

show_info() {
  printf 'Skill ID: %s\n' "${SKILL_ID}"
  printf 'Slug:     %s\n' "${SKILL_SLUG}"
  printf 'Repo:     %s\n' "${REPO_URL}"
}

show_inputs() {
  printf 'Required inputs for %s:\n' "${SKILL_SLUG}"
  printf '  - %s: %s\n' "Model Context Limit" "Hard token ceiling and empirical 'effective reasoning' ceiling for the target model."
  printf '  - %s: %s\n' "Pinned Invariants" "Items that must never be compacted (system prompt, active user goal, safety rules, current task list)."
  printf '  - %s: %s\n' "Turn & Tool Profile" "Average tokens per user turn, assistant turn, and raw tool response."
  printf '  - %s: %s\n' "External Storage" "Pointer store (files, DB, artifact IDs) where full raw outputs can be offloaded."
}

show_checklist() {
  printf 'Verification checklist for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. [ ] Token budget allocator table per prompt component."
  printf '%s\n' "2. [ ] Tool-output offloading and aging policy."
  printf '%s\n' "3. [ ] Structured compaction prompt and schema (`KeyDecisions`, `VerifiedFacts`, `OpenQuestions`)."
  printf '%s\n' "4. [ ] Multi-turn compaction stress test verifying constraint retention."
}

MODE="${1:---info}"
case "${MODE}" in
  --help|-h) show_help ;;
  --info) show_info ;;
  --inputs) show_inputs ;;
  --checklist) show_checklist ;;
  --template)
    OUT_FILE="${2:-input-template.json}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --template "${OUT_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --template "${OUT_FILE}"; fi
    ;;
  --validate)
    IN_FILE="${2:?Missing input JSON file path}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --validate "${IN_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --validate "${IN_FILE}"; fi
    ;;
  --install)
    TARGET_DIR="${2:-.agents/skills/${SKILL_SLUG}}"
    git clone "${REPO_URL}" "${TARGET_DIR}"
    ;;
  *)
    show_help
    exit 1
    ;;
esac
