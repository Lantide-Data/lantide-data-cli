# insert_html_chunk

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.2 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.2）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.insert_html_chunk` |
| 類別 | 長尾（搜尋 + invoker） |
| 顯示名稱 | Insert Html Chunk |
| Domain | `html` |
| 副作用 | `workspace_write`（政策類別 `html_artifact_write`） |
| 風險 | `medium` |
| 需要確認 | 否 |
| 需要核准 | 否 |
| 前置條件 | project_id, file_name, ref_text_id, position, new_text_id, html_fragment |
| 政策 access mode | `draft` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: artifact content. |
| 資料存取 | artifact_content |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 是 — 只有帶 session context 的投影才會出現（session-bound adapter） |
| Tags | html_report_editing, html_chunk_patch |
| Aliases | — |
| 對應 Skill | lantide:html-presentation-design, lantide:html-report-design |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:d42fe9472f05460f4e19cbf257bd0377f2fc0363691f946fde793f87a579062f` |

## 用法

```bash
bash ./lantide.sh call insert_html_chunk @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：這個工具不在精簡目錄裡；CLI 以 `capability_id` `lantide.tool.insert_html_chunk` 把 `request.json` 當成 `arguments` 交給 `invoke_write_capability`。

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
      "type": "string",
      "description": "Project ID."
    },
    "file_name": {
      "type": "string",
      "description": "Existing HTML report reference: canonical source report name (e.g. '18_report.md'), matching HTML artifact name (e.g. '18_report.html'), stem (e.g. '18_report'), or user display alias. The response uses the canonical .md report name. Call list_project_files when unsure."
    },
    "ref_text_id": {
      "type": "string",
      "description": "text_id of the existing chunk to insert relative to."
    },
    "position": {
      "type": "string",
      "enum": [
        "before",
        "after"
      ],
      "description": "Insert before or after the reference chunk."
    },
    "new_text_id": {
      "type": "string",
      "description": "Unique text_id for the new chunk (^[a-z][a-z0-9_-]{0,63}$)."
    },
    "chunk_desc": {
      "type": "string",
      "description": "Short description for the new chunk (data-chunk-desc)."
    },
    "html_fragment": {
      "type": "string",
      "description": "Inner HTML content for the new chunk (no data-text-id wrapper)."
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
    "ref_text_id",
    "position",
    "new_text_id",
    "chunk_desc",
    "html_fragment",
    "change_context",
    "context_operation_key"
  ]
}
```

暴露 schema digest `sha256:d418f544c87820510a09bcdf42ac68f1330826383d8b961f7d5227564dc82d48`；請求 schema digest `sha256:d418f544c87820510a09bcdf42ac68f1330826383d8b961f7d5227564dc82d48`。搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Insert a new chunk (section) into an existing Lantide HTML report before or after a reference chunk. Provide ref_text_id (from read_html_text), position, new_text_id, chunk_desc, and html_fragment. Use for adding a paragraph, chart, or analysis section without regenerating the entire report. Never edit the filesystem artifact directly.

### 各模式補充

**draft（搜尋能力）**：MCP mode: draft. Side effect: html_artifact_write. Availability: selected workspace required. Data access: artifact content. Draft outputs are reviewable artifacts only. Do not treat this as formal execution or confirmed analysis. When a draft changes workspace content, hand off to GUI review before relying on it.

**execute（搜尋能力）**：MCP mode: execute. Side effect: html_artifact_write. Availability: selected workspace required. Data access: artifact content. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output.

**admin（搜尋能力）**：MCP mode: admin. Side effect: html_artifact_write. Availability: selected workspace required. Data access: artifact content. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 即時契約與版本

- `bash ./lantide.sh describe insert_html_chunk`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.2` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.2`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
