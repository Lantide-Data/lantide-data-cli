# mcp_upsert_source

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.2 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.2）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.mcp_upsert_source` |
| 類別 | 長尾（搜尋 + invoker） |
| 顯示名稱 | Mcp Upsert Source |
| Domain | `mcp_source` |
| 副作用 | `admin`（政策類別 `mcp_client_write`） |
| 風險 | `high` |
| 需要確認 | 否 |
| 需要核准 | 否 |
| 前置條件 | mode, alias |
| 政策 access mode | `admin` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: external source. |
| 資料存取 | external_source |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 否 — 不帶 session context 也會出現 |
| Tags | mcp_source_control, source_registry |
| Aliases | — |
| 對應 Skill | — |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:579b2e539eece762c929699a8648c528695b105c8ba1ad08246af5d9d380b1ff` |

## 用法

```bash
bash ./lantide.sh call mcp_upsert_source @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：這個工具不在精簡目錄裡；CLI 以 `capability_id` `lantide.tool.mcp_upsert_source` 把 `request.json` 當成 `arguments` 交給 `invoke_write_capability`。

## 可用性

| Access mode | Scope | 直接目錄 | 搜尋能力 | CLI 路由 | 未選區時 | Context-gated |
| --- | --- | --- | --- | --- | --- | --- |
| `observe` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `observe` | `multi_workspace` | 否 | 否 | 不可用 | — | — |
| `draft` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `execute` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `execute` | `multi_workspace` | 否 | 否 | 不可用 | — | — |
| `admin` | `single_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 否 |
| `admin` | `multi_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 否 |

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
    "mode": {
      "type": "string",
      "enum": [
        "create",
        "update"
      ]
    },
    "alias": {
      "type": "string"
    },
    "transport": {
      "type": "string",
      "enum": [
        "stdio",
        "http"
      ]
    },
    "url": {
      "type": "string"
    },
    "download_hosts": {
      "type": "array",
      "items": {
        "type": "string"
      }
    },
    "download_private_cidrs": {
      "type": "array",
      "items": {
        "type": "string"
      }
    },
    "command": {
      "type": "object",
      "properties": {
        "mode": {
          "type": "string",
          "enum": [
            "preserve",
            "replace",
            "clear"
          ]
        },
        "value": {
          "type": "string"
        }
      },
      "required": [
        "mode"
      ]
    },
    "authorization": {
      "type": "object",
      "properties": {
        "mode": {
          "type": "string",
          "enum": [
            "preserve",
            "replace",
            "clear"
          ]
        },
        "value": {
          "type": "string"
        }
      },
      "required": [
        "mode"
      ]
    },
    "headers": {
      "type": "object",
      "properties": {
        "mode": {
          "type": "string",
          "enum": [
            "preserve",
            "replace",
            "clear"
          ]
        },
        "value": {
          "type": "object",
          "additionalProperties": {
            "type": "string"
          }
        }
      },
      "required": [
        "mode"
      ]
    },
    "configuration_confirmation": {
      "type": "object",
      "properties": {
        "confirmed": {
          "type": "boolean"
        },
        "config_digest": {
          "type": "string"
        }
      },
      "required": [
        "confirmed"
      ]
    },
    "user_confirmation_summary": {
      "type": "string",
      "maxLength": 1000
    }
  },
  "required": [
    "mode",
    "alias"
  ],
  "additionalProperties": false
}
```

暴露 schema digest `sha256:dd094e20f9da70852d26ff7aaec68012bf62b4cf923bc276010fcc436ecb4740`；請求 schema digest `sha256:dd094e20f9da70852d26ff7aaec68012bf62b4cf923bc276010fcc436ecb4740`。搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Create or update an MCP source configuration. Secrets use preserve/replace/clear objects and are never echoed. Internal agents must obtain explicit user approval via ask_user before calling; external Admin connections may call directly. Saving edits invalidates the old runtime; connect separately afterward.

MCP mode: admin. Side effect: mcp_client_write. Availability: selected workspace required. Data access: external source. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 即時契約與版本

- `bash ./lantide.sh describe mcp_upsert_source`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.2` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.2`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
