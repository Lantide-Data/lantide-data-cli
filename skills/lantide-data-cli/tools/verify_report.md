# verify_report

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.3 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.3）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.verify_report` |
| 類別 | 長尾（搜尋 + invoker） |
| 顯示名稱 | Verify Report |
| Domain | `report` |
| 副作用 | `none`（政策類別 `quality_verification`） |
| 風險 | `low` |
| 需要確認 | 否 |
| 需要核准 | 否 |
| 前置條件 | project_id, content, section_map, findings |
| 政策 access mode | `observe` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: artifact content. |
| 資料存取 | artifact_content |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 否 — 不帶 session context 也會出現 |
| Tags | report_artifact, semantic_section_validation, standalone_review |
| Aliases | check report quality |
| 對應 Skill | — |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:cd8f21a45ab47f9035b4ea5731b9e96754312ea491a086a2bbac4f6a6ba677ea` |

## 用法

```bash
bash ./lantide.sh call verify_report @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：這個工具不在精簡目錄裡；CLI 以 `capability_id` `lantide.tool.verify_report` 把 `request.json` 當成 `arguments` 交給 `invoke_read_capability`。

## 可用性

| Access mode | Scope | 直接目錄 | 搜尋能力 | CLI 路由 | 未選區時 | Context-gated |
| --- | --- | --- | --- | --- | --- | --- |
| `observe` | `single_workspace` | 否 | 是 | `invoke_read_capability` | `workspace_selection_required` | 否 |
| `observe` | `multi_workspace` | 否 | 是 | `invoke_read_capability` | `workspace_selection_required` | 否 |
| `draft` | `single_workspace` | 否 | 是 | `invoke_read_capability` | `workspace_selection_required` | 否 |
| `execute` | `single_workspace` | 否 | 是 | `invoke_read_capability` | `workspace_selection_required` | 否 |
| `execute` | `multi_workspace` | 否 | 是 | `invoke_read_capability` | `workspace_selection_required` | 否 |
| `admin` | `single_workspace` | 否 | 是 | `invoke_read_capability` | `workspace_selection_required` | 否 |
| `admin` | `multi_workspace` | 否 | 是 | `invoke_read_capability` | `workspace_selection_required` | 否 |

## 綁定

- 政策可用性：`bound` — Availability: selected workspace required. Data access: artifact content.
- 搜尋回報的未選區狀態 `workspace_selection_required`：observe/single_workspace、observe/multi_workspace、draft/single_workspace、execute/single_workspace、execute/multi_workspace、admin/single_workspace、admin/multi_workspace
- 選區後搜尋一律回報 `selected_workspace`；`binding_is_not_approval` 為 `true`，搜尋不會解鎖工具。
- 沒有已保存的工作也能呼叫：否；CLI 會回 `CLI_WORK_MISSING`，先 `bind` 或 `resume`。
- 跨工作區快照讀取：不行（`bound_only`）。

## 請求 schema

`request.json` 的欄位契約；已扣除 CLI 代管的 `owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source`。

### 變體 1：搜尋能力 — observe、draft、execute、admin；single_workspace、multi_workspace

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
      "description": "Complete Report Markdown reviewed by report-verifier."
    },
    "section_map": {
      "type": "object",
      "description": "Map each required semantic key to an actual visible H2 title; an optional ## prefix is accepted and roles may share a section.",
      "properties": {
        "decision_summary": {
          "type": "string",
          "description": "Actual visible H2 title; an optional ## prefix is accepted."
        },
        "key_findings": {
          "type": "string",
          "description": "Actual visible H2 title; an optional ## prefix is accepted."
        },
        "implications_actions": {
          "type": "string",
          "description": "Actual visible H2 title; an optional ## prefix is accepted."
        },
        "evidence_scope": {
          "type": "string",
          "description": "Actual visible H2 title; an optional ## prefix is accepted."
        },
        "analysis_appendix": {
          "type": "string",
          "description": "Actual visible H2 title; an optional ## prefix is accepted."
        }
      },
      "required": [
        "decision_summary",
        "key_findings",
        "implications_actions",
        "evidence_scope",
        "analysis_appendix"
      ],
      "additionalProperties": false
    },
    "findings": {
      "type": "array",
      "description": "Independent verifier findings. Any blocker prevents receipt issuance.",
      "items": {
        "type": "object",
        "properties": {
          "severity": {
            "type": "string",
            "enum": [
              "blocker",
              "warning",
              "suggestion"
            ]
          },
          "section": {
            "type": "string",
            "description": "A required semantic key or 'overall'."
          },
          "message": {
            "type": "string",
            "description": "Concise actionable finding."
          }
        },
        "required": [
          "severity",
          "section",
          "message"
        ],
        "additionalProperties": false
      }
    },
    "contract_ref": {
      "type": "object",
      "description": "Digest-bound Report Contract ref for the executing Plan. When omitted and a single executing Plan contract exists, the sidecar digest is used for the same outline check add_report performs.",
      "properties": {
        "plan_file": {
          "type": "string"
        },
        "plan_content_digest": {
          "type": "string"
        },
        "contract_digest": {
          "type": "string"
        }
      },
      "required": [
        "plan_file",
        "plan_content_digest",
        "contract_digest"
      ],
      "additionalProperties": true
    }
  },
  "required": [
    "project_id",
    "content",
    "section_map",
    "findings"
  ]
}
```

暴露 schema digest `sha256:27fd5cea1742288af581f37c16fc6675dc3fe45eb4261d1fb2477e0c477404a9`；請求 schema digest `sha256:27fd5cea1742288af581f37c16fc6675dc3fe45eb4261d1fb2477e0c477404a9`。搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Standalone review only; do not call this before formal add_report closeout. Validate a Report draft's semantic H2 mapping, structured findings, and (when an executing Plan has a Report Contract) required outline compliance. Multiple semantic keys may map to the same visible H2. Visible H2 titles may be localized or audience-specific. Does not create the Report or complete execution.

### 各模式補充

**observe（搜尋能力）**：MCP mode: observe. Side effect: quality_verification. Availability: selected workspace required. Data access: artifact content.

**draft（搜尋能力）**：MCP mode: draft. Side effect: quality_verification. Availability: selected workspace required. Data access: artifact content. Draft outputs are reviewable artifacts only. Do not treat this as formal execution or confirmed analysis. When a draft changes workspace content, hand off to GUI review before relying on it.

**execute（搜尋能力）**：MCP mode: execute. Side effect: quality_verification. Availability: selected workspace required. Data access: artifact content. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output.

**admin（搜尋能力）**：MCP mode: admin. Side effect: quality_verification. Availability: selected workspace required. Data access: artifact content. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 即時契約與版本

- `bash ./lantide.sh describe verify_report`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.3` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.3`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
