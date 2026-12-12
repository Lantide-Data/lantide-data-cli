# read_plan

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.2 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.2）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.read_plan` |
| 類別 | 長尾（搜尋 + invoker） |
| 顯示名稱 | Read Plan |
| Domain | `plan` |
| 副作用 | `none`（政策類別 `read_only`） |
| 風險 | `low` |
| 需要確認 | 否 |
| 需要核准 | 否 |
| 前置條件 | project_id |
| 政策 access mode | `observe` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: artifact content. |
| 資料存取 | artifact_content |
| 工作區讀取範圍 | `cross_workspace_snapshot` |
| Context-gated | 否 — 不帶 session context 也會出現 |
| Tags | artifact_read, planning_context |
| Aliases | — |
| 對應 Skill | — |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:e82f275e69739cf4f3690113bc7deee549b552bd645990694794cba50dd43562` |

## 用法

```bash
bash ./lantide.sh call read_plan @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：這個工具不在精簡目錄裡；CLI 以 `capability_id` `lantide.tool.read_plan` 把 `request.json` 當成 `arguments` 交給 `invoke_read_capability`。

跨工作區快照讀取（只走 `invoke_read_capability`；需要已保存的工作，且目標必須是另一個工作區）：

```bash
bash ./lantide.sh call read_plan @request.json --in TARGET_WORKSPACE_ID [--snapshot SNAPSHOT_ID] [--source-workspace-id SOURCE_WORKSPACE_ID]
```

## 可用性

| Access mode | Scope | 直接目錄 | 搜尋能力 | CLI 路由 | 未選區時 | Context-gated |
| --- | --- | --- | --- | --- | --- | --- |
| `observe` | `single_workspace` | 否 | 是 | `invoke_read_capability` | `workspace_selection_required` | 否 |
| `observe` | `multi_workspace` | 否 | 是 | `invoke_read_capability` | `workspace_selection_required` | 否 |
| `draft` | `single_workspace` | 否 | 是 | `invoke_read_capability` | `workspace_selection_required` | 否 |
| `execute` | `single_workspace` | 否 | 是 | `invoke_read_capability` | `workspace_selection_required` | 否 |
| `execute` | `multi_workspace` | 否 | 是 | `invoke_read_capability` | `workspace_selection_required` | 否 |
| `admin` | `single_workspace` | 否 | 是 | `invoke_read_capability` | `workspace_selection_required` | 否 |
| `admin` | `multi_workspace` | 否 | 是 | `invoke_read_capability` | `workspace_selection_required` | 否 |

## 綁定

- 政策可用性：`bound` — Availability: selected workspace required. Data access: artifact content.
- 搜尋回報的未選區狀態 `workspace_selection_required`：observe/single_workspace、observe/multi_workspace、draft/single_workspace、execute/single_workspace、execute/multi_workspace、admin/single_workspace、admin/multi_workspace
- 選區後搜尋一律回報 `selected_workspace`；`binding_is_not_approval` 為 `true`，搜尋不會解鎖工具。
- 沒有已保存的工作也能呼叫：否；CLI 會回 `CLI_WORK_MISSING`，先 `bind` 或 `resume`。
- 跨工作區快照讀取：可以（`workspace_read_scope=cross_workspace_snapshot`），用 `--in`；不切區，也不改變寫入端。

## 請求 schema

`request.json` 的欄位契約；已扣除 CLI 代管的 `owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source`。

### 變體 1：搜尋能力 — observe、draft、execute、admin；single_workspace、multi_workspace

```json
{
  "type": "object",
  "properties": {
    "project_id": {
      "type": "string",
      "description": "Project ID."
    },
    "file_name": {
      "type": "string",
      "description": "Plan/report/reference file reference: canonical name (e.g. '01_plan.md'), stem (e.g. '01_plan'), or user display alias. Call list_project_files when unsure. Optional in MCP sessions; when omitted, reads the latest non-archived plan in the project."
    },
    "include_execution_record": {
      "type": "boolean",
      "description": "If true and plan_status is executed or deprecated, include execution_record (todo, steps, paired report). Default false.",
      "default": false
    },
    "include_execution_sql": {
      "type": "boolean",
      "description": "When include_execution_record is true, include full execution-time SQL per step (default false). Use for reproduction or diff vs live tabs.",
      "default": false
    },
    "mode": {
      "type": "string",
      "enum": [
        "outline",
        "chunk",
        "section",
        "full",
        "execution_summary",
        "execution_steps"
      ],
      "default": "chunk"
    },
    "cursor": {
      "type": "string"
    },
    "section": {
      "type": "string"
    },
    "step_id": {
      "type": "string"
    },
    "max_chars": {
      "type": "integer",
      "minimum": 256,
      "maximum": 16000,
      "default": 6000
    }
  },
  "required": [
    "project_id"
  ]
}
```

暴露 schema digest `sha256:6945d90449f02d80d409b717feb32b9108dcea2698f9169667d3ff83b95bd5c7`；請求 schema digest `sha256:6945d90449f02d80d409b717feb32b9108dcea2698f9169667d3ff83b95bd5c7`。搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Read Plan Markdown by bounded chunk, outline, H2 section, or safe full mode; execution_summary/execution_steps paginate progress and SQL separately. Follow next_cursor until truncated=false. When annotations exist, returns annotations sidecar document plus open/active counts. Content is clean markdown without <mark> tags. Set include_execution_record=true on executed or deprecated plans to get todo, steps, and report linkage. For reproduction or SQL diff vs live tabs, also set include_execution_sql=true (requires include_execution_record). Live tab SQL still requires open_sql_tab. Executed plans called without those flags return suggested_tool and agent_action to retry with them.

### 各模式補充

**observe（搜尋能力）**：MCP mode: observe. Side effect: read_only. Availability: selected workspace required. Data access: artifact content.

**draft（搜尋能力）**：MCP mode: draft. Side effect: read_only. Availability: selected workspace required. Data access: artifact content. Draft outputs are reviewable artifacts only. Do not treat this as formal execution or confirmed analysis. When a draft changes workspace content, hand off to GUI review before relying on it.

**execute（搜尋能力）**：MCP mode: execute. Side effect: read_only. Availability: selected workspace required. Data access: artifact content. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output.

**admin（搜尋能力）**：MCP mode: admin. Side effect: read_only. Availability: selected workspace required. Data access: artifact content. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 即時契約與版本

- `bash ./lantide.sh describe read_plan`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.2` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.2`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
