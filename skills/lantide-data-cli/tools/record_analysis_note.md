# record_analysis_note

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.2 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.2）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.record_analysis_note` |
| 類別 | 核心（精簡目錄直接呼叫） |
| 顯示名稱 | Record Analysis Note |
| Domain | `artifact` |
| 副作用 | `workspace_write`（政策類別 `work_note_write`） |
| 風險 | `low` |
| 需要確認 | 否 |
| 需要核准 | 否 |
| 前置條件 | project_id |
| 政策 access mode | `execute` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: workspace metadata. |
| 資料存取 | workspace_metadata |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 否 — 不帶 session context 也會出現 |
| Tags | analysis_notes, handoff |
| Aliases | save analysis note, handoff checkpoint, discussion direction change, record blocker |
| 對應 Skill | — |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:175c31d21365e3b9c56932d24b1a4d0c8c10f6accd71737c65235a754a145e13` |
| 目錄揭露（`x-lantide`） | `{"availability": "bound", "dataAccess": ["workspace_metadata"], "workspaceReadScope": "bound_only"}` |

## 用法

```bash
bash ./lantide.sh call record_analysis_note @request.json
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

- 政策可用性：`bound` — Availability: selected workspace required. Data access: workspace metadata.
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
  "additionalProperties": false,
  "properties": {
    "project_id": {
      "type": "string"
    },
    "kind": {
      "type": "string",
      "enum": [
        "direction_change",
        "finding",
        "blocker",
        "handoff",
        "correction"
      ]
    },
    "summary": {
      "type": "string",
      "minLength": 1,
      "maxLength": 400
    },
    "reason": {
      "type": "string",
      "minLength": 1,
      "maxLength": 600
    },
    "next_step": {
      "type": "string",
      "minLength": 1,
      "maxLength": 300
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
    },
    "trigger": {
      "type": "string",
      "minLength": 1,
      "maxLength": 300,
      "description": "correction only: when the corrected definition/method applies."
    },
    "applies_to": {
      "type": "object",
      "additionalProperties": false,
      "description": "correction only: what the correction governs; refs or scope is required.",
      "properties": {
        "refs": {
          "type": "array",
          "maxItems": 5,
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
        },
        "scope": {
          "type": "string",
          "minLength": 1,
          "maxLength": 300
        }
      }
    },
    "idempotency_key": {
      "type": "string",
      "minLength": 1,
      "maxLength": 160
    }
  },
  "required": [
    "project_id",
    "kind",
    "summary",
    "reason",
    "idempotency_key"
  ]
}
```

暴露 schema digest `sha256:ddc4044d610e9ae7f55e4441b3cf0b5a2d610f4315bca6f0f2eccbc61eb5ce37`、`sha256:36c61548f9b1d1206ce6ff78865216c1a7c5ae8ebee7f53df3c8537a6dd7f4f7`；請求 schema digest `sha256:36c61548f9b1d1206ce6ff78865216c1a7c5ae8ebee7f53df3c8537a6dd7f4f7`。直接目錄另含 `expected_workspace_id`、`owner_key`（CLI 代管，已扣除）；搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Lantide does not automatically receive your external chat. Artifacts hold analysis content; change_context explains artifact edits; record_analysis_note carries file-free progress to the next agent. Without that record, a successor may resume the old direction, repeat discarded work or miss new constraints. Save material new decisions/findings/blockers/concrete handoffs within existing delegation, even in chat-only work. Brief replies can accompany saving; respect no-save/answer-only/no-action requests. Ambiguous 'just reply' grants no permission. Skip acknowledgements/concepts/repeats and duplicate notes/change_context. When the user corrects a definition, metric, method or 口徑, save kind=correction with trigger (when it applies) and applies_to. Append new progress/reason/next with needed scope/source/uncertainty, not old background or operation/permission checklists. Read Manifest work_notes and omitted history; resume with workspace changes. Newer notes do not void all earlier constraints. Unconfirmed, never Plan approval, verified evidence or execution permission; formal Plan/Todo rules still apply. Project changes=Block allows notes; Observe cannot write. Persist one self-contained checkpoint. reason='unknown' and basis_refs=[] are valid. Reuse idempotency_key only for exact retries. Each call appends one progress entry without changing earlier notes. Compact example: summary='Focus round 2 on new customers; products A/B unchanged; Plan pending update'; reason='New-customer campaign'; next_step='Confirm new-customer definition'.

### 各模式補充

**execute**：MCP mode: execute. Side effect: work_note_write. Availability: selected workspace required. Data access: workspace metadata. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output.

**admin**：MCP mode: admin. Side effect: work_note_write. Availability: selected workspace required. Data access: workspace metadata. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 即時契約與版本

- `bash ./lantide.sh describe record_analysis_note`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.2` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.2`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
