# open_artifact

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.3 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.3）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.open_artifact` |
| 類別 | 核心（精簡目錄直接呼叫） |
| 顯示名稱 | Open Artifact |
| Domain | `artifact` |
| 副作用 | `external_write`（政策類別 `gui_focus`） |
| 風險 | `low` |
| 需要確認 | 否 |
| 需要核准 | 否 |
| 前置條件 | type, project_id, file_name |
| 政策 access mode | `observe` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: artifact content. |
| 資料存取 | artifact_content |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 否 — 不帶 session context 也會出現 |
| Tags | artifact_read, gui_handoff |
| Aliases | open plan, open report, open reference, open markdown report, open project reference |
| 對應 Skill | — |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:899296c8eb09da3140978c1d895c0d5baac9ee805f118aa8943bcddc234d58d8` |
| 目錄揭露（`x-lantide`） | `{"availability": "bound", "dataAccess": ["artifact_content"], "workspaceReadScope": "bound_only"}` |

## 用法

```bash
bash ./lantide.sh call open_artifact @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：精簡目錄有這個工具時，CLI 直接呼叫它；各模式是否可用見下表。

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
- 跨工作區快照讀取：不行（`bound_only`）。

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
    }
  },
  "required": [
    "type",
    "project_id",
    "file_name"
  ]
}
```

暴露 schema digest `sha256:2f29bcd2ab4065ab5bf49839b65d044586d8aea507bc92ccade4c344ae5df269`、`sha256:c0b56d0231ae824e8553cd49176be420d5e06a2e0f66da8fb0c855d87abba5dc`；請求 schema digest `sha256:c0b56d0231ae824e8553cd49176be420d5e06a2e0f66da8fb0c855d87abba5dc`。直接目錄另含 `expected_workspace_id`、`owner_key`（CLI 代管，已扣除）；搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Open a Plan, Markdown Report, or Project Reference in the UI. Required type is plan, report, or reference; always pass project_id and file_name. Does not open SQL tabs. Specialized open_plan/open_report remain callable.

### 各模式補充

**observe**：MCP mode: observe. Side effect: gui_focus. Availability: selected workspace required. Data access: artifact content.

**draft**：MCP mode: draft. Side effect: gui_focus. Availability: selected workspace required. Data access: artifact content. Draft outputs are reviewable artifacts only. Do not treat this as formal execution or confirmed analysis. When a draft changes workspace content, hand off to GUI review before relying on it.

**execute**：MCP mode: execute. Side effect: gui_focus. Availability: selected workspace required. Data access: artifact content. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output.

**admin**：MCP mode: admin. Side effect: gui_focus. Availability: selected workspace required. Data access: artifact content. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 即時契約與版本

- `bash ./lantide.sh describe open_artifact`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.3` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.3`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
