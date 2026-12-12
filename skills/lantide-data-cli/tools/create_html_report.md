# create_html_report

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.2 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.2）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.create_html_report` |
| 類別 | 長尾（搜尋 + invoker） |
| 顯示名稱 | Create Html Report |
| Domain | `html` |
| 副作用 | `workspace_write`（政策類別 `html_artifact_write`） |
| 風險 | `medium` |
| 需要確認 | 是 |
| 需要核准 | 否 |
| 前置條件 | project_id, file_name, html_report_spec, configuration_confirmation, operation |
| 政策 access mode | `draft` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: artifact content. |
| 資料存取 | artifact_content |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 是 — 只有帶 session context 的投影才會出現（session-bound adapter） |
| Tags | html_report_editing |
| Aliases | generate html report, interactive web dashboard, polished html report, turn report into web page, lantide html report, shareable web report, non technical html report |
| 對應 Skill | lantide:html-presentation-design, lantide:html-report-design |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:3a6b55304512a5234f2d4f31f501b7dfa634afa4c94ffc369b93500e0155410c` |

## 用法

```bash
bash ./lantide.sh call create_html_report @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：這個工具不在精簡目錄裡；CLI 以 `capability_id` `lantide.tool.create_html_report` 把 `request.json` 當成 `arguments` 交給 `invoke_write_capability`。

## 可用性

| Access mode | Scope | 直接目錄 | 搜尋能力 | CLI 路由 | 未選區時 | Context-gated |
| --- | --- | --- | --- | --- | --- | --- |
| `observe` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `observe` | `multi_workspace` | 否 | 否 | 不可用 | — | — |
| `draft` | `single_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 是 |
| `execute` | `single_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 是 |
| `execute` | `multi_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 是 |
| `admin` | `single_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 是 |
| `admin` | `multi_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 是 |

## 綁定

- 政策可用性：`bound` — Availability: selected workspace required. Data access: artifact content.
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
    "project_id": {
      "type": "string"
    },
    "file_name": {
      "type": "string"
    },
    "html_content": {
      "type": "string"
    },
    "html_report_spec": {
      "additionalProperties": false,
      "description": "Complete request configuration confirmed with the user. Derived fields such as report_profile, spec_digest, and request_id are not accepted here.",
      "properties": {
        "project_id": {
          "maxLength": 200,
          "minLength": 1,
          "title": "Project Id",
          "type": "string"
        },
        "source_file_name": {
          "maxLength": 255,
          "minLength": 1,
          "title": "Source File Name",
          "type": "string"
        },
        "layout_mode": {
          "enum": [
            "standard",
            "presentation"
          ],
          "title": "Layout Mode",
          "type": "string"
        },
        "presentation_engine": {
          "anyOf": [
            {
              "enum": [
                "revealjs",
                "css-scroll-snap"
              ],
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "title": "Presentation Engine"
        },
        "style_preset": {
          "enum": [
            "professional",
            "executive",
            "consulting"
          ],
          "title": "Style Preset",
          "type": "string"
        },
        "color_scheme": {
          "enum": [
            "dark",
            "light",
            "corporate-blue",
            "neutral"
          ],
          "title": "Color Scheme",
          "type": "string"
        },
        "allow_cdn": {
          "default": false,
          "title": "Allow Cdn",
          "type": "boolean"
        },
        "script_policy": {
          "default": "managed",
          "enum": [
            "managed",
            "custom"
          ],
          "title": "Script Policy",
          "type": "string"
        },
        "custom_requirements": {
          "anyOf": [
            {
              "maxLength": 4000,
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "title": "Custom Requirements"
        }
      },
      "required": [
        "project_id",
        "source_file_name",
        "layout_mode",
        "style_preset",
        "color_scheme"
      ],
      "title": "HtmlReportSpecRequest",
      "type": "object"
    },
    "configuration_confirmation": {
      "type": "object",
      "properties": {
        "confirmed": {
          "type": "boolean"
        },
        "spec_digest": {
          "type": "string"
        }
      },
      "required": [
        "confirmed"
      ],
      "additionalProperties": false
    },
    "operation": {
      "type": "string",
      "enum": [
        "create",
        "regenerate"
      ]
    },
    "overwrite_confirmation": {
      "type": "object",
      "properties": {
        "confirmed": {
          "type": "boolean"
        }
      },
      "additionalProperties": false,
      "description": "Required only for operation='regenerate' when an HTML artifact already exists."
    },
    "custom_script_acknowledgment": {
      "type": "object",
      "properties": {
        "confirmed": {
          "type": "boolean"
        }
      },
      "additionalProperties": false,
      "description": "Required when html_report_spec.script_policy is custom. Pass confirmed=true. The Lantide GUI adds this when the user acknowledges Custom Script risk before copying the request; the server checks only the boolean."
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
    "source_report_digest": {
      "type": "string",
      "description": "Optional digest of the Markdown version actually read for this generation. Must still match at commit. Omit if unknown; never guess latest."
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
    "html_content",
    "html_report_spec",
    "configuration_confirmation",
    "operation",
    "change_context",
    "context_operation_key"
  ],
  "additionalProperties": false
}
```

暴露 schema digest `sha256:c85b55c85c52a9bc659fb13d9cd710ca5947b1295cbfd11740d08c750bb17d11`；請求 schema digest `sha256:c85b55c85c52a9bc659fb13d9cd710ca5947b1295cbfd11740d08c750bb17d11`。搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Create a new Lantide HTML report from inline HTML only when the payload is comfortably within the client's tool-call limit. For script-generated or large HTML, prefer begin_html_report_draft so the agent can write once to a Lantide-issued staging path and avoid copying HTML into JSON. Requires a fully confirmed request configuration; regeneration also requires overwrite_confirmation. After creation, never edit the managed filesystem file directly.

### 各模式補充

**draft（搜尋能力）**：MCP mode: draft. Side effect: html_artifact_write. Availability: selected workspace required. Data access: artifact content. Draft outputs are reviewable artifacts only. Do not treat this as formal execution or confirmed analysis. When a draft changes workspace content, hand off to GUI review before relying on it.

**execute（搜尋能力）**：MCP mode: execute. Side effect: html_artifact_write. Availability: selected workspace required. Data access: artifact content. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output.

**admin（搜尋能力）**：MCP mode: admin. Side effect: html_artifact_write. Availability: selected workspace required. Data access: artifact content. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 即時契約與版本

- `bash ./lantide.sh describe create_html_report`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.2` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.2`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
