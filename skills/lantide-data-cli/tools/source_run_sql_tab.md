# source_run_sql_tab

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.3 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.3）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.source_run_sql_tab` |
| 類別 | 長尾（搜尋 + invoker） |
| 顯示名稱 | Source Run Sql Tab |
| Domain | `query` |
| 副作用 | `workspace_write`（政策類別 `materializes`） |
| 風險 | `high` |
| 需要確認 | 是 |
| 需要核准 | 是 |
| 前置條件 | tab_id |
| 政策 access mode | `execute` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: query rows. |
| 資料存取 | query_rows |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 否 — 不帶 session context 也會出現 |
| Tags | formal_execution, dag_rebuild, traceable_evidence |
| Aliases | — |
| 對應 Skill | lantide:plan-execution, lantide:report-authoring, lantide:report-verifier |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:55bf7ffb8580ce04a4ead7e70b889a432dfb48a7bae1207dcfe56891110265c6` |

## 用法

```bash
bash ./lantide.sh call source_run_sql_tab @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：這個工具不在精簡目錄裡；CLI 以 `capability_id` `lantide.tool.source_run_sql_tab` 把 `request.json` 當成 `arguments` 交給 `invoke_write_capability`。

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

- 政策可用性：`bound` — Availability: selected workspace required. Data access: query rows.
- 搜尋回報的未選區狀態 `workspace_selection_required`：execute/single_workspace、execute/multi_workspace、admin/single_workspace、admin/multi_workspace
- 選區後搜尋一律回報 `selected_workspace`；`binding_is_not_approval` 為 `true`，搜尋不會解鎖工具。
- 沒有已保存的工作也能呼叫：否；CLI 會回 `CLI_WORK_MISSING`，先 `bind` 或 `resume`。
- 跨工作區快照讀取：不行（`bound_only`）。

執行契約（搜尋投影附帶）：

```json
{
  "without_plan_ref": "Auditable exploration in Execute/Admin, not Report evidence.",
  "with_plan_ref": "Approved current Plan version and purpose required; no session execution grant."
}
```

## 請求 schema

`request.json` 的欄位契約；已扣除 CLI 代管的 `owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source`。

### 變體 1：搜尋能力 — execute、admin；single_workspace、multi_workspace

```json
{
  "type": "object",
  "properties": {
    "purpose": {
      "type": "string",
      "description": "Required whenever execution_plan_ref is supplied. Give this formal evidence step a concise business purpose (maximum 40 characters), e.g. 'Validate monthly active users'. Optional only for exploration without execution_plan_ref or post_execution_report_ref."
    },
    "tab_id": {
      "type": "string",
      "description": "Tab ID to source-run."
    },
    "large_remote_warning_ids": {
      "type": "array",
      "description": "Retry payload mapping tab_id to warning_id for large SQL Server remote tabs.",
      "items": {
        "type": "object",
        "properties": {
          "tab_id": {
            "type": "string"
          },
          "warning_id": {
            "type": "string"
          }
        },
        "required": [
          "tab_id",
          "warning_id"
        ]
      }
    },
    "post_execution_report_ref": {
      "type": "object",
      "description": "Optional supplementary report-evidence context after a plan is completed. Include project_id and file_name for the paired report. Omit for untracked exploration.",
      "properties": {
        "project_id": {
          "type": "string"
        },
        "file_name": {
          "type": "string"
        }
      }
    },
    "execution_plan_ref": {
      "type": "object",
      "description": "Optional formal evidence context. Include project_id, file_name, and plan_revision_digest only when this query belongs to an executing plan. When supplied, purpose is required. Omit both for exploration.",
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
    "tab_id"
  ]
}
```

暴露 schema digest `sha256:cc7ff74a2020df0d6bbe91b876a4ea8215001624785e5dd8e272f3550685c17d`；請求 schema digest `sha256:cc7ff74a2020df0d6bbe91b876a4ea8215001624785e5dd8e272f3550685c17d`。搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Source Run on a persist tab: re-execute upstream persist-tab dependencies in topological order, then the target tab. Not for agent caches. During Plan execution, purpose (max 40 chars) is required.

### 各模式補充

**execute（搜尋能力）**：MCP mode: execute. Side effect: materializes. Availability: selected workspace required. Data access: query rows. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output. This tool may require an explicit execute approval acknowledgment before it runs.

**admin（搜尋能力）**：MCP mode: admin. Side effect: materializes. Availability: selected workspace required. Data access: query rows. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 即時契約與版本

- `bash ./lantide.sh describe source_run_sql_tab`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.3` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.3`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
