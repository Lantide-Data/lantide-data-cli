# add_report

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.2 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.2）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.add_report` |
| 類別 | 核心（精簡目錄直接呼叫） |
| 顯示名稱 | Add Report |
| Domain | `plan` |
| 副作用 | `workspace_write`（政策類別 `report_closeout`） |
| 風險 | `medium` |
| 需要確認 | 否 |
| 需要核准 | 否 |
| 前置條件 | project_id, content |
| 政策 access mode | `execute` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: artifact content. |
| 資料存取 | artifact_content |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 否 — 不帶 session context 也會出現 |
| Tags | plan_completion, report_artifact |
| Aliases | create markdown analysis report, author markdown report |
| 對應 Skill | — |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:d73e49b66645852313ab3df34312783dd5661bfdf896bd2dd397d2a0279333cc` |
| 目錄揭露（`x-lantide`） | `{"availability": "bound", "dataAccess": ["artifact_content"], "workspaceReadScope": "bound_only"}` |

## 用法

```bash
bash ./lantide.sh call add_report @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：精簡目錄有這個工具時，CLI 直接呼叫它；各模式是否可用見下表。

## 可用性

| Access mode | Scope | 直接目錄 | 搜尋能力 | CLI 路由 | 未選區時 | Context-gated |
| --- | --- | --- | --- | --- | --- | --- |
| `observe` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `observe` | `multi_workspace` | 否 | 否 | 不可用 | — | — |
| `draft` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `execute` | `single_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 否 |
| `execute` | `multi_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 否 |
| `admin` | `single_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 否 |
| `admin` | `multi_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 否 |

## 綁定

- 政策可用性：`bound` — Availability: selected workspace required. Data access: artifact content.
- 搜尋回報的未選區狀態 `workspace_selection_required`：execute/single_workspace、execute/multi_workspace、admin/single_workspace、admin/multi_workspace
- 選區後搜尋一律回報 `selected_workspace`；`binding_is_not_approval` 為 `true`，搜尋不會解鎖工具。
- 沒有已保存的工作也能呼叫：否；CLI 會回 `CLI_WORK_MISSING`，先 `bind` 或 `resume`。
- 跨工作區快照讀取：不行（`bound_only`）。

## 請求 schema

`request.json` 的欄位契約；已扣除 CLI 代管的 `owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source`。

### 變體 1：直接呼叫與搜尋能力 — execute、admin；single_workspace、multi_workspace

```json
{
  "type": "object",
  "properties": {
    "project_id": {
      "type": "string",
      "description": "Project ID."
    },
    "content": {
      "type": "string",
      "description": "Report content in Markdown."
    },
    "verification": {
      "type": "object",
      "description": "Inline report-verifier result. Mutually exclusive with verification_ref.",
      "properties": {
        "section_map": {
          "type": "object",
          "properties": {
            "decision_summary": {
              "type": "string"
            },
            "key_findings": {
              "type": "string"
            },
            "implications_actions": {
              "type": "string"
            },
            "evidence_scope": {
              "type": "string"
            },
            "analysis_appendix": {
              "type": "string"
            }
          }
        },
        "findings": {
          "type": "array"
        },
        "contract_ref": {
          "type": "object"
        }
      },
      "required": [
        "section_map",
        "findings"
      ],
      "additionalProperties": false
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
      "description": "Required formal closeout authority from read_plan.formal_evidence_ref_template.",
      "properties": {
        "project_id": {
          "type": "string"
        },
        "file_name": {
          "type": "string",
          "pattern": "_plan\\.md$"
        },
        "plan_revision_digest": {
          "type": "string",
          "pattern": "^sha256:[a-f0-9]{64}$"
        }
      },
      "required": [
        "project_id",
        "file_name",
        "plan_revision_digest"
      ],
      "additionalProperties": false
    }
  },
  "required": [
    "project_id",
    "content",
    "verification",
    "execution_plan_ref",
    "change_context",
    "context_operation_key"
  ],
  "additionalProperties": false
}
```

暴露 schema digest `sha256:3e8434a17074a7da55aa543684c5743743424720696b5b227b7110d213d4ec26`、`sha256:84948ba59fdb514065caa4f2be21e1b56cc0f1fb6ea8b11abd2a9833224e8f8f`；請求 schema digest `sha256:84948ba59fdb514065caa4f2be21e1b56cc0f1fb6ea8b11abd2a9833224e8f8f`。直接目錄另含 `expected_workspace_id`、`owner_key`（CLI 代管，已扣除）；搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Create a formal Markdown Report only to close an approved executing Plan. Internal Agent requires exactly one executing Plan; external MCP needs execution_plan_ref in Execute/Admin. Draft outlines belong in the Plan Report Brief. GUI Reports need no Plan; Agents must not automate GUI creation to bypass this. Submit complete Markdown once with inline verification (section_map, findings, digest-bound contract_ref if the Plan has a Report Contract). section_map keys are fixed semantic roles, not outline titles; values are visible H2s (localizable; roles may share one H2). Respect the approved outline. Closeout creates a new Report and marks the Plan executed; never update an older Report instead. Local image paths become managed relative paths; use them and read the saved document before further patches. Admin does not waive Plan approval. Creates NN_report.md. Finish required execution checklist updates before this completion call. Success transitions the Plan to executed; write_plan_todo is not valid afterward. For HTML delivery, load lantide:html-report-design and search 'generate html report'.

### 各模式補充

**execute**：MCP mode: execute. Side effect: report_closeout. Availability: selected workspace required. Data access: artifact content. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output.

**admin**：MCP mode: admin. Side effect: report_closeout. Availability: selected workspace required. Data access: artifact content. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 即時契約與版本

- `bash ./lantide.sh describe add_report`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.2` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.2`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
