# select_workspace

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.2 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.2）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.select_workspace` |
| 類別 | 綁定／探索（僅可直接呼叫） |
| 顯示名稱 | Select Workspace |
| Domain | `workspace` |
| 副作用 | `external_write`（政策類別 `gui_focus`） |
| 風險 | `low` |
| 需要確認 | 否 |
| 需要核准 | 否 |
| 前置條件 | workspace_id |
| 政策 access mode | `observe` |
| 可用性 | `unbound` — Availability: available before workspace selection. Data access: workspace metadata, user knowledge, project knowledge. |
| 資料存取 | workspace_metadata, user_knowledge, project_knowledge |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 不適用 — 不屬於 `get_callable_tools`（目錄／meta 投影） |
| Tags | workspace_selection, multi_workspace_bootstrap, gui_handoff |
| Aliases | select workspace, bind workspace, 選擇工作區, 选择工作区, 切換工作區, 切换工作区 |
| 對應 Skill | — |
| 僅可直接呼叫 | 是 |
| Descriptor digest | `sha256:af59ed1ba2df509edc860f03f664a425d48cede7c8d37c23f581f4a9c18b30cb` |
| 目錄揭露（`x-lantide`） | `{"availability": "unbound", "dataAccess": ["workspace_metadata", "user_knowledge", "project_knowledge"], "workspaceReadScope": "bound_only"}` |

## 用法

```bash
bash ./lantide.sh call select_workspace @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：綁定／探索工具只能直接呼叫，invoker 會回 `CAPABILITY_DIRECT_CALL_REQUIRED`。CLI 自己帶 `idempotency_key`，並拒絕 `request.json` 裡的 `evict_session_ids`、`idempotency_key`（已從請求 schema 扣除）。

## 可用性

| Access mode | Scope | 直接目錄 | 搜尋能力 | CLI 路由 | 未選區時 | Context-gated |
| --- | --- | --- | --- | --- | --- | --- |
| `observe` | `single_workspace` | 是 | 否 | `direct`（直接呼叫） | — | — |
| `observe` | `multi_workspace` | 是 | 是 | `direct`（直接呼叫） | `available_before_selection` | — |
| `draft` | `single_workspace` | 是 | 否 | `direct`（直接呼叫） | — | — |
| `execute` | `single_workspace` | 是 | 否 | `direct`（直接呼叫） | — | — |
| `execute` | `multi_workspace` | 是 | 是 | `direct`（直接呼叫） | `available_before_selection` | — |
| `admin` | `single_workspace` | 是 | 否 | `direct`（直接呼叫） | — | — |
| `admin` | `multi_workspace` | 是 | 是 | `direct`（直接呼叫） | `available_before_selection` | — |

## 綁定

- 政策可用性：`unbound` — Availability: available before workspace selection. Data access: workspace metadata, user knowledge, project knowledge.
- 搜尋回報的未選區狀態 `available_before_selection`：observe/multi_workspace、execute/multi_workspace、admin/multi_workspace
- 選區後搜尋一律回報 `selected_workspace`；`binding_is_not_approval` 為 `true`，搜尋不會解鎖工具。
- 沒有已保存的工作也能呼叫：是（CLI `BOOTSTRAP`（綁定呼叫））。
- 跨工作區快照讀取：不行（`bound_only`）。

## 請求 schema

`request.json` 的欄位契約；已扣除 CLI 代管的 `owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 與 CLI 拒絕的 `evict_session_ids`、`idempotency_key`。

### 變體 1：直接呼叫與搜尋能力 — observe、draft、execute、admin；single_workspace、multi_workspace

```json
{
  "type": "object",
  "properties": {
    "workspace_id": {
      "type": "string"
    },
    "activate_gui": {
      "type": "boolean",
      "description": "When true (default), activate the Lantide process-wide workspace and GUI focus. Set false only when the user explicitly asks not to change the visible workspace. Ignored for Observe (selection never activates the GUI).",
      "default": true
    }
  },
  "required": [
    "workspace_id"
  ]
}
```

暴露 schema digest `sha256:4cce6676321a5f3b89d9daf7d7e1322243ac1a24eb14f101c51f772e0a235449`；請求 schema digest `sha256:ba88d7f0562ceef6dd906e33de5624950b9df38640609b4cce892bbb28dddf8a`。直接目錄另含 `expected_workspace_id`、`owner_key`（CLI 代管，已扣除）；直接目錄另含 `evict_session_ids`、`idempotency_key`（CLI 拒絕，已扣除）；搜尋能力另含 `expected_workspace_id`、`owner_key`（CLI 代管，已扣除）；搜尋能力另含 `evict_session_ids`、`idempotency_key`（CLI 拒絕，已扣除）。

## 說明

Bind/switch work. Binding returns owner_key; reuse it and assert expected_workspace_id. Plan approvals survive switching. Observe never moves GUI. Other writers require consent.

### 各模式補充

**observe、draft、execute、admin（直接目錄）**：Availability: available before workspace selection. Data access: workspace metadata, user knowledge, project knowledge.

## 即時契約與版本

- `bash ./lantide.sh describe select_workspace`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.2` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.2`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
