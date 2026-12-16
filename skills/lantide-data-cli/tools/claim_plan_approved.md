# claim_plan_approved

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.3 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.3）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.claim_plan_approved` |
| 類別 | 長尾（搜尋 + invoker） |
| 顯示名稱 | Claim Plan Approved |
| Domain | `plan` |
| 副作用 | `workspace_write`（政策類別 `governance_write`） |
| 風險 | `high` |
| 需要確認 | 是 |
| 需要核准 | 否 |
| 前置條件 | project_id, plan_revision_digest, user_confirmation_summary, idempotency_key |
| 政策 access mode | `admin` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: artifact content. |
| 資料存取 | artifact_content |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 是 — 只有帶 session context 的投影才會出現（session-bound adapter） |
| Tags | plan_lifecycle, execution_grant |
| Aliases | — |
| 對應 Skill | — |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:03768b8544610670da9e0485ee4f7ff7131df6ed91223563b049765a0d948b8a` |

## 用法

```bash
bash ./lantide.sh call claim_plan_approved @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：這個工具不在精簡目錄裡；CLI 以 `capability_id` `lantide.tool.claim_plan_approved` 把 `request.json` 當成 `arguments` 交給 `invoke_write_capability`。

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

- 政策可用性：`bound` — Availability: selected workspace required. Data access: artifact content.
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
    "project_id": {
      "type": "string"
    },
    "plan_file": {
      "type": "string",
      "description": "Canonical plan file name."
    },
    "file_name": {
      "type": "string",
      "description": "Alias for plan_file."
    },
    "plan_revision_digest": {
      "type": "string",
      "description": "Must match read_plan.plan_revision_digest."
    },
    "user_confirmation_summary": {
      "type": "string",
      "description": "1–500 char summary of what the user approved in the external chat."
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
    "project_id",
    "plan_revision_digest",
    "user_confirmation_summary",
    "idempotency_key",
    "change_context",
    "context_operation_key"
  ],
  "additionalProperties": false
}
```

暴露 schema digest `sha256:3d6eb6a7e86486dffe3174fb274bbfbe1925a9f1e7ecc212f2a386840a64438f`；請求 schema digest `sha256:3d6eb6a7e86486dffe3174fb274bbfbe1925a9f1e7ecc212f2a386840a64438f`。搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Admin-only: after the user confirms execution in the external conversation, record version-specific Plan approval and advance a planning Plan to executing. Prefer GUI review when the user is watching Lantide, unless they explicitly delegate approval to Admin. After success follow execution_startup: load execution methodology, reread the Plan, and establish Todo before planned execution.

MCP mode: admin. Side effect: governance_write. Availability: selected workspace required. Data access: artifact content. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 即時契約與版本

- `bash ./lantide.sh describe claim_plan_approved`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.3` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.3`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
