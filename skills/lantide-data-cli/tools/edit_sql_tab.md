# edit_sql_tab

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.3 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.3）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.edit_sql_tab` |
| 類別 | 長尾（搜尋 + invoker） |
| 顯示名稱 | Edit Sql Tab |
| Domain | `query` |
| 副作用 | `workspace_write`（政策類別 `draft_write`） |
| 風險 | `medium` |
| 需要確認 | 是 |
| 需要核准 | 否 |
| 前置條件 | tab_id, mutation_or_confirmation_id |
| 政策 access mode | `draft` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: artifact content. |
| 資料存取 | artifact_content |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 否 — 不帶 session context 也會出現 |
| Tags | draft_update, sql_artifact |
| Aliases | — |
| 對應 Skill | lantide:data-preparation, lantide:plan-authoring, lantide:plan-verifier |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:28cf3d5393f466853687c3b9abcc3999ca5e82930705a61a63c8fb83156c43d8` |

## 用法

```bash
bash ./lantide.sh call edit_sql_tab @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：這個工具不在精簡目錄裡；CLI 以 `capability_id` `lantide.tool.edit_sql_tab` 把 `request.json` 當成 `arguments` 交給 `invoke_write_capability`。

## 可用性

| Access mode | Scope | 直接目錄 | 搜尋能力 | CLI 路由 | 未選區時 | Context-gated |
| --- | --- | --- | --- | --- | --- | --- |
| `observe` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `observe` | `multi_workspace` | 否 | 否 | 不可用 | — | — |
| `draft` | `single_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 否 |
| `execute` | `single_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 否 |
| `execute` | `multi_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 否 |
| `admin` | `single_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 否 |
| `admin` | `multi_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 否 |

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
    "tab_id": {
      "type": "string",
      "description": "Tab ID to edit."
    },
    "tab_name": {
      "type": "string",
      "description": "New SQL reference name. Renaming does not rewrite downstream SQL."
    },
    "action": {
      "type": "string",
      "enum": [
        "update",
        "delete"
      ],
      "default": "update"
    },
    "confirmation_id": {
      "type": "string",
      "description": "Apply the exact staged operation. Omit all mutation fields when confirming; expired/stale tickets require re-evaluation."
    },
    "content": {
      "type": "string",
      "description": "New SQL content (replaces entire content when provided). Must be a single SQL statement — multi-statement SQL (separated by semicolons) will fail. A trailing semicolon is acceptable. Omit to keep existing content."
    },
    "label": {
      "type": "string",
      "description": "Label update (max 200 characters). Omit to keep existing label; pass empty string to clear."
    }
  },
  "required": [
    "tab_id"
  ]
}
```

暴露 schema digest `sha256:bac447a1204705a2b6716f28f60648d40cbe37b5a4e258d9076d02bfc5247274`；請求 schema digest `sha256:bac447a1204705a2b6716f28f60648d40cbe37b5a4e258d9076d02bfc5247274`。搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Update a SQL tab's content and/or label. Provide at least one of content or label; omitted fields are left unchanged (safe for label-only edits). Also supports tab_name rename and action=delete. Structural impact is staged before writing; inspect the impact then call with only tab_id and confirmation_id to apply. Editing does not refresh downstream caches.

### 各模式補充

**draft（搜尋能力）**：MCP mode: draft. Side effect: draft_write. Availability: selected workspace required. Data access: artifact content. Draft outputs are reviewable artifacts only. Do not treat this as formal execution or confirmed analysis. When a draft changes workspace content, hand off to GUI review before relying on it.

**execute（搜尋能力）**：MCP mode: execute. Side effect: draft_write. Availability: selected workspace required. Data access: artifact content. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output.

**admin（搜尋能力）**：MCP mode: admin. Side effect: draft_write. Availability: selected workspace required. Data access: artifact content. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 即時契約與版本

- `bash ./lantide.sh describe edit_sql_tab`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.3` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.3`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
