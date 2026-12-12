# read_human_edit_diffs

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.2 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.2）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.read_human_edit_diffs` |
| 類別 | 長尾（搜尋 + invoker） |
| 顯示名稱 | Read Human Edit Diffs |
| Domain | `artifact` |
| 副作用 | `none`（政策類別 `read_only`） |
| 風險 | `low` |
| 需要確認 | 否 |
| 需要核准 | 否 |
| 前置條件 | — |
| 政策 access mode | `observe` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: workspace metadata, artifact content. |
| 資料存取 | workspace_metadata, artifact_content |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 否 — 不帶 session context 也會出現 |
| Tags | analysis_context, human_edit_diffs, writing_style |
| Aliases | summarize team writing style, review human edits, what people changed, human rewrite history, 人工修改差異, 團隊寫法 |
| 對應 Skill | — |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:8ee42b067ddda66a62423ae4e06a002d6672ab0a1c24a04439f5dfe4ac73cce6` |

## 用法

```bash
bash ./lantide.sh call read_human_edit_diffs @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：這個工具不在精簡目錄裡；CLI 以 `capability_id` `lantide.tool.read_human_edit_diffs` 把 `request.json` 當成 `arguments` 交給 `invoke_read_capability`。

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

- 政策可用性：`bound` — Availability: selected workspace required. Data access: workspace metadata, artifact content.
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
      "description": "Limit to one project."
    },
    "file_name": {
      "type": "string",
      "description": "Limit to one asset file name; pair with project_id."
    },
    "previous_source": {
      "type": "string",
      "enum": [
        "internal_agent",
        "external_agent",
        "human_ui",
        "unknown"
      ],
      "description": "Who wrote the version this edit replaced. internal_agent is the most useful filter for writing-style review."
    },
    "since": {
      "type": "string",
      "description": "Inclusive lower bound on committed_at, ISO-8601 (UTC assumed)."
    },
    "until": {
      "type": "string",
      "description": "Inclusive upper bound on committed_at, ISO-8601 (UTC assumed)."
    },
    "since_cursor": {
      "type": "string",
      "description": "next_cursor from a previous page. Keep every filter identical."
    },
    "limit": {
      "type": "integer",
      "minimum": 1,
      "maximum": 100,
      "description": "Rows requested per page; the byte budget may return fewer."
    }
  },
  "additionalProperties": false
}
```

暴露 schema digest `sha256:84e780b3de2351b9db53a3b7d45dd37bceb474bc912ab1ddab258630728bf4ab`；請求 schema digest `sha256:84e780b3de2351b9db53a3b7d45dd37bceb474bc912ab1ddab258630728bf4ab`。搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Read the retained unified diffs of human UI edits to Plan, Markdown Report and Reference bodies. Use only for explicit tasks such as summarising team writing style or reviewing how people rewrote agent text; it is not part of the routine analysis handoff. Read-only, local workspace data. Filter by project_id, file_name, previous_source (who wrote the version that was edited) and committed_at since/until; page with next_cursor until has_more=false. Rows created before this feature shipped have no diffs, so data_available=false means no history is stored, not that nothing changed. diff_status=unavailable means the diff could not be computed for that edit; truncated means it was cut at 256 KiB.

### 各模式補充

**observe（搜尋能力）**：MCP mode: observe. Side effect: read_only. Availability: selected workspace required. Data access: workspace metadata, artifact content.

**draft（搜尋能力）**：MCP mode: draft. Side effect: read_only. Availability: selected workspace required. Data access: workspace metadata, artifact content. Draft outputs are reviewable artifacts only. Do not treat this as formal execution or confirmed analysis. When a draft changes workspace content, hand off to GUI review before relying on it.

**execute（搜尋能力）**：MCP mode: execute. Side effect: read_only. Availability: selected workspace required. Data access: workspace metadata, artifact content. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output.

**admin（搜尋能力）**：MCP mode: admin. Side effect: read_only. Availability: selected workspace required. Data access: workspace metadata, artifact content. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 即時契約與版本

- `bash ./lantide.sh describe read_human_edit_diffs`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.2` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.2`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
