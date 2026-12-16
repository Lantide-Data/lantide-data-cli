# admin_test_connection

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.3 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.3）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.admin_test_connection` |
| 類別 | 長尾（搜尋 + invoker） |
| 顯示名稱 | Admin Test Connection |
| Domain | `admin` |
| 副作用 | `admin`（政策類別 `admin_write`） |
| 風險 | `medium` |
| 需要確認 | 否 |
| 需要核准 | 否 |
| 前置條件 | alias, db_type |
| 政策 access mode | `admin` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: external source. |
| 資料存取 | external_source |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 是 — 只有帶 session context 的投影才會出現（session-bound adapter） |
| Tags | connection_validation, workspace_setup |
| Aliases | test saved database connection |
| 對應 Skill | — |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:25dfe55e9f6bad7df28ecddd26ea47774151f4b20455122cb76c410450cf5b82` |

## 用法

```bash
bash ./lantide.sh call admin_test_connection @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：這個工具不在精簡目錄裡；CLI 以 `capability_id` `lantide.tool.admin_test_connection` 把 `request.json` 當成 `arguments` 交給 `invoke_write_capability`。

## 可用性

| Access mode | Scope | 直接目錄 | 搜尋能力 | CLI 路由 | 未選區時 | Context-gated |
| --- | --- | --- | --- | --- | --- | --- |
| `observe` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `observe` | `multi_workspace` | 否 | 否 | 不可用 | — | — |
| `draft` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `execute` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `execute` | `multi_workspace` | 否 | 否 | 不可用 | — | — |
| `admin` | `single_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 是 |
| `admin` | `multi_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 是 |

## 綁定

- 政策可用性：`bound` — Availability: selected workspace required. Data access: external source.
- 搜尋回報的未選區狀態 `workspace_selection_required`：admin/single_workspace、admin/multi_workspace
- 選區後搜尋一律回報 `selected_workspace`；`binding_is_not_approval` 為 `true`，搜尋不會解鎖工具。
- 沒有已保存的工作也能呼叫：否；CLI 會回 `CLI_WORK_MISSING`，先 `bind` 或 `resume`。
- 跨工作區快照讀取：不行（`bound_only`）。

## 請求 schema

`request.json` 的欄位契約；已扣除 CLI 代管的 `owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source`。

### 變體 1：搜尋能力 — admin；single_workspace、multi_workspace

```json
{
  "type": "object",
  "properties": {
    "db_type": {
      "type": "string",
      "description": "Connection type: postgres, mysql, or sqlite."
    },
    "host": {
      "type": "string",
      "description": "Hostname for network databases."
    },
    "port": {
      "type": "integer",
      "description": "Port for network databases."
    },
    "database": {
      "type": "string",
      "description": "Database name for network databases."
    },
    "username": {
      "type": "string",
      "description": "Username for network databases."
    },
    "file_path": {
      "type": "string",
      "description": "SQLite file path when db_type=sqlite."
    },
    "alias": {
      "type": "string",
      "description": "Connection alias to store or test."
    },
    "password": {
      "type": "string",
      "description": "Raw password when a GUI-managed credential is not available. This value is never echoed back in results."
    }
  },
  "required": [
    "alias",
    "db_type"
  ],
  "additionalProperties": false
}
```

暴露 schema digest `sha256:345dcfe26e69069adec4c42584980e37c502cba6e6e722e907d6bbfd461a857e`；請求 schema digest `sha256:345dcfe26e69069adec4c42584980e37c502cba6e6e722e907d6bbfd461a857e`。搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Test an external database connection. Prefer GUI-managed credentials when available; this tool never echoes raw secrets back.

MCP mode: admin. Side effect: admin_write. Availability: selected workspace required. Data access: external source. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 即時契約與版本

- `bash ./lantide.sh describe admin_test_connection`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.3` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.3`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
