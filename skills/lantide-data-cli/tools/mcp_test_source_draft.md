# mcp_test_source_draft

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.3 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.3）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.mcp_test_source_draft` |
| 類別 | 長尾（搜尋 + invoker） |
| 顯示名稱 | Mcp Test Source Draft |
| Domain | `mcp_source` |
| 副作用 | `none`（政策類別 `mcp_client_read`） |
| 風險 | `medium` |
| 需要確認 | 是 |
| 需要核准 | 否 |
| 前置條件 | user_confirmation_summary, configuration_confirmation |
| 政策 access mode | `admin` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: external source. |
| 資料存取 | external_source |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 否 — 不帶 session context 也會出現 |
| Tags | mcp_source_control, connection_test |
| Aliases | — |
| 對應 Skill | — |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:3e34cea876d077015b924931afa939cb42aedc281ea0ce4c8b310098394b4f63` |

## 用法

```bash
bash ./lantide.sh call mcp_test_source_draft @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：這個工具不在精簡目錄裡；CLI 以 `capability_id` `lantide.tool.mcp_test_source_draft` 把 `request.json` 當成 `arguments` 交給 `invoke_read_capability`。

## 可用性

| Access mode | Scope | 直接目錄 | 搜尋能力 | CLI 路由 | 未選區時 | Context-gated |
| --- | --- | --- | --- | --- | --- | --- |
| `observe` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `observe` | `multi_workspace` | 否 | 否 | 不可用 | — | — |
| `draft` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `execute` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `execute` | `multi_workspace` | 否 | 否 | 不可用 | — | — |
| `admin` | `single_workspace` | 否 | 是 | `invoke_read_capability` | `workspace_selection_required` | 否 |
| `admin` | `multi_workspace` | 否 | 是 | `invoke_read_capability` | `workspace_selection_required` | 否 |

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
    "alias": {
      "type": "string",
      "description": "Optional existing alias whose saved config is the base draft."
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
  "additionalProperties": false
}
```

暴露 schema digest `sha256:5e15a5fb3951708d97aa8f3483a83090033f3dddff62f0c80d3513c2069e814c`；請求 schema digest `sha256:5e15a5fb3951708d97aa8f3483a83090033f3dddff62f0c80d3513c2069e814c`。搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Test MCP connectivity for a draft configuration without saving it. For an existing alias, supply credential change objects (preserve/replace/clear). For a brand-new source, omit alias and provide transport plus command or HTTP settings. Never echoes secrets in the response.

MCP mode: admin. Side effect: mcp_client_read. Availability: selected workspace required. Data access: external source. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 即時契約與版本

- `bash ./lantide.sh describe mcp_test_source_draft`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.3` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.3`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
