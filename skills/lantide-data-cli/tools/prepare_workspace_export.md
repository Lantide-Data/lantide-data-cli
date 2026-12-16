# prepare_workspace_export

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.3 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.3）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.prepare_workspace_export` |
| 類別 | 長尾（搜尋 + invoker） |
| 顯示名稱 | Prepare Workspace Export |
| Domain | `export` |
| 副作用 | `workspace_write`（政策類別 `managed_export_prepare`） |
| 風險 | `medium` |
| 需要確認 | 否 |
| 需要核准 | 否 |
| 前置條件 | suggested_destination, idempotency_key |
| 政策 access mode | `execute` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: workspace metadata. |
| 資料存取 | workspace_metadata |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 是 — 只有帶 session context 的投影才會出現（session-bound adapter） |
| Tags | workspace_portability, workspace_export, durable_staging |
| Aliases | export workspace bundle, package workspace for handoff, prepare lantide workspace delivery |
| 對應 Skill | lantide:workspace-portability |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:6c600366ba7d9be781ce9c0f03962e8dc490a183b4349a1dd333ea6681e8e693` |

## 用法

```bash
bash ./lantide.sh call prepare_workspace_export @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：這個工具不在精簡目錄裡；CLI 以 `capability_id` `lantide.tool.prepare_workspace_export` 把 `request.json` 當成 `arguments` 交給 `invoke_write_capability`。

## 可用性

| Access mode | Scope | 直接目錄 | 搜尋能力 | CLI 路由 | 未選區時 | Context-gated |
| --- | --- | --- | --- | --- | --- | --- |
| `observe` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `observe` | `multi_workspace` | 否 | 否 | 不可用 | — | — |
| `draft` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `execute` | `single_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 是 |
| `execute` | `multi_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 是 |
| `admin` | `single_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 是 |
| `admin` | `multi_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 是 |

## 綁定

- 政策可用性：`bound` — Availability: selected workspace required. Data access: workspace metadata.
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
    "suggested_destination": {
      "type": "string"
    },
    "overwrite": {
      "type": "boolean",
      "default": false,
      "description": "Allow full replacement of an existing .lantide.zip only after explicit user choice. Fixed at prepare; never inferred from a filename conflict."
    },
    "options": {
      "type": "object",
      "properties": {
        "include_chat_sessions": {
          "type": "boolean"
        },
        "include_mcp_cache": {
          "type": "boolean"
        },
        "include_agent_query_ledger": {
          "type": "boolean"
        },
        "include_physical_data": {
          "type": "boolean"
        },
        "allow_incomplete_physical_data": {
          "type": "boolean",
          "description": "Set true only after the user explicitly chooses an incomplete bundle with missing physical sources."
        },
        "physical_data_scope": {
          "type": "string",
          "enum": [
            "referenced",
            "all_registered",
            "all_local_files"
          ]
        },
        "compression_profile": {
          "type": "string",
          "enum": [
            "balanced",
            "smallest"
          ]
        }
      },
      "additionalProperties": false
    },
    "idempotency_key": {
      "type": "string"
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
    "suggested_destination",
    "idempotency_key"
  ],
  "additionalProperties": false
}
```

暴露 schema digest `sha256:58d55e9a5f5f6e987eea3ca04e9b40cdfe2edbf3630ab67df6a56e9a211130ed`；請求 schema digest `sha256:58d55e9a5f5f6e987eea3ca04e9b40cdfe2edbf3630ab67df6a56e9a211130ed`。搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Prepare a durable Workspace bundle export without copying files. Omitted options include all local data-folder files, physical data, MCP cache, and the agent query ledger. The destination must be a complete user-confirmed absolute .lantide.zip path and becomes immutable. Existing files are protected by default; set overwrite=true only after explicit user choice to replace the whole bundle, subject to save approval or explicit Admin delegation.

### 各模式補充

**execute（搜尋能力）**：MCP mode: execute. Side effect: managed_export_prepare. Availability: selected workspace required. Data access: workspace metadata. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output.

**admin（搜尋能力）**：MCP mode: admin. Side effect: managed_export_prepare. Availability: selected workspace required. Data access: workspace metadata. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 結果契約

A successful request may still be waiting for work or approval. Inspect state; save only when ready. Failures include code and message. Review approval does not imply saved.

輸出 schema（欄位是條件性的）：

```json
{
  "type": "object",
  "properties": {
    "export_id": {
      "type": "string"
    },
    "state": {
      "type": "string"
    },
    "retry_blocked": {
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

- `bash ./lantide.sh describe prepare_workspace_export`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.3` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.3`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
