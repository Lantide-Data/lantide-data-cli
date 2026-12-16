# admin_preview_additional_folder

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.3 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.3）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.admin_preview_additional_folder` |
| 類別 | 長尾（搜尋 + invoker） |
| 顯示名稱 | Admin Preview Additional Folder |
| Domain | `admin` |
| 副作用 | `none`（政策類別 `admin_preview`） |
| 風險 | `high` |
| 需要確認 | 否 |
| 需要核准 | 否 |
| 前置條件 | alias, directory_path, action |
| 政策 access mode | `admin` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: workspace metadata. |
| 資料存取 | workspace_metadata |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 是 — 只有帶 session context 的投影才會出現（session-bound adapter） |
| Tags | additional_folder, preview_first, workspace_setup |
| Aliases | — |
| 對應 Skill | — |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:15451a26af10b0381ff4bb58e4e8b905124a903bd2b283b77460dcfe1a709348` |

## 用法

```bash
bash ./lantide.sh call admin_preview_additional_folder @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：這個工具不在精簡目錄裡；CLI 以 `capability_id` `lantide.tool.admin_preview_additional_folder` 把 `request.json` 當成 `arguments` 交給 `invoke_read_capability`。

## 可用性

| Access mode | Scope | 直接目錄 | 搜尋能力 | CLI 路由 | 未選區時 | Context-gated |
| --- | --- | --- | --- | --- | --- | --- |
| `observe` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `observe` | `multi_workspace` | 否 | 否 | 不可用 | — | — |
| `draft` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `execute` | `single_workspace` | 否 | 是 | `invoke_read_capability` | `workspace_selection_required` | 是 |
| `execute` | `multi_workspace` | 否 | 是 | `invoke_read_capability` | `workspace_selection_required` | 是 |
| `admin` | `single_workspace` | 否 | 是 | `invoke_read_capability` | `workspace_selection_required` | 是 |
| `admin` | `multi_workspace` | 否 | 是 | `invoke_read_capability` | `workspace_selection_required` | 是 |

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
    "alias": {
      "type": "string"
    },
    "directory_path": {
      "type": "string",
      "description": "Absolute local directory within the Admin path allowlist."
    },
    "action": {
      "type": "string",
      "enum": [
        "create",
        "rebind"
      ]
    }
  },
  "required": [
    "alias",
    "directory_path",
    "action"
  ],
  "additionalProperties": false
}
```

暴露 schema digest `sha256:89af449626a786eb1693afce323699c7d47e7bc819c59e5c11d1ac4098177b03`；請求 schema digest `sha256:89af449626a786eb1693afce323699c7d47e7bc819c59e5c11d1ac4098177b03`。搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Preview and validate a Pro Additional Folder create or rebind before mutation. Additional Folder is an extra local root with an alias ("alias"."file.csv"), not the workspace initial folder. Create requires an already-bound initial folder; if unbound, use admin_preview_bind_workspace_directory first.

### 各模式補充

**execute（搜尋能力）**：MCP mode: execute. Side effect: admin_preview. Availability: selected workspace required. Data access: workspace metadata. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output.

**admin（搜尋能力）**：MCP mode: admin. Side effect: admin_preview. Availability: selected workspace required. Data access: workspace metadata. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 即時契約與版本

- `bash ./lantide.sh describe admin_preview_additional_folder`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.3` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.3`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
