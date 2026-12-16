# mcp_pull_table

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.3 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.3）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.mcp_pull_table` |
| 類別 | 長尾（搜尋 + invoker） |
| 顯示名稱 | Mcp Pull Table |
| Domain | `mcp_source` |
| 副作用 | `admin`（政策類別 `mcp_client_write`） |
| 風險 | `high` |
| 需要確認 | 否 |
| 需要核准 | 否 |
| 前置條件 | mode, alias, table_name, mcp_result_id |
| 政策 access mode | `execute` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: external source. |
| 資料存取 | external_source |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 否 — 不帶 session context 也會出現 |
| Tags | mcp_materialization, local_table_write |
| Aliases | materialize MCP result, 物化取數結果 |
| 對應 Skill | — |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:b3df61dd57a603d64f5d1e014f6a7367f2f73aec6e89fad07696ca808ee43434` |

## 用法

```bash
bash ./lantide.sh call mcp_pull_table @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：這個工具不在精簡目錄裡；CLI 以 `capability_id` `lantide.tool.mcp_pull_table` 把 `request.json` 當成 `arguments` 交給 `invoke_write_capability`。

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

- 政策可用性：`bound` — Availability: selected workspace required. Data access: external source.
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
    "mode": {
      "type": "string",
      "enum": [
        "create",
        "refresh"
      ]
    },
    "alias": {
      "type": "string"
    },
    "table_name": {
      "type": "string"
    },
    "mcp_result_id": {
      "type": "string"
    },
    "normalization_id": {
      "type": "string"
    },
    "expected_result_kind": {
      "type": "string",
      "enum": [
        "inline",
        "download"
      ]
    },
    "pull_reason": {
      "type": "string",
      "maxLength": 2000
    },
    "pull_logic": {
      "type": "string",
      "maxLength": 8000
    },
    "pull_sql": {
      "type": "string",
      "maxLength": 200000
    },
    "pull_stages": {
      "type": "array",
      "minItems": 1,
      "items": {
        "type": "object"
      }
    },
    "idempotency_key": {
      "type": "string"
    },
    "expected_generation": {
      "type": "string"
    },
    "update_refresh_contract": {
      "type": "boolean",
      "default": false
    },
    "scope_confirmation": {
      "type": "string",
      "maxLength": 2000
    },
    "execution_plan_ref": {
      "type": "object",
      "description": "Optional executing Plan ref from read_plan.formal_evidence_ref_template. Automatically records this pull using pull_reason/pull_sql; do not submit a second step. Mutually exclusive with post_execution_report_ref.",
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
      },
      "required": [
        "project_id",
        "file_name",
        "plan_revision_digest"
      ],
      "additionalProperties": false
    },
    "post_execution_report_ref": {
      "type": "object",
      "description": "Optional paired completed Report ref. Automatically records a supplementary pull and returns post_execution_action_id; link it only when revising the report with this evidence.",
      "properties": {
        "project_id": {
          "type": "string"
        },
        "file_name": {
          "type": "string"
        }
      },
      "required": [
        "project_id",
        "file_name"
      ],
      "additionalProperties": false
    }
  },
  "required": [
    "mode",
    "alias",
    "table_name",
    "pull_reason",
    "pull_logic",
    "pull_sql",
    "pull_stages",
    "idempotency_key"
  ],
  "additionalProperties": false
}
```

暴露 schema digest `sha256:076a15e524f0e0696b521443ddd5e4bf688d8d3a041ebf5abf1fb0378c5c705e`；請求 schema digest `sha256:076a15e524f0e0696b521443ddd5e4bf688d8d3a041ebf5abf1fb0378c5c705e`。搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Create or refresh a local MCP table from a materializable write ID returned by mcp_explore or mcp_validate_download_normalizer. Pass exactly one of mcp_result_id (mres_*, inline or builtin download) or normalization_id (mnorm_*, custom download recipe). This tool never calls remote MCP tools and never accepts rows, URLs, or raw responses. To archive an executing Plan pull, pass execution_plan_ref from read_plan; for a completed Report pass post_execution_report_ref instead. Existing pull_reason/pull_logic/pull_sql are recorded automatically (no separate purpose, SQL, or record-step call). Async accepted results update the same record in the backend; do not repeat the pull to update Steps. Wait for ready before querying the output or closing the Plan. Post-execution pulls return post_execution_action_id; explicitly link it only when changing that Report.

### 各模式補充

**execute（搜尋能力）**：MCP mode: execute. Side effect: mcp_client_write. Availability: selected workspace required. Data access: external source. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output.

**admin（搜尋能力）**：MCP mode: admin. Side effect: mcp_client_write. Availability: selected workspace required. Data access: external source. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 結果契約

Pass exactly one of mcp_result_id or normalization_id. Refresh requires expected_generation from mcp_table_info. Wait for ready before querying the published table.

輸出 schema（欄位是條件性的）：

```json
{
  "type": "object",
  "properties": {
    "state": {
      "type": "string"
    },
    "published_generation": {
      "type": "string"
    },
    "row_count": {
      "type": "integer"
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

- `bash ./lantide.sh describe mcp_pull_table`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.3` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.3`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
