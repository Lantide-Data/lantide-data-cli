# admin_rename_workspace

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.2 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.2）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.admin_rename_workspace` |
| 類別 | 長尾（搜尋 + invoker） |
| 顯示名稱 | Admin Rename Workspace |
| Domain | `admin` |
| 副作用 | `admin`（政策類別 `admin_write`） |
| 風險 | `high` |
| 需要確認 | 是 |
| 需要核准 | 是 |
| 前置條件 | old_name, new_name |
| 政策 access mode | `admin` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: workspace metadata. |
| 資料存取 | workspace_metadata |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 是 — 只有帶 session context 的投影才會出現（session-bound adapter） |
| Tags | workspace_lifecycle, workspace_rename |
| Aliases | — |
| 對應 Skill | — |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:6ba29131282427e1ec965ef54558f788c1970e560b298717b39d21b8af1598ed` |

## 用法

```bash
bash ./lantide.sh call admin_rename_workspace @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：這個工具不在精簡目錄裡；CLI 以 `capability_id` `lantide.tool.admin_rename_workspace` 把 `request.json` 當成 `arguments` 交給 `invoke_write_capability`。

## 可用性

| Access mode | Scope | 直接目錄 | 搜尋能力 | CLI 路由 | 未選區時 | Context-gated |
| --- | --- | --- | --- | --- | --- | --- |
| `observe` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `observe` | `multi_workspace` | 否 | 否 | 不可用 | — | — |
| `draft` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `execute` | `single_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 是 |
| `execute` | `multi_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 是 |
| `admin` | `single_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 是 |
| `admin` | `multi_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 是 |

## 綁定

- 政策可用性：`bound` — Availability: selected workspace required. Data access: workspace metadata.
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
    "old_name": {
      "type": "string",
      "description": "Existing workspace name."
    },
    "new_name": {
      "type": "string",
      "description": "New workspace name."
    },
    "idempotency_key": {
      "type": "string",
      "description": "Required in Execute mode: stable key for this exact requested rename. Reuse only when retrying the same request. Ignored in Admin mode."
    }
  },
  "required": [
    "old_name",
    "new_name"
  ],
  "additionalProperties": false
}
```

暴露 schema digest `sha256:8d03d68dc5ee02305ad2416fc374f21503098f5fd66861b28e8c2ec9b1878c89`；請求 schema digest `sha256:8d03d68dc5ee02305ad2416fc374f21503098f5fd66861b28e8c2ec9b1878c89`。搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Rename a non-live workspace. In Execute mode this first vertical slice creates a durable GUI approval request and the GUI applies this exact stored rename after approval; do not retry it or create request_gui_review separately. In Admin mode it runs under explicit workspace delegation and returns a warning plus audit id. Renaming the workspace bound to the current MCP session is always denied.

### 各模式補充

**execute（搜尋能力）**：MCP mode: execute. Side effect: admin_write. Availability: selected workspace required. Data access: workspace metadata. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output. This is the first governed Admin mutation available from Execute. Send the action once with idempotency_key; Lantide creates the immutable GUI approval request and applies it after approval. Do not call request_gui_review or retry after approval.

**admin（搜尋能力）**：MCP mode: admin. Side effect: admin_write. Availability: selected workspace required. Data access: workspace metadata. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 即時契約與版本

- `bash ./lantide.sh describe admin_rename_workspace`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.2` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.2`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
