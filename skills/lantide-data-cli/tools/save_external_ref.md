# save_external_ref

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.3 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.3）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.save_external_ref` |
| 類別 | 長尾（搜尋 + invoker） |
| 顯示名稱 | Save External Ref |
| Domain | `reference` |
| 副作用 | `workspace_write`（政策類別 `reference_bundle_write`） |
| 風險 | `medium` |
| 需要確認 | 否 |
| 需要核准 | 否 |
| 前置條件 | import_id, project_id, target, source_retention |
| 政策 access mode | `draft` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: external source. |
| 資料存取 | external_source |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 否 — 不帶 session context 也會出現 |
| Tags | reference_import, draft_creation, reference_artifact |
| Aliases | save imported reference |
| 對應 Skill | lantide:load-external-ref, lantide:plan-authoring, lantide:plan-verifier, lantide:reference-authoring |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:df40464e993bfef8848677e5a8a60cbce6980639660d110b9be48d4d7c880a21` |

## 用法

```bash
bash ./lantide.sh call save_external_ref @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：這個工具不在精簡目錄裡；CLI 以 `capability_id` `lantide.tool.save_external_ref` 把 `request.json` 當成 `arguments` 交給 `invoke_write_capability`。

## 可用性

| Access mode | Scope | 直接目錄 | 搜尋能力 | CLI 路由 | 未選區時 | Context-gated |
| --- | --- | --- | --- | --- | --- | --- |
| `observe` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `observe` | `multi_workspace` | 否 | 否 | 不可用 | — | — |
| `draft` | `single_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 否 |
| `execute` | `single_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 否 |
| `execute` | `multi_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 否 |
| `admin` | `single_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 否 |
| `admin` | `multi_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 否 |

## 綁定

- 政策可用性：`bound` — Availability: selected workspace required. Data access: external source.
- 搜尋回報的未選區狀態 `workspace_selection_required`：draft/single_workspace、execute/single_workspace、execute/multi_workspace、admin/single_workspace、admin/multi_workspace
- 選區後搜尋一律回報 `selected_workspace`；`binding_is_not_approval` 為 `true`，搜尋不會解鎖工具。
- 沒有已保存的工作也能呼叫：否；CLI 會回 `CLI_WORK_MISSING`，先 `bind` 或 `resume`。
- 跨工作區快照讀取：不行（`bound_only`）。

## 請求 schema

`request.json` 的欄位契約；已扣除 CLI 代管的 `owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source`。

### 變體 1：搜尋能力 — draft、execute、admin；single_workspace、multi_workspace

```json
{
  "type": "object",
  "properties": {
    "import_id": {
      "type": "string"
    },
    "project_id": {
      "type": "string"
    },
    "target": {
      "type": "object",
      "properties": {
        "mode": {
          "type": "string",
          "enum": [
            "create",
            "replace_if_unchanged"
          ]
        },
        "file_name": {
          "type": [
            "string",
            "null"
          ]
        },
        "expected_content_hash": {
          "type": [
            "string",
            "null"
          ]
        }
      },
      "required": [
        "mode"
      ],
      "additionalProperties": false
    },
    "display_alias": {
      "type": [
        "string",
        "null"
      ],
      "maxLength": 30
    },
    "intro": {
      "type": [
        "object",
        "null"
      ],
      "properties": {
        "purpose": {
          "type": "string"
        },
        "when_to_read": {
          "type": "string"
        },
        "notes": {
          "type": [
            "string",
            "null"
          ]
        }
      },
      "required": [
        "purpose",
        "when_to_read"
      ],
      "additionalProperties": false
    },
    "markdown_content": {
      "type": [
        "string",
        "null"
      ],
      "description": "Optional curated L2 Markdown body. Prefer a reviewable, token-efficient structure over the raw staged dump. Omit to keep the staged body. Must not invent facts or remote/data URI images."
    },
    "source_retention": {
      "type": "string",
      "enum": [
        "auto",
        "always",
        "never"
      ],
      "default": "auto"
    },
    "idempotency_key": {
      "type": "string"
    },
    "change_context": {
      "type": "object",
      "additionalProperties": false,
      "description": "Analysis meaning and WHY, captured now. Unknown is valid; never invent. Unconfirmed assertion.",
      "properties": {
        "kind": {
          "type": "string",
          "enum": [
            "analysis_change",
            "presentation_only",
            "lifecycle_change"
          ]
        },
        "meaning": {
          "type": "string",
          "minLength": 1,
          "maxLength": 400
        },
        "reason": {
          "type": "string",
          "minLength": 1,
          "maxLength": 800
        },
        "basis_refs": {
          "type": "array",
          "maxItems": 10,
          "items": {
            "type": "object",
            "additionalProperties": false,
            "properties": {
              "project_id": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              },
              "content_digest": {
                "type": "string"
              }
            },
            "required": [
              "project_id",
              "file_name",
              "content_digest"
            ]
          }
        }
      },
      "required": [
        "kind",
        "meaning",
        "reason",
        "basis_refs"
      ]
    },
    "context_operation_key": {
      "type": "string",
      "minLength": 1,
      "maxLength": 160,
      "description": "Exact-retry key."
    }
  },
  "required": [
    "import_id",
    "project_id",
    "target",
    "source_retention",
    "idempotency_key",
    "change_context",
    "context_operation_key"
  ],
  "additionalProperties": false
}
```

暴露 schema digest `sha256:64f29c09e30721f7b68a0ddd10e37651ada140552fe41aa88af37586992257ad`；請求 schema digest `sha256:64f29c09e30721f7b68a0ddd10e37651ada140552fe41aa88af37586992257ad`。搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Atomically save one ready staged import as a new or unchanged Lantide Reference bundle.

### 各模式補充

**draft（搜尋能力）**：MCP mode: draft. Side effect: reference_bundle_write. Availability: selected workspace required. Data access: external source. Draft outputs are reviewable artifacts only. Do not treat this as formal execution or confirmed analysis. When a draft changes workspace content, hand off to GUI review before relying on it.

**execute（搜尋能力）**：MCP mode: execute. Side effect: reference_bundle_write. Availability: selected workspace required. Data access: external source. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output.

**admin（搜尋能力）**：MCP mode: admin. Side effect: reference_bundle_write. Availability: selected workspace required. Data access: external source. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 即時契約與版本

- `bash ./lantide.sh describe save_external_ref`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.3` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.3`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
