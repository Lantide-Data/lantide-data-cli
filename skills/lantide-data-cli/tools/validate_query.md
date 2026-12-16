# validate_query

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.3 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.3）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.validate_query` |
| 類別 | 核心（精簡目錄直接呼叫） |
| 顯示名稱 | Validate Query |
| Domain | `query` |
| 副作用 | `none`（政策類別 `readonly_probe`） |
| 風險 | `medium` |
| 需要確認 | 否 |
| 需要核准 | 否 |
| 前置條件 | sql |
| 政策 access mode | `draft` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: query rows. |
| 資料存取 | query_rows |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 否 — 不帶 session context 也會出現 |
| Tags | sql_validation, readonly_probe |
| Aliases | validate sql, check readonly query |
| 對應 Skill | — |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:d7dfa1088419db0f58b32477406f479868083548c210af54fb06a68bbcb91c5f` |
| 目錄揭露（`x-lantide`） | `{"availability": "bound", "dataAccess": ["query_rows"], "workspaceReadScope": "bound_only"}` |

## 用法

```bash
bash ./lantide.sh call validate_query @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：精簡目錄有這個工具時，CLI 直接呼叫它；各模式是否可用見下表。

## 可用性

| Access mode | Scope | 直接目錄 | 搜尋能力 | CLI 路由 | 未選區時 | Context-gated |
| --- | --- | --- | --- | --- | --- | --- |
| `observe` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `observe` | `multi_workspace` | 否 | 否 | 不可用 | — | — |
| `draft` | `single_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 否 |
| `execute` | `single_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 否 |
| `execute` | `multi_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 否 |
| `admin` | `single_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 否 |
| `admin` | `multi_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 否 |

## 綁定

- 政策可用性：`bound` — Availability: selected workspace required. Data access: query rows.
- 搜尋回報的未選區狀態 `workspace_selection_required`：draft/single_workspace、execute/single_workspace、execute/multi_workspace、admin/single_workspace、admin/multi_workspace
- 選區後搜尋一律回報 `selected_workspace`；`binding_is_not_approval` 為 `true`，搜尋不會解鎖工具。
- 沒有已保存的工作也能呼叫：否；CLI 會回 `CLI_WORK_MISSING`，先 `bind` 或 `resume`。
- 跨工作區快照讀取：不行（`bound_only`）。

## 請求 schema

`request.json` 的欄位契約；已扣除 CLI 代管的 `owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source`。

### 變體 1：直接呼叫與搜尋能力 — draft、execute、admin；single_workspace、multi_workspace

```json
{
  "type": "object",
  "properties": {
    "sql": {
      "type": "string",
      "description": "SQL statement to validate."
    },
    "large_remote_warning_id": {
      "type": "string",
      "description": "Optional warning ID when re-checking a previously blocked remote SQL Server query."
    }
  },
  "required": [
    "sql"
  ]
}
```

暴露 schema digest `sha256:b9e0630e571d55062e908e3c12120ec46f00bf8a0ef7812226624a352f65c166`、`sha256:feb1d537e373785d1c1d4956eaeb5a2293cdd2b1df16131d2ee995b63953b539`；請求 schema digest `sha256:feb1d537e373785d1c1d4956eaeb5a2293cdd2b1df16131d2ee995b63953b539`。直接目錄另含 `expected_workspace_id`、`owner_key`（CLI 代管，已扣除）；搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Validate SQL syntax and executability (runs with LIMIT 0). Scope is local files, cached tables, external SQL databases, and materialized MCP snapshots (show_tables type=mcp_materialized). Do not use this for SQL aimed at a live MCP source (type=mcp_source): that SQL belongs to the remote warehouse tool (for example query_data) via mcp_explore, and the MCP alias is not part of the SQL. Returns only ok or error — no row data. Do NOT use for analysis. SQL Server / Azure SQL (ODBC) uses staged single-source queries: write DuckDB-compatible SQL with alias.schema.object; cross-source work requires materializing a filtered upstream result first. Remote SQL Server plans may return warning_required with warning_id when the optimizer estimate exceeds 500,000 rows. May include complexity_hint when SQL should be simplified or split into smaller draft steps before review.

### 各模式補充

**draft**：MCP mode: draft. Side effect: readonly_probe. Availability: selected workspace required. Data access: query rows. Draft outputs are reviewable artifacts only. Do not treat this as formal execution or confirmed analysis. When a draft changes workspace content, hand off to GUI review before relying on it. Validation here is a readonly probe. It must not be used to justify running execute-only tools.

**execute**：MCP mode: execute. Side effect: readonly_probe. Availability: selected workspace required. Data access: query rows. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output. Validation here is a readonly probe. It must not be used to justify running execute-only tools.

**admin**：MCP mode: admin. Side effect: readonly_probe. Availability: selected workspace required. Data access: query rows. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation. Validation here is a readonly probe. It must not be used to justify running execute-only tools.

## 即時契約與版本

- `bash ./lantide.sh describe validate_query`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.3` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.3`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
