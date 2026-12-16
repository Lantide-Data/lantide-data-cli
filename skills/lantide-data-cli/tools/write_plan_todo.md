# write_plan_todo

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.3 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.3）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.write_plan_todo` |
| 類別 | 長尾（搜尋 + invoker） |
| 顯示名稱 | Write Plan Todo |
| Domain | `plan` |
| 副作用 | `workspace_write`（政策類別 `progress_write`） |
| 風險 | `medium` |
| 需要確認 | 否 |
| 需要核准 | 否 |
| 前置條件 | todo_markdown, execution_plan_ref |
| 政策 access mode | `execute` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: artifact content. |
| 資料存取 | artifact_content |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 否 — 不帶 session context 也會出現 |
| Tags | execution_progress, gui_handoff |
| Aliases | write plan todo, update execution checklist |
| 對應 Skill | lantide:plan-execution, lantide:report-authoring, lantide:report-verifier |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:7e0da731c9d37e3cb936ff0098bf1fb16c10ba17119a93eef4a8031aca39542f` |

## 用法

```bash
bash ./lantide.sh call write_plan_todo @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：這個工具不在精簡目錄裡；CLI 以 `capability_id` `lantide.tool.write_plan_todo` 把 `request.json` 當成 `arguments` 交給 `invoke_write_capability`。

## 可用性

| Access mode | Scope | 直接目錄 | 搜尋能力 | CLI 路由 | 未選區時 | Context-gated |
| --- | --- | --- | --- | --- | --- | --- |
| `observe` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `observe` | `multi_workspace` | 否 | 否 | 不可用 | — | — |
| `draft` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `execute` | `single_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 否 |
| `execute` | `multi_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 否 |
| `admin` | `single_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 否 |
| `admin` | `multi_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 否 |

## 綁定

- 政策可用性：`bound` — Availability: selected workspace required. Data access: artifact content.
- 搜尋回報的未選區狀態 `workspace_selection_required`：execute/single_workspace、execute/multi_workspace、admin/single_workspace、admin/multi_workspace
- 選區後搜尋一律回報 `selected_workspace`；`binding_is_not_approval` 為 `true`，搜尋不會解鎖工具。
- 沒有已保存的工作也能呼叫：否；CLI 會回 `CLI_WORK_MISSING`，先 `bind` 或 `resume`。
- 跨工作區快照讀取：不行（`bound_only`）。

## 請求 schema

`request.json` 的欄位契約；已扣除 CLI 代管的 `owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source`。

### 變體 1：搜尋能力 — execute、admin；single_workspace、multi_workspace

```json
{
  "type": "object",
  "properties": {
    "todo_markdown": {
      "type": "string",
      "description": "Full Todo checklist markdown (max 4000 chars). Completed: '- [x] {step} - {one-sentence finding}'. Pending: '- [ ] {step}'."
    },
    "project_id": {
      "type": "string",
      "description": "Optional project ID; defaults to focused/executing plan context."
    },
    "report_todo_label": {
      "type": "string",
      "description": "Exact text of the pending Todo item that add_report should complete, without the '- [ ]' prefix. Provide this whenever the checklist contains a dedicated Report-writing item."
    },
    "file_name": {
      "type": "string",
      "description": "Optional plan file reference. Plan/report/reference file reference: canonical name (e.g. '01_plan.md'), stem (e.g. '01_plan'), or user display alias. Call list_project_files when unsure."
    },
    "execution_plan_ref": {
      "type": "object",
      "description": "Required explicit executing-plan context: project_id, file_name, and plan_revision_digest.",
      "properties": {
        "project_id": {
          "type": "string"
        },
        "file_name": {
          "type": "string"
        },
        "plan_revision_digest": {
          "type": "string"
        }
      }
    }
  },
  "required": [
    "todo_markdown",
    "execution_plan_ref"
  ]
}
```

暴露 schema digest `sha256:8f8010fa1fdeeb366d49ba192c1f46c73f22d61e4262ead8f581a652e2c63da4`；請求 schema digest `sha256:8f8010fa1fdeeb366d49ba192c1f46c73f22d61e4262ead8f581a652e2c63da4`。搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Write/replace the execution Todo checklist for the current executing plan (sidecar file, NOT the plan markdown). NOT update_plan — that edits the plan file and is unavailable during execution. REQUIRED: call before first run_query/run_sql_tab on first start, and after milestones. Use markdown checkboxes (- [ ] / - [x]). When the checklist has a Report-writing item, identify its exact label with report_todo_label so closeout never guesses by position. When marking done (- [x]), append ' - ' plus a one-sentence stage summary (e.g. '- [x] 异常关卡下钻 - 无异常数据'). Pending items: step name only.

### 各模式補充

**execute（搜尋能力）**：MCP mode: execute. Side effect: progress_write. Availability: selected workspace required. Data access: artifact content. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output.

**admin（搜尋能力）**：MCP mode: admin. Side effect: progress_write. Availability: selected workspace required. Data access: artifact content. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 即時契約與版本

- `bash ./lantide.sh describe write_plan_todo`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.3` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.3`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
