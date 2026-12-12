# run_ts_decompose

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.2 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.2）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.run_ts_decompose` |
| 類別 | 長尾（搜尋 + invoker） |
| 顯示名稱 | Run Ts Decompose |
| Domain | `statistics` |
| 副作用 | `workspace_write`（政策類別 `statistical_execution`） |
| 風險 | `medium` |
| 需要確認 | 是 |
| 需要核准 | 是 |
| 前置條件 | sql, date_column, value_column, period, confirmed_parameters |
| 政策 access mode | `execute` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: query rows. |
| 資料存取 | query_rows |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 否 — 不帶 session context 也會出現 |
| Tags | statistical_analysis, time_series, seasonality, decomposition |
| Aliases | time series decomposition, trend seasonal residual components |
| 對應 Skill | lantide:statistical-analysis |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:0d2205615f657ffe46e134c2f9775c4c1c819345d195c0f035667fae3f6cc210` |

## 用法

```bash
bash ./lantide.sh call run_ts_decompose @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：這個工具不在精簡目錄裡；CLI 以 `capability_id` `lantide.tool.run_ts_decompose` 把 `request.json` 當成 `arguments` 交給 `invoke_write_capability`。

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

## 請求 schema

`request.json` 的欄位契約；已扣除 CLI 代管的 `owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source`。

### 變體 1：搜尋能力 — execute、admin；single_workspace、multi_workspace

```json
{
  "type": "object",
  "properties": {
    "sql": {
      "type": "string",
      "description": "SQL query to fetch time series data (ordered by date/time)."
    },
    "date_column": {
      "type": "string",
      "description": "Column with date/timestamp values (used for ordering)."
    },
    "value_column": {
      "type": "string",
      "description": "Numeric column with time series values."
    },
    "period": {
      "type": "integer",
      "description": "Seasonal period (e.g. 7 for weekly, 12 for monthly). If null, auto-detect via ACF."
    },
    "model": {
      "type": "string",
      "enum": [
        "additive",
        "multiplicative"
      ],
      "description": "Decomposition model type.",
      "default": "additive"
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
    "_approval_ack": {
      "type": "boolean",
      "description": "Set to true only after the user explicitly confirms formal execution. Omit or false to receive a pending approval envelope.",
      "default": false
    }
  },
  "required": [
    "sql",
    "date_column",
    "value_column"
  ]
}
```

暴露 schema digest `sha256:736227aff233fc869b92d71b990af1e1f721a81cd40991daa0c81fb558d71cc6`；請求 schema digest `sha256:736227aff233fc869b92d71b990af1e1f721a81cd40991daa0c81fb558d71cc6`。搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Decompose a time series into trend, seasonal, and residual components. ⚠️ MUST call ask_user to confirm parameters before calling this tool. Supports additive and multiplicative decomposition. Auto-detects period from ACF peaks. Input: pre-aggregated, consistently spaced SQL/cached-table series (max 100,000 rows). Limitations: auto period is heuristic; gaps, partial periods, structural breaks, and changing definitions can mislead; decomposition is not causal or a forecast.

### 各模式補充

**execute（搜尋能力）**：MCP mode: execute. Side effect: statistical_execution. Availability: selected workspace required. Data access: query rows. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output. This tool may require an explicit execute approval acknowledgment before it runs.

**admin（搜尋能力）**：MCP mode: admin. Side effect: statistical_execution. Availability: selected workspace required. Data access: query rows. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 即時契約與版本

- `bash ./lantide.sh describe run_ts_decompose`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.2` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.2`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
