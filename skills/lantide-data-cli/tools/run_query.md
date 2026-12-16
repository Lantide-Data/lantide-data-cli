# run_query

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.3 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.3）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.run_query` |
| 類別 | 核心（精簡目錄直接呼叫） |
| 顯示名稱 | Run Query |
| Domain | `query` |
| 副作用 | `workspace_write`（政策類別 `materializes`） |
| 風險 | `high` |
| 需要確認 | 是 |
| 需要核准 | 是 |
| 前置條件 | sql |
| 政策 access mode | `execute` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: query rows. |
| 資料存取 | query_rows |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 否 — 不帶 session context 也會出現 |
| Tags | formal_execution, query_execution, traceable_evidence |
| Aliases | execute sql, run readonly query |
| 對應 Skill | lantide:plan-execution, lantide:report-authoring, lantide:report-verifier |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:a28be79d74bc68dc376a47927074fa669c8f36adc64f1ef6af60e1c2f69f01de` |
| 目錄揭露（`x-lantide`） | `{"availability": "bound", "dataAccess": ["query_rows"], "workspaceReadScope": "bound_only"}` |

## 用法

```bash
bash ./lantide.sh call run_query @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：精簡目錄有這個工具時，CLI 直接呼叫它；各模式是否可用見下表。

## 可用性

| Access mode | Scope | 直接目錄 | 搜尋能力 | CLI 路由 | 未選區時 | Context-gated |
| --- | --- | --- | --- | --- | --- | --- |
| `observe` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `observe` | `multi_workspace` | 否 | 否 | 不可用 | — | — |
| `draft` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `execute` | `single_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 否 |
| `execute` | `multi_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 否 |
| `admin` | `single_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 否 |
| `admin` | `multi_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 否 |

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

### 變體 1：直接呼叫與搜尋能力 — execute、admin；single_workspace、multi_workspace

```json
{
  "type": "object",
  "properties": {
    "purpose": {
      "type": "string",
      "description": "Required whenever execution_plan_ref is supplied. Give this formal evidence step a concise business purpose (maximum 40 characters), e.g. 'Validate monthly active users'. Optional only for exploration without execution_plan_ref or post_execution_report_ref."
    },
    "result_label": {
      "type": "string",
      "description": "Optional label for the result set."
    },
    "materialize": {
      "type": "boolean",
      "description": "Optional override. System infers materialization when omitted/false except for lightweight single-table LIMIT probes.",
      "default": false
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
    "sql": {
      "type": "string",
      "description": "SQL statement to execute."
    },
    "acknowledge_large_remote_result": {
      "type": "boolean",
      "description": "Set true when retrying after the user confirms a large SQL Server remote result.",
      "default": false
    },
    "large_remote_warning_id": {
      "type": "string",
      "description": "Warning ID from SQLSERVER_LARGE_REMOTE_WARNING_REQUIRED; retry with acknowledge_large_remote_result=true."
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
    "sql"
  ]
}
```

暴露 schema digest `sha256:dc51dd57365a77295da6bcc231b18613e1cc9ed3ed498acfffeb73b8a0735ed7`、`sha256:a6b06e017a3b43462486c3f41041732740e0abc107b84ffb78326ee88bc2398a`；請求 schema digest `sha256:a6b06e017a3b43462486c3f41041732740e0abc107b84ffb78326ee88bc2398a`。直接目錄另含 `expected_workspace_id`、`owner_key`（CLI 代管，已扣除）；搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Execute SQL. Returns up to 200 preview rows plus result_id. Scope is local files, cached tables, external SQL databases, and materialized MCP snapshots (show_tables type=mcp_materialized). Do not use this for SQL aimed at a live MCP source (type=mcp_source): that SQL belongs to the remote warehouse tool (for example query_data) via mcp_explore, and the MCP alias is not part of the SQL. Materialization is inferred by the system: multi-step, cached references, and complex queries are materialized as agent caches for later FROM references. SQL Server / Azure SQL (ODBC) requires staged single-source queries (DuckDB-compatible SQL, alias.schema.object); cross-source work must materialize a filtered upstream result first. During Plan execution, purpose (max 40 chars) is required.

### 各模式補充

**execute**：MCP mode: execute. Side effect: materializes. Availability: selected workspace required. Data access: query rows. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output. This tool may require an explicit execute approval acknowledgment before it runs.

**admin**：MCP mode: admin. Side effect: materializes. Availability: selected workspace required. Data access: query rows. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 結果契約

Use result_id with query_result or stage_result_export. This does not promise asset_id. cached_table_name is conditional on materialization.

輸出 schema（欄位是條件性的）：

```json
{
  "type": "object",
  "properties": {
    "result_id": {
      "type": "string"
    },
    "preview_rows": {
      "type": "array"
    },
    "cached_table_name": {
      "type": "string"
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

輸入範例：

```json
[
  {
    "sql": "SELECT 1 AS value"
  }
]
```

適用範圍：Documented fields are conditional; error and pending responses may omit success fields.

## 即時契約與版本

- `bash ./lantide.sh describe run_query`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.3` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.3`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
