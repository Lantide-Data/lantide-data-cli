# verify_plan

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.2 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.2）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.verify_plan` |
| 類別 | 長尾（搜尋 + invoker） |
| 顯示名稱 | Verify Plan |
| Domain | `plan` |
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
| Tags | planning_artifact, semantic_section_validation, verification_receipt |
| Aliases | check plan quality |
| 對應 Skill | lantide:plan-authoring, lantide:plan-verifier |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:659f5add8057e2c900f209039b7c16b95ad18eaa7fbb45c81def7bf8ba99c464` |

## 用法

```bash
bash ./lantide.sh call verify_plan @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：這個工具不在精簡目錄裡；CLI 以 `capability_id` `lantide.tool.verify_plan` 把 `request.json` 當成 `arguments` 交給 `invoke_read_capability`。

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
      "description": "Complete Plan Markdown reviewed by plan-verifier."
    },
    "section_map": {
      "type": "object",
      "description": "Map each required semantic key to an actual visible H2 title; an optional ## prefix is accepted and roles may share a section.",
      "properties": {
        "decision_audience": {
          "type": "string",
          "description": "Actual visible H2 title; an optional ## prefix is accepted."
        },
        "primary_question": {
          "type": "string",
          "description": "Actual visible H2 title; an optional ## prefix is accepted."
        },
        "information_dependencies": {
          "type": "string",
          "description": "Actual visible H2 title; an optional ## prefix is accepted."
        },
        "definitions_scope": {
          "type": "string",
          "description": "Actual visible H2 title; an optional ## prefix is accepted."
        },
        "analysis_steps": {
          "type": "string",
          "description": "Actual visible H2 title; an optional ## prefix is accepted."
        },
        "completion_criteria": {
          "type": "string",
          "description": "Actual visible H2 title; an optional ## prefix is accepted."
        },
        "execution_strategy": {
          "type": "string",
          "description": "Actual visible H2 title; an optional ## prefix is accepted."
        }
      },
      "required": [
        "decision_audience",
        "primary_question",
        "information_dependencies",
        "definitions_scope",
        "analysis_steps",
        "completion_criteria",
        "execution_strategy"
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

暴露 schema digest `sha256:3435d221623f1753aad096f7ab117eff172ca683496a55a672e38f9660816b05`；請求 schema digest `sha256:3435d221623f1753aad096f7ab117eff172ca683496a55a672e38f9660816b05`。搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Standalone quality review of a Plan draft: validate semantic H2 mapping and structured findings, return warnings and suggestions. Does not create, approve, or execute the Plan. Map execution_strategy to the visible H2; - strategy:, - reason:, and DAG pipeline table header must stay literal inside that section.

### 各模式補充

**observe（搜尋能力）**：MCP mode: observe. Side effect: quality_verification. Availability: selected workspace required. Data access: artifact content.

**draft（搜尋能力）**：MCP mode: draft. Side effect: quality_verification. Availability: selected workspace required. Data access: artifact content. Draft outputs are reviewable artifacts only. Do not treat this as formal execution or confirmed analysis. When a draft changes workspace content, hand off to GUI review before relying on it.

**execute（搜尋能力）**：MCP mode: execute. Side effect: quality_verification. Availability: selected workspace required. Data access: artifact content. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output.

**admin（搜尋能力）**：MCP mode: admin. Side effect: quality_verification. Availability: selected workspace required. Data access: artifact content. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 即時契約與版本

- `bash ./lantide.sh describe verify_plan`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.2` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.2`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
