# set_execution_report_contract

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.3 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.3）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.set_execution_report_contract` |
| 類別 | 長尾（搜尋 + invoker） |
| 顯示名稱 | Set Execution Report Contract |
| Domain | `report` |
| 副作用 | `workspace_write`（政策類別 `progress_write`） |
| 風險 | `medium` |
| 需要確認 | 是 |
| 需要核准 | 否 |
| 前置條件 | execution_plan_ref, user_confirmation_summary |
| 政策 access mode | `execute` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: artifact content. |
| 資料存取 | artifact_content |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 否 — 不帶 session context 也會出現 |
| Tags | execution_progress, report_contract, user_confirmation |
| Aliases | — |
| 對應 Skill | lantide:plan-execution, lantide:report-authoring, lantide:report-verifier |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:fa44ba69f27a85570e66be7a29297fed658e846fbca00b9a276aa3d375746593` |

## 用法

```bash
bash ./lantide.sh call set_execution_report_contract @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：這個工具不在精簡目錄裡；CLI 以 `capability_id` `lantide.tool.set_execution_report_contract` 把 `request.json` 當成 `arguments` 交給 `invoke_write_capability`。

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
    "contract": {
      "type": "object",
      "properties": {
        "audience": {
          "type": "string"
        },
        "intended_use": {
          "type": "string"
        },
        "depth": {
          "type": "string"
        },
        "delivery_surface": {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "outline_policy": {
          "type": "string",
          "enum": [
            "required_order",
            "required_sections"
          ]
        },
        "additional_sections": {
          "type": "string",
          "enum": [
            "allowed",
            "confirm_first",
            "forbidden"
          ]
        },
        "required_outline": {
          "type": "array",
          "items": {
            "type": "string"
          }
        }
      },
      "required": [
        "audience",
        "intended_use",
        "depth",
        "delivery_surface",
        "outline_policy",
        "additional_sections",
        "required_outline"
      ],
      "additionalProperties": false
    },
    "user_confirmation_summary": {
      "type": "string",
      "description": "Concise record of what the user explicitly confirmed."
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
    "project_id",
    "file_name",
    "contract",
    "user_confirmation_summary",
    "change_context",
    "context_operation_key"
  ]
}
```

暴露 schema digest `sha256:fe797296fc70d264ac72cf898d20f8df7de40e0ae36369c81d92b47c611b2757`；請求 schema digest `sha256:fe797296fc70d264ac72cf898d20f8df7de40e0ae36369c81d92b47c611b2757`。搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Confirm a missing legacy Report Contract, or repair a pre-existing stale contract using exactly the locked executing Plan's Report Contract and explicit user confirmation. Cannot replace a finalized contract or use the Report draft as authority.

### 各模式補充

**execute（搜尋能力）**：MCP mode: execute. Side effect: progress_write. Availability: selected workspace required. Data access: artifact content. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output.

**admin（搜尋能力）**：MCP mode: admin. Side effect: progress_write. Availability: selected workspace required. Data access: artifact content. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 即時契約與版本

- `bash ./lantide.sh describe set_execution_report_contract`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.3` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.3`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
