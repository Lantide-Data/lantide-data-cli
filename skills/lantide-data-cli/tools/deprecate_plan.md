# deprecate_plan

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.3 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.3）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.deprecate_plan` |
| 類別 | 長尾（搜尋 + invoker） |
| 顯示名稱 | Deprecate Plan |
| Domain | `plan` |
| 副作用 | `workspace_write`（政策類別 `governance_write`） |
| 風險 | `high` |
| 需要確認 | 是 |
| 需要核准 | 否 |
| 前置條件 | project_id, file_name, plan_revision_digest, user_confirmation_summary, idempotency_key |
| 政策 access mode | `admin` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: artifact content. |
| 資料存取 | artifact_content |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 否 — 不帶 session context 也會出現 |
| Tags | plan_lifecycle, plan_deprecation, gui_handoff |
| Aliases | — |
| 對應 Skill | — |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:c0982317423f3a8e252c228eafc7d3a33a22ee50e4af717c1ebf3ef44001c8c5` |

## 用法

```bash
bash ./lantide.sh call deprecate_plan @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：這個工具不在精簡目錄裡；CLI 以 `capability_id` `lantide.tool.deprecate_plan` 把 `request.json` 當成 `arguments` 交給 `invoke_write_capability`。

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

- 政策可用性：`bound` — Availability: selected workspace required. Data access: artifact content.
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
    "project_id": {
      "type": "string"
    },
    "file_name": {
      "type": "string"
    },
    "plan_revision_digest": {
      "type": "string",
      "minLength": 8,
      "maxLength": 100
    },
    "reason_code": {
      "type": "string",
      "enum": [
        "data_unavailable",
        "access_unavailable",
        "assumption_invalidated",
        "method_not_viable",
        "requirements_changed",
        "external_dependency",
        "user_cancelled",
        "other"
      ]
    },
    "reason": {
      "type": "string",
      "minLength": 1,
      "maxLength": 1000
    },
    "partial_outcome_summary": {
      "type": "string",
      "minLength": 1,
      "maxLength": 2000
    },
    "user_confirmation_summary": {
      "type": "string",
      "minLength": 1,
      "maxLength": 1000
    },
    "idempotency_key": {
      "type": "string",
      "minLength": 1,
      "maxLength": 200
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
    "file_name",
    "plan_revision_digest",
    "reason_code",
    "reason",
    "partial_outcome_summary",
    "idempotency_key",
    "change_context",
    "context_operation_key"
  ],
  "additionalProperties": false
}
```

暴露 schema digest `sha256:d09a13d3ddb9b5b9cbdaf6c925bdd0a10eb99dd0b98f6c8a8fbc2cda22327d2f`；請求 schema digest `sha256:d09a13d3ddb9b5b9cbdaf6c925bdd0a10eb99dd0b98f6c8a8fbc2cda22327d2f`。搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Stop an executing Plan with a digest-bound reason and partial outcome. Execute mode creates a blocking GUI review; Admin mode retains direct recovery for planning/executing Plans after explicit confirmation.

### 各模式補充

**execute（搜尋能力）**：MCP mode: execute. Side effect: governance_write. Availability: selected workspace required. Data access: artifact content. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output.

**admin（搜尋能力）**：MCP mode: admin. Side effect: governance_write. Availability: selected workspace required. Data access: artifact content. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 即時契約與版本

- `bash ./lantide.sh describe deprecate_plan`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.3` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.3`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
