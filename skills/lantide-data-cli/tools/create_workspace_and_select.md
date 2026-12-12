# create_workspace_and_select

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.2 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.2）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.create_workspace_and_select` |
| 類別 | 綁定／探索（僅可直接呼叫） |
| 顯示名稱 | Create Workspace And Select |
| Domain | `workspace` |
| 副作用 | `admin`（政策類別 `admin_write`） |
| 風險 | `high` |
| 需要確認 | 否 |
| 需要核准 | 否 |
| 前置條件 | workspace_name, idempotency_key |
| 政策 access mode | `admin` |
| 可用性 | `unbound` — Availability: available before workspace selection. Data access: workspace metadata, user knowledge, project knowledge. |
| 資料存取 | workspace_metadata, user_knowledge, project_knowledge |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 不適用 — 不屬於 `get_callable_tools`（目錄／meta 投影） |
| Tags | workspace_creation, workspace_selection, multi_workspace_bootstrap |
| Aliases | create workspace and select, 建立工作區, 建立並選取工作區, 创建并选择工作区 |
| 對應 Skill | — |
| 僅可直接呼叫 | 是 |
| Descriptor digest | `sha256:77b55b07ec829109832c5c82d287eb1d5bad67a8c7685d1cb16b6a40228e2861` |
| 目錄揭露（`x-lantide`） | `{"availability": "unbound", "dataAccess": ["workspace_metadata", "user_knowledge", "project_knowledge"], "workspaceReadScope": "bound_only"}` |

## 用法

```bash
bash ./lantide.sh call create_workspace_and_select @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：綁定／探索工具只能直接呼叫，invoker 會回 `CAPABILITY_DIRECT_CALL_REQUIRED`。CLI 自己帶 `idempotency_key`，並拒絕 `request.json` 裡的 `evict_session_ids`、`idempotency_key`（已從請求 schema 扣除）。

## 可用性

| Access mode | Scope | 直接目錄 | 搜尋能力 | CLI 路由 | 未選區時 | Context-gated |
| --- | --- | --- | --- | --- | --- | --- |
| `observe` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `observe` | `multi_workspace` | 否 | 否 | 不可用 | — | — |
| `draft` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `execute` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `execute` | `multi_workspace` | 否 | 否 | 不可用 | — | — |
| `admin` | `single_workspace` | 是 | 否 | `direct`（直接呼叫） | — | — |
| `admin` | `multi_workspace` | 是 | 是 | `direct`（直接呼叫） | `available_before_selection` | — |

## 綁定

- 政策可用性：`unbound` — Availability: available before workspace selection. Data access: workspace metadata, user knowledge, project knowledge.
- 搜尋回報的未選區狀態 `available_before_selection`：admin/multi_workspace
- 選區後搜尋一律回報 `selected_workspace`；`binding_is_not_approval` 為 `true`，搜尋不會解鎖工具。
- 沒有已保存的工作也能呼叫：是（CLI `BOOTSTRAP`（綁定呼叫））。
- 跨工作區快照讀取：不行（`bound_only`）。

## 請求 schema

`request.json` 的欄位契約；已扣除 CLI 代管的 `owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 與 CLI 拒絕的 `evict_session_ids`、`idempotency_key`。

### 變體 1：直接呼叫與搜尋能力 — admin；single_workspace、multi_workspace

```json
{
  "type": "object",
  "properties": {
    "workspace_name": {
      "type": "string"
    },
    "default_folder_path": {
      "type": "string",
      "minLength": 1,
      "description": "Optional absolute path to an existing, readable primary data folder on the Lantide host. Omit to create without a folder. Subject to Admin allowed roots; never creates or deletes the source folder. Include only when the user requests this binding."
    },
    "activate_gui": {
      "type": "boolean",
      "description": "When true (default), activate the Lantide process-wide workspace and GUI focus. Set false only when the user explicitly asks not to change the visible workspace.",
      "default": true
    }
  },
  "required": [
    "workspace_name"
  ]
}
```

暴露 schema digest `sha256:62231f5042a53a7ba62cd4fa25114f102b531381569e8ab6be4aa8af4759a69c`；請求 schema digest `sha256:0623c9ed06809b854417b77c64d2bdefbfbc0bf054ca7aa408223706f3bbc2f9`。直接目錄另含 `expected_workspace_id`、`owner_key`（CLI 代管，已扣除）；直接目錄另含 `idempotency_key`（CLI 拒絕，已扣除）；搜尋能力另含 `expected_workspace_id`、`owner_key`（CLI 代管，已扣除）；搜尋能力另含 `idempotency_key`（CLI 拒絕，已扣除）。

## 說明

Atomically create and bind a new workspace for this Admin session and return bound analysis context. Optionally set default_folder_path to initialize its primary local data folder in the same request; the folder must already exist on the Lantide host and satisfy the Admin path allowlist. This is the data source root, not the workspace storage directory or an Additional Folder. Supported files are indexed and visible in the workspace's Data sidebar. Use show_tables(source_kind=initial_folder) to discover SQL names and run_query to query them when requested. By default activates the Lantide GUI focus (activate_gui=true); pass activate_gui=false only when the user explicitly asks not to change the visible workspace. Catalog stays fixed across binding/switching. Use search/invokers for long-tail tools. Work calls require owner_key.

### 各模式補充

**admin（直接目錄）**：Availability: available before workspace selection. Data access: workspace metadata, user knowledge, project knowledge.

## 即時契約與版本

- `bash ./lantide.sh describe create_workspace_and_select`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.2` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.2`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
