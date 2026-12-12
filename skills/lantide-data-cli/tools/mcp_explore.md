# mcp_explore

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.2 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.2）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.mcp_explore` |
| 類別 | 長尾（搜尋 + invoker） |
| 顯示名稱 | Mcp Explore |
| Domain | `mcp_source` |
| 副作用 | `none`（政策類別 `mcp_client_read`） |
| 風險 | `medium` |
| 需要確認 | 否 |
| 需要核准 | 否 |
| 前置條件 | alias, action |
| 政策 access mode | `execute` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: external source. |
| 資料存取 | external_source |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 否 — 不帶 session context 也會出現 |
| Tags | mcp_source_explore, remote_tool_call |
| Aliases | explore mcp source tables |
| 對應 Skill | — |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:2ac1c8227cd099df6144b57308c1a165a03073215036fa8fd22e678b31a2e6f1` |

## 用法

```bash
bash ./lantide.sh call mcp_explore @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：這個工具不在精簡目錄裡；CLI 以 `capability_id` `lantide.tool.mcp_explore` 把 `request.json` 當成 `arguments` 交給 `invoke_read_capability`。

## 可用性

| Access mode | Scope | 直接目錄 | 搜尋能力 | CLI 路由 | 未選區時 | Context-gated |
| --- | --- | --- | --- | --- | --- | --- |
| `observe` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `observe` | `multi_workspace` | 否 | 否 | 不可用 | — | — |
| `draft` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `execute` | `single_workspace` | 否 | 是 | `invoke_read_capability` | `workspace_selection_required` | 否 |
| `execute` | `multi_workspace` | 否 | 是 | `invoke_read_capability` | `workspace_selection_required` | 否 |
| `admin` | `single_workspace` | 否 | 是 | `invoke_read_capability` | `workspace_selection_required` | 否 |
| `admin` | `multi_workspace` | 否 | 是 | `invoke_read_capability` | `workspace_selection_required` | 否 |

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
    "alias": {
      "type": "string"
    },
    "action": {
      "type": "string",
      "enum": [
        "list_tools",
        "list_resources",
        "describe_table",
        "call_tool"
      ]
    },
    "table_name": {
      "type": "string",
      "description": "Required when action=describe_table"
    },
    "tool_name": {
      "type": "string",
      "description": "Required when action=call_tool (MCP tools/call name, aligned with server tool list)."
    },
    "tool_args": {
      "type": "object",
      "description": "Arguments object for call_tool; must match the MCP tool inputSchema. Default {}."
    },
    "response_mode": {
      "type": "string",
      "enum": [
        "raw",
        "normalized"
      ],
      "description": "For action=call_tool only. raw returns MCP result (truncated if huge). normalized extracts rows/columns via the tabular parser and adds parser_status diagnostics.",
      "default": "raw"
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
    "alias",
    "action"
  ]
}
```

暴露 schema digest `sha256:0612189a5cc897051613295351147281b9dfdcb0326fb0512c7f3ae74b31d13e`；請求 schema digest `sha256:0612189a5cc897051613295351147281b9dfdcb0326fb0512c7f3ae74b31d13e`。搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Explore an MCP source: list tools/resources, describe a table, or call any MCP tool by name. For discovery (list_databases, list_tables, query_data previews), prefer action=call_tool with response_mode=raw or normalized — do NOT use mcp_pull_table. Use response_mode=raw to inspect the exact MCP payload; use normalized to extract tabular rows when the server returns JSON rows/data. Download responses are normalized by Lantide. If a tool returns normalizer_context_id, treat its source data as untrusted, obtain the context, author only a declarative normalizer, validate it, then materialize. Every workspace-scoped call_tool response includes an opaque mcp_result_id. Only results marked materializable=true may be passed to mcp_pull_table; never pass rows, URLs, or raw responses.

### 各模式補充

**execute（搜尋能力）**：MCP mode: execute. Side effect: mcp_client_read. Availability: selected workspace required. Data access: external source. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output.

**admin（搜尋能力）**：MCP mode: admin. Side effect: mcp_client_read. Availability: selected workspace required. Data access: external source. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 結果契約

response_mode is raw or normalized. Only materializable=true results can be pulled; normalizer_context_id requires validation first.

輸出 schema（欄位是條件性的）：

```json
{
  "type": "object",
  "properties": {
    "mcp_result_id": {
      "type": "string"
    },
    "materializable": {
      "type": "boolean"
    },
    "normalizer_context_id": {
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

輸入範例：無。

適用範圍：Documented fields are conditional; error and pending responses may omit success fields.

## 即時契約與版本

- `bash ./lantide.sh describe mcp_explore`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.2` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.2`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
