# read_artifact

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.2 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.2）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.read_artifact` |
| 類別 | 核心（精簡目錄直接呼叫） |
| 顯示名稱 | Read Artifact |
| Domain | `artifact` |
| 副作用 | `none`（政策類別 `read_only`） |
| 風險 | `low` |
| 需要確認 | 否 |
| 需要核准 | 否 |
| 前置條件 | type, project_id, file_name |
| 政策 access mode | `observe` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: artifact content. |
| 資料存取 | artifact_content |
| 工作區讀取範圍 | `cross_workspace_snapshot` |
| Context-gated | 否 — 不帶 session context 也會出現 |
| Tags | artifact_read |
| Aliases | read plan, read report, read reference, read markdown report, read project reference |
| 對應 Skill | — |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:6672d834428e2966201b8b0eac201c09c23ba4ea07e376a7cc8c29270cf08ec3` |
| 目錄揭露（`x-lantide`） | `{"availability": "bound", "dataAccess": ["artifact_content"], "workspaceReadScope": "cross_workspace_snapshot"}` |

## 用法

```bash
bash ./lantide.sh call read_artifact @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：精簡目錄有這個工具時，CLI 直接呼叫它；各模式是否可用見下表。

跨工作區快照讀取（只走 `invoke_read_capability`；需要已保存的工作，且目標必須是另一個工作區）：

```bash
bash ./lantide.sh call read_artifact @request.json --in TARGET_WORKSPACE_ID [--snapshot SNAPSHOT_ID] [--source-workspace-id SOURCE_WORKSPACE_ID]
```

## 可用性

| Access mode | Scope | 直接目錄 | 搜尋能力 | CLI 路由 | 未選區時 | Context-gated |
| --- | --- | --- | --- | --- | --- | --- |
| `observe` | `single_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 否 |
| `observe` | `multi_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 否 |
| `draft` | `single_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 否 |
| `execute` | `single_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 否 |
| `execute` | `multi_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 否 |
| `admin` | `single_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 否 |
| `admin` | `multi_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 否 |

## 綁定

- 政策可用性：`bound` — Availability: selected workspace required. Data access: artifact content.
- 搜尋回報的未選區狀態 `workspace_selection_required`：observe/single_workspace、observe/multi_workspace、draft/single_workspace、execute/single_workspace、execute/multi_workspace、admin/single_workspace、admin/multi_workspace
- 選區後搜尋一律回報 `selected_workspace`；`binding_is_not_approval` 為 `true`，搜尋不會解鎖工具。
- 沒有已保存的工作也能呼叫：否；CLI 會回 `CLI_WORK_MISSING`，先 `bind` 或 `resume`。
- 跨工作區快照讀取：可以（`workspace_read_scope=cross_workspace_snapshot`），用 `--in`；不切區，也不改變寫入端。

## 請求 schema

`request.json` 的欄位契約；已扣除 CLI 代管的 `owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source`。

### 變體 1：直接呼叫與搜尋能力 — observe、draft、execute、admin；single_workspace、multi_workspace

```json
{
  "type": "object",
  "properties": {
    "type": {
      "type": "string",
      "enum": [
        "plan",
        "report",
        "reference"
      ],
      "description": "Artifact kind. Must match the file on disk."
    },
    "project_id": {
      "type": "string",
      "description": "Project ID."
    },
    "file_name": {
      "type": "string",
      "description": "Plan/report/reference file reference: canonical name (e.g. '01_plan.md'), stem (e.g. '01_plan'), or user display alias. Call list_project_files when unsure."
    },
    "include_execution_record": {
      "type": "boolean",
      "description": "Plan only. Include execution snapshot when plan is executed or deprecated.",
      "default": false
    },
    "include_execution_sql": {
      "type": "boolean",
      "description": "Plan only. Include execution-time SQL; requires include_execution_record.",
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
      "default": "chunk",
      "description": "execution_summary and execution_steps are plan-only."
    },
    "cursor": {
      "type": "string"
    },
    "section": {
      "type": "string"
    },
    "step_id": {
      "type": "string",
      "description": "Plan only. Execution step id."
    },
    "max_chars": {
      "type": "integer",
      "minimum": 256,
      "maximum": 16000,
      "default": 6000
    }
  },
  "required": [
    "type",
    "project_id",
    "file_name"
  ]
}
```

暴露 schema digest `sha256:0e4e0f04d7e9b5bef27f7477e1c9b5d04966e8ca2e446849df9ea59683bad511`、`sha256:662eb5edc9b50b71e7a5dcd2cc1647e4ff5a9b6f936bb84d8b14359ce0e9f480`；請求 schema digest `sha256:662eb5edc9b50b71e7a5dcd2cc1647e4ff5a9b6f936bb84d8b14359ce0e9f480`。直接目錄另含 `expected_workspace_id`、`owner_key`（CLI 代管，已扣除）；搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Read a Plan, Markdown Report, or Project Reference. Required type is plan, report, or reference; always pass project_id and file_name. Pagination matches the specialized readers (mode, cursor, section, max_chars). Plan-only fields (execution_summary/execution_steps, include_execution_*, step_id) are valid only when type=plan. Specialized read_plan/read_report/read_reference remain callable.

### 各模式補充

**observe**：MCP mode: observe. Side effect: read_only. Availability: selected workspace required. Data access: artifact content.

**draft**：MCP mode: draft. Side effect: read_only. Availability: selected workspace required. Data access: artifact content. Draft outputs are reviewable artifacts only. Do not treat this as formal execution or confirmed analysis. When a draft changes workspace content, hand off to GUI review before relying on it.

**execute**：MCP mode: execute. Side effect: read_only. Availability: selected workspace required. Data access: artifact content. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output.

**admin**：MCP mode: admin. Side effect: read_only. Availability: selected workspace required. Data access: artifact content. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 結果契約

Follow next_cursor until truncated=false. Content is Markdown, not a structured analysis result.

輸出 schema（欄位是條件性的）：

```json
{
  "type": "object",
  "properties": {
    "content": {
      "type": "string"
    },
    "content_digest": {
      "type": "string"
    },
    "truncated": {
      "type": "boolean"
    },
    "status": {
      "type": "string"
    },
    "code": {
      "type": "string"
    },
    "message": {
      "type": "string"
    }
  }
}
```

輸入範例：無。

適用範圍：Documented fields are conditional; error and pending responses may omit success fields.

## 即時契約與版本

- `bash ./lantide.sh describe read_artifact`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.2` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.2`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
