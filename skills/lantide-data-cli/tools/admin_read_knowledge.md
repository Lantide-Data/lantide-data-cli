# admin_read_knowledge

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.2 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.2）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.admin_read_knowledge` |
| 類別 | 長尾（搜尋 + invoker） |
| 顯示名稱 | Admin Read Knowledge |
| Domain | `admin` |
| 副作用 | `none`（政策類別 `admin_read`） |
| 風險 | `low` |
| 需要確認 | 否 |
| 需要核准 | 否 |
| 前置條件 | scope |
| 政策 access mode | `admin` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: user knowledge, project knowledge. |
| 資料存取 | user_knowledge, project_knowledge |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 是 — 只有帶 session context 的投影才會出現（session-bound adapter） |
| Tags | knowledge_read, workspace_governance |
| Aliases | — |
| 對應 Skill | — |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:1138b6e8cf17b29e51bbdb0bb4c5f63826d553fd4780aabb1d50e703fc6636f9` |

## 用法

```bash
bash ./lantide.sh call admin_read_knowledge @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：這個工具不在精簡目錄裡；CLI 以 `capability_id` `lantide.tool.admin_read_knowledge` 把 `request.json` 當成 `arguments` 交給 `invoke_read_capability`。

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

- 政策可用性：`bound` — Availability: selected workspace required. Data access: user knowledge, project knowledge.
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
    "scope": {
      "type": "string",
      "enum": [
        "user",
        "project"
      ],
      "description": "user is global across all workspaces; project belongs to a project in the current workspace. Use project for workspace notes."
    },
    "target_ref": {
      "type": "string",
      "description": "Required project_id for project scope; omit for user scope."
    }
  },
  "required": [
    "scope"
  ],
  "additionalProperties": false
}
```

暴露 schema digest `sha256:782055c99c2b68ea622c6c0c1fb3319d3d6ba5c27e7884843d8338893781c3b5`；請求 schema digest `sha256:782055c99c2b68ea622c6c0c1fb3319d3d6ba5c27e7884843d8338893781c3b5`。搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Read global user knowledge or workspace-specific project knowledge before proposing a patch. The response includes content_hash and format_contract; use the returned content as the replacement template and follow its Reorganize-compatible header, Rules/Info, and flat-or-catalog bullet layout.

### 各模式補充

**execute（搜尋能力）**：MCP mode: execute. Side effect: admin_read. Availability: selected workspace required. Data access: user knowledge, project knowledge. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output.

**admin（搜尋能力）**：MCP mode: admin. Side effect: admin_read. Availability: selected workspace required. Data access: user knowledge, project knowledge. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 即時契約與版本

- `bash ./lantide.sh describe admin_read_knowledge`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.2` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.2`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
