# mcp_materialize_download

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.3 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.3）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.mcp_materialize_download` |
| 類別 | 長尾（搜尋 + invoker） |
| 顯示名稱 | Mcp Materialize Download |
| Domain | `mcp_source` |
| 副作用 | `admin`（政策類別 `mcp_client_write`） |
| 風險 | `high` |
| 需要確認 | 否 |
| 需要核准 | 否 |
| 前置條件 | — |
| 政策 access mode | `execute` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: external source. |
| 資料存取 | external_source |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 否 — 不帶 session context 也會出現 |
| Tags | mcp_download, mcp_materialization |
| Aliases | — |
| 對應 Skill | — |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:35ef53170de6fce07d1fa8ee3342067dc336a1010a04471932e8175b417f328e` |

## 用法

```bash
bash ./lantide.sh call mcp_materialize_download @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：這個工具不在精簡目錄裡；CLI 以 `capability_id` `lantide.tool.mcp_materialize_download` 把 `request.json` 當成 `arguments` 交給 `invoke_write_capability`。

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
      ],
      "default": "create"
    },
    "alias": {
      "type": "string"
    },
    "normalization_id": {
      "type": "string"
    },
    "table_name": {
      "type": "string"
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
    "scope_confirmation": {
      "type": "string",
      "maxLength": 2000
    },
    "idempotency_key": {
      "type": "string",
      "maxLength": 2000
    },
    "expected_generation": {
      "type": "string"
    },
    "update_refresh_contract": {
      "type": "boolean",
      "default": false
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
    }
  },
  "required": [
    "mode",
    "alias",
    "normalization_id",
    "table_name",
    "pull_reason",
    "pull_logic",
    "pull_sql",
    "pull_stages",
    "scope_confirmation",
    "idempotency_key"
  ],
  "additionalProperties": false
}
```

暴露 schema digest `sha256:0557d28a3ee3416d97549ace43c0e10511ecef3f7c4e60814c8a4af24d2b0099`；請求 schema digest `sha256:0557d28a3ee3416d97549ace43c0e10511ecef3f7c4e60814c8a4af24d2b0099`。搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Deprecated wrapper for mcp_pull_table. Queue a validated MCP download normalization with the canonical refresh contract. Prefer mcp_pull_table with normalization_id.

### 各模式補充

**execute（搜尋能力）**：MCP mode: execute. Side effect: mcp_client_write. Availability: selected workspace required. Data access: external source. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output.

**admin（搜尋能力）**：MCP mode: admin. Side effect: mcp_client_write. Availability: selected workspace required. Data access: external source. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 即時契約與版本

- `bash ./lantide.sh describe mcp_materialize_download`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.3` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.3`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
