# Context Window Budgeting, Summarization, and State Compaction (Quản lý ngân sách Context Window, tóm tắt và nén trạng thái)

> **Category / Danh mục:** AI, LLM & Agent Engineering | **Repository:** `vbc-official/llm-context-engineering-compaction` | **License:** MIT

- **EN:** Manages LLM context windows systematically through token budgeting, progressive tool-output trimming, structured state compaction, and anchored rolling summaries for long-running sessions.
- **VI:** **Quản lý ngân sách Context Window, tóm tắt và nén trạng thái** - Quản lý cửa sổ ngữ cảnh LLM có hệ thống thông qua phân bổ token, cắt gọn kết quả tool tăng tiến, nén trạng thái có cấu trúc và tóm tắt cuộn cho phiên chạy dài.

---

## 1. Overview & Core Capabilities / Tổng quan & Chức năng

This bilingual SEO skill equips AI agents and practitioners with a complete, repeatable execution workflow for **Context Window Budgeting, Summarization, and State Compaction** (**Quản lý ngân sách Context Window, tóm tắt và nén trạng thái**):
1. **Input Schema Enforcement / Kiểm tra đầu vào:** Validates 4 required input fields before execution begins.
2. **Structured 5-Step Workflow / Quy trình 5 bước chuẩn:** Guides execution from discovery and standards checks through final deliverable generation.
3. **Guardrails & Quality Gate / Kiểm soát chất lượng:** Enforces domain rules, highlights common failure modes, and provides a 4-item verification checklist.

## 2. When to Use & Sample Prompts / Khi nào sử dụng & Câu lệnh mẫu

- Long multi-turn conversations or coding/research agents approaching context limits or suffering from 'lost in the middle' degradation.
- Reducing per-turn input token costs and latency in high-turn agent loops.
- Designing a compaction strategy that preserves critical decisions, file paths, and constraints without losing fidelity.

**Sample Prompts (EN / VI):**
- *"Use `llm-context-engineering-compaction` to execute Context Window Budgeting, Summarization, and State Compaction for my current project."*
- *"Áp dụng skill `llm-context-engineering-compaction` (Quản lý ngân sách Context Window, tóm tắt và nén trạng thái) cho dự án hiện tại và xuất checklist nghiệm thu."*
- *"Generate the required input template and verification checklist for Context Window Budgeting, Summarization, and State Compaction."*

## 3. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn

- Context is a finite working memory, not an append-only archive; curate what enters and what stays.
- Prefer structured state objects (decisions, open tasks, verified facts, active files) over lossy prose summaries.
- Compact stale tool outputs and intermediate reasoning first while keeping recent turns and pinned invariants verbatim.
- Trigger compaction proactively at a safe watermark (for example, 70% to 75% of effective context) rather than waiting for overflow errors.

## 4. Required Inputs / Dữ liệu đầu vào

| Input Field | Requirement & Format |
| :--- | :--- |
| **Model Context Limit** | Hard token ceiling and empirical 'effective reasoning' ceiling for the target model. |
| **Pinned Invariants** | Items that must never be compacted (system prompt, active user goal, safety rules, current task list). |
| **Turn & Tool Profile** | Average tokens per user turn, assistant turn, and raw tool response. |
| **External Storage** | Pointer store (files, DB, artifact IDs) where full raw outputs can be offloaded. |

**Sample JSON Payload (`input.json`):**
```json
{
  "Model Context Limit": "<Hard token ceiling and empirical 'effective reas>",
  "Pinned Invariants": "<Items that must never be compacted (system promp>",
  "Turn & Tool Profile": "<Average tokens per user turn, assistant turn, an>",
  "External Storage": "<Pointer store (files, DB, artifact IDs) where fu>"
}
```

## 5. Step-by-Step Workflow / Quy trình thực hiện từng bước

### Step 1: Allocate an Explicit Token Budget
  - Partition the context window into fixed buckets: System/Tools (15%), Pinned State (10%), Working History (50%), Reserved Output + Safety Buffer (25%).
  - Count tokens before every model call using the target model's tokenizer or provider count endpoint.

### Step 2: Offload and Trim Heavy Tool Outputs
  - Save large raw tool outputs (logs, search dumps, file contents) to external storage and keep only a concise summary + reference pointer in chat history.
  - Replace old tool-call results (older than `N` turns) with a one-line status note ('Read config.json: confirmed port 8080').

### Step 3: Run Anchored Structured Compaction
  - When working history exceeds the 70% watermark, summarize the oldest turns into a structured state block: `UserGoal`, `KeyDecisions`, `VerifiedFacts`, `ModifiedArtifacts`, `OpenQuestions`.
  - Keep the most recent `K` turns (for example, last 3 to 5 turns) verbatim so immediate conversational flow remains sharp.

### Step 4: Preserve Prompt Cache Prefix
  - Place the compacted state block immediately after the static system/tool prefix or in a designated state slot so static prefixes remain cacheable.
  - Avoid rewriting the system prompt during compaction.

### Step 5: Verify No Critical Constraints Were Dropped
  - Run a lightweight check or assertion ensuring user constraints (format, language, exclusions) remain present in the compacted state.
  - Test multi-turn recall across 3+ compaction cycles to confirm zero goal drift.

## 6. Rules, Formulas & Guardrails / Quy tắc & Định mức kiểm soát

- Compaction Trigger Formula: Trigger compaction when `used_tokens >= 0.75 * effective_context_limit` (never wait for 100%).
- Tool-Output Cap: Never inject an un-truncated tool response larger than 15% of the remaining working budget; spill to an artifact/file and summarize.
- Verbatim Tail Rule: Always retain at least the latest 2 to 4 user/assistant exchanges verbatim after compaction.

## 7. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu

### Common Pitfalls to Avoid
- [!] Summarizing an already-summarized prose blob repeatedly ('telephone game'), which erases exact IDs, numbers, and constraints.
- [!] Letting raw HTML, stack traces, or 50-row JSON dumps accumulate in message history across 10 turns.
- [!] Truncating from the top blindly and accidentally deleting the original user objective or system constraints.

### Verification Checklist
- [ ] Token budget allocator table per prompt component.
- [ ] Tool-output offloading and aging policy.
- [ ] Structured compaction prompt and schema (`KeyDecisions`, `VerifiedFacts`, `OpenQuestions`).
- [ ] Multi-turn compaction stress test verifying constraint retention.

## 8. Installation & Repository Layout / Hướng dẫn Cài đặt & Cấu trúc Kho

### Quick Install / Cài đặt nhanh
```bash
git clone https://github.com/vbc-official/llm-context-engineering-compaction.git
```

- **Antigravity Plugin:** Copy this repository into `%USERPROFILE%\.gemini\config\plugins\llm-context-engineering-compaction` (Windows) or `~/.gemini/config/plugins/llm-context-engineering-compaction` (macOS/Linux).
- **Standalone Skill (Antigravity / Claude Code / Codex / Cursor / Gemini CLI):** Copy `skills/llm-context-engineering-compaction/` into `.agents/skills/llm-context-engineering-compaction` or `.claude/skills/llm-context-engineering-compaction`.

### Repository Layout / Cấu trúc tệp
```text
llm-context-engineering-compaction/
├── SKILL.md                              # Bilingual EN/VI agent instruction specification
├── skills/llm-context-engineering-compaction/SKILL.md         # Plugin-compatible skill path
├── plugin.json                           # Antigravity plugin manifest
├── README.md                             # Bilingual EN/VI user & SEO guide
└── assets/icon.svg
```

## License / Giấy phép

MIT License - Copyright (c) 2026 Vietnam Enterprise Community Development Co., Ltd. (VBC).
