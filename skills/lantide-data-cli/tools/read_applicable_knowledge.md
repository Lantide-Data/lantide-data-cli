# read_applicable_knowledge

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.2 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.2）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.read_applicable_knowledge` |
| 類別 | 核心（精簡目錄直接呼叫） |
| 顯示名稱 | Read Applicable Knowledge |
| Domain | `artifact` |
| 副作用 | `none`（政策類別 `read_only`） |
| 風險 | `low` |
| 需要確認 | 否 |
| 需要核准 | 否 |
| 前置條件 | scope |
| 政策 access mode | `observe` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: user knowledge, project knowledge. |
| 資料存取 | user_knowledge, project_knowledge |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 是 — 只有帶 session context 的投影才會出現（session-bound adapter） |
| Tags | knowledge_read, analysis_context |
| Aliases | — |
| 對應 Skill | — |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:db0ec12ef2901216d073952f056a792a02ade162bf1d07b252117582e9805531` |
| 目錄揭露（`x-lantide`） | `{"availability": "bound", "dataAccess": ["user_knowledge", "project_knowledge"], "workspaceReadScope": "bound_only"}` |

## 用法

```bash
bash ./lantide.sh call read_applicable_knowledge @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：精簡目錄有這個工具時，CLI 直接呼叫它；各模式是否可用見下表。

## 可用性

| Access mode | Scope | 直接目錄 | 搜尋能力 | CLI 路由 | 未選區時 | Context-gated |
| --- | --- | --- | --- | --- | --- | --- |
| `observe` | `single_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 是 |
| `observe` | `multi_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 是 |
| `draft` | `single_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 是 |
| `execute` | `single_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 是 |
| `execute` | `multi_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 是 |
| `admin` | `single_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 是 |
| `admin` | `multi_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 是 |

## 綁定

- 政策可用性：`bound` — Availability: selected workspace required. Data access: user knowledge, project knowledge.
- 搜尋回報的未選區狀態 `workspace_selection_required`：observe/single_workspace、observe/multi_workspace、draft/single_workspace、execute/single_workspace、execute/multi_workspace、admin/single_workspace、admin/multi_workspace
- 選區後搜尋一律回報 `selected_workspace`；`binding_is_not_approval` 為 `true`，搜尋不會解鎖工具。
- 沒有已保存的工作也能呼叫：否；CLI 會回 `CLI_WORK_MISSING`，先 `bind` 或 `resume`。
- 跨工作區快照讀取：不行（`bound_only`）。

## 請求 schema

`request.json` 的欄位契約；已扣除 CLI 代管的 `owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source`。

### 變體 1：直接呼叫與搜尋能力 — observe、draft、execute、admin；single_workspace、multi_workspace

```json
{
  "type": "object",
  "properties": {
    "scope": {
      "type": "string",
      "enum": [
        "user",
        "project"
      ]
    },
    "catalogs": {
      "type": "array",
      "items": {
        "type": "string"
      },
      "description": "Optional exact catalog parent labels to expand."
    }
  },
  "required": [
    "scope"
  ],
  "additionalProperties": false
}
```

暴露 schema digest `sha256:187b803d559975355fb3a3f9ef6530cd3811aab66cf83856f591ea0f88bef02e`、`sha256:8545766ec2f49abd2d7a065a497ebb36b69217f5828eb2ef1f928fcea138ac8d`；請求 schema digest `sha256:8545766ec2f49abd2d7a065a497ebb36b69217f5828eb2ef1f928fcea138ac8d`。直接目錄另含 `expected_workspace_id`、`owner_key`（CLI 代管，已扣除）；搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Read approved User Knowledge or the currently focused Project Knowledge for analysis context. No knowledge content is returned until this tool is called. Project scope never accepts an arbitrary project id. In catalog layout, call again with exact parent labels from the index.

### 各模式補充

**observe**：MCP mode: observe. Side effect: read_only. Availability: selected workspace required. Data access: user knowledge, project knowledge.

**draft**：MCP mode: draft. Side effect: read_only. Availability: selected workspace required. Data access: user knowledge, project knowledge. Draft outputs are reviewable artifacts only. Do not treat this as formal execution or confirmed analysis. When a draft changes workspace content, hand off to GUI review before relying on it.

**execute**：MCP mode: execute. Side effect: read_only. Availability: selected workspace required. Data access: user knowledge, project knowledge. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output.

**admin**：MCP mode: admin. Side effect: read_only. Availability: selected workspace required. Data access: user knowledge, project knowledge. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 即時契約與版本

- `bash ./lantide.sh describe read_applicable_knowledge`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.2` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.2`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
