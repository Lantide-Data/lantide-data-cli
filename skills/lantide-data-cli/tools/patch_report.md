# patch_report

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.2 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.2）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.patch_report` |
| 類別 | 核心（精簡目錄直接呼叫） |
| 顯示名稱 | Patch Report |
| Domain | `report` |
| 副作用 | `workspace_write`（政策類別 `report_patch`） |
| 風險 | `medium` |
| 需要確認 | 否 |
| 需要核准 | 否 |
| 前置條件 | project_id, file_name, edits |
| 政策 access mode | `draft` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: artifact content. |
| 資料存取 | artifact_content |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 否 — 不帶 session context 也會出現 |
| Tags | report_revision, lineage_link |
| Aliases | edit report, revise report, change report finding |
| 對應 Skill | — |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:f70aeab636c436cbdb0bfa0d5bb71546e48c75daf2abb5e946a8dd9867b225b6` |
| 目錄揭露（`x-lantide`） | `{"availability": "bound", "dataAccess": ["artifact_content"], "workspaceReadScope": "bound_only"}` |

## 用法

```bash
bash ./lantide.sh call patch_report @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：精簡目錄有這個工具時，CLI 直接呼叫它；各模式是否可用見下表。

## 可用性

| Access mode | Scope | 直接目錄 | 搜尋能力 | CLI 路由 | 未選區時 | Context-gated |
| --- | --- | --- | --- | --- | --- | --- |
| `observe` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `observe` | `multi_workspace` | 否 | 否 | 不可用 | — | — |
| `draft` | `single_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 否 |
| `execute` | `single_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 否 |
| `execute` | `multi_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 否 |
| `admin` | `single_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 否 |
| `admin` | `multi_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 否 |

## 綁定

- 政策可用性：`bound` — Availability: selected workspace required. Data access: artifact content.
- 搜尋回報的未選區狀態 `workspace_selection_required`：draft/single_workspace、execute/single_workspace、execute/multi_workspace、admin/single_workspace、admin/multi_workspace
- 選區後搜尋一律回報 `selected_workspace`；`binding_is_not_approval` 為 `true`，搜尋不會解鎖工具。
- 沒有已保存的工作也能呼叫：否；CLI 會回 `CLI_WORK_MISSING`，先 `bind` 或 `resume`。
- 跨工作區快照讀取：不行（`bound_only`）。

## 請求 schema

`request.json` 的欄位契約；已扣除 CLI 代管的 `owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source`。

### 變體 1：直接呼叫與搜尋能力 — draft、execute、admin；single_workspace、multi_workspace

```json
{
  "type": "object",
  "properties": {
    "project_id": {
      "type": "string",
      "description": "Project ID."
    },
    "file_name": {
      "type": "string",
      "description": "Plan/report/reference file reference: canonical name (e.g. '01_plan.md'), stem (e.g. '01_plan'), or user display alias. Call list_project_files when unsure."
    },
    "edits": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "old_text": {
            "type": "string",
            "minLength": 1,
            "description": "Exact substring from read_* content (byte-exact; may include <mark> tags on id-only projects)."
          },
          "new_text": {
            "type": "string",
            "description": "Replacement text. Must NOT add new <mark> tags."
          }
        },
        "required": [
          "old_text",
          "new_text"
        ]
      },
      "description": "Edits applied sequentially."
    },
    "evidence_action_ids": {
      "type": "array",
      "items": {
        "type": "string"
      },
      "description": "Optional post-execution evidence action ids used by this report revision."
    },
    "idempotency_key": {
      "type": "string",
      "description": "Required for external MCP retries; ignored by legacy internal callers when omitted.",
      "minLength": 1,
      "pattern": "\\S"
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
    "edits",
    "change_context",
    "context_operation_key",
    "idempotency_key"
  ]
}
```

暴露 schema digest `sha256:164b012268421b79b6f61ebb2ed0da852cbd9714fc3c1048e0aa6651d9c39cb1`、`sha256:9f42f54bdd58ac082498c5f5a12a096c5ceb012af053561d4c7b69a638fd2c78`；請求 schema digest `sha256:9f42f54bdd58ac082498c5f5a12a096c5ceb012af053561d4c7b69a638fd2c78`。直接目錄另含 `expected_workspace_id`、`owner_key`（CLI 代管，已扣除）；搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Apply bounded find-and-replace edits to an existing report file. This is the preferred tool for ordinary Report revisions. Read the current Report first and copy old_text byte-exact. For an intentional complete-document replacement, discover and use update_report instead. Preserve the reader-facing quality contract unless the user explicitly requests otherwise; contract regression is returned as a warning. Does not complete an executing Plan — closeout requires add_report. Unavailable while a Plan is formally executing. Local image paths are ingested into managed relative paths; read the saved document before further patches.

### 各模式補充

**draft**：MCP mode: draft. Side effect: report_patch. Availability: selected workspace required. Data access: artifact content. Draft outputs are reviewable artifacts only. Do not treat this as formal execution or confirmed analysis. When a draft changes workspace content, hand off to GUI review before relying on it.

**execute**：MCP mode: execute. Side effect: report_patch. Availability: selected workspace required. Data access: artifact content. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output.

**admin**：MCP mode: admin. Side effect: report_patch. Availability: selected workspace required. Data access: artifact content. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 即時契約與版本

- `bash ./lantide.sh describe patch_report`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.2` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.2`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
