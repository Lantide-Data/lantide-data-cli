# show_tables

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.3 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.3）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.show_tables` |
| 類別 | 核心（精簡目錄直接呼叫） |
| 顯示名稱 | Show Tables |
| Domain | `query` |
| 副作用 | `none`（政策類別 `read_only`） |
| 風險 | `low` |
| 需要確認 | 否 |
| 需要核准 | 否 |
| 前置條件 | — |
| 政策 access mode | `observe` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: schema metadata. |
| 資料存取 | schema_metadata |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 否 — 不帶 session context 也會出現 |
| Tags | schema_discovery, data_source_inventory |
| Aliases | discover tables, table inventory |
| 對應 Skill | lantide:data-preparation |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:8bff17cee993aff69b6a19a21d7248ba48414896ea2cfdf5b62eb3e0ee299040` |
| 目錄揭露（`x-lantide`） | `{"availability": "bound", "dataAccess": ["schema_metadata"], "workspaceReadScope": "bound_only"}` |

## 用法

```bash
bash ./lantide.sh call show_tables @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：精簡目錄有這個工具時，CLI 直接呼叫它；各模式是否可用見下表。

## 可用性

| Access mode | Scope | 直接目錄 | 搜尋能力 | CLI 路由 | 未選區時 | Context-gated |
| --- | --- | --- | --- | --- | --- | --- |
| `observe` | `single_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 否 |
| `observe` | `multi_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 否 |
| `draft` | `single_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 否 |
| `execute` | `single_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 否 |
| `execute` | `multi_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 否 |
| `admin` | `single_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 否 |
| `admin` | `multi_workspace` | 是 | 是 | `direct`（直接呼叫） | `workspace_selection_required` | 否 |

## 綁定

- 政策可用性：`bound` — Availability: selected workspace required. Data access: schema metadata.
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
    "source_kind": {
      "type": "string",
      "enum": [
        "initial_folder",
        "folder",
        "cloud_folder",
        "cache",
        "external_db",
        "mcp"
      ],
      "description": "Optional sidebar scope. Omit to list the whole workspace."
    },
    "alias": {
      "type": "string",
      "description": "Required for folder, cloud_folder, external_db and mcp."
    },
    "source_id": {
      "type": "string",
      "description": "Folder source identity from the token."
    },
    "connection_id": {
      "type": "string",
      "description": "Optional DB identity check; never a SQL name."
    },
    "binding": {
      "type": "string",
      "description": "Required saved location from a folder token; compared with current binding, never used as a scan path."
    },
    "limit": {
      "type": "integer",
      "minimum": 1,
      "description": "Optional hard cap on returned tables. Omit to auto-fit the byte budget; only oversized listings are truncated."
    },
    "cursor": {
      "type": "string",
      "description": "Opaque offset from a previous truncated response's next_cursor."
    }
  },
  "required": []
}
```

暴露 schema digest `sha256:b7d9127e7af367288418ce1032f2b3a54dccd4e8f6d2736c99a23b0711cdf2ff`、`sha256:7300906bc53ab48a56acd070bc328d0ed6883c00584700c2c24d25e3667fe56e`；請求 schema digest `sha256:7300906bc53ab48a56acd070bc328d0ed6883c00584700c2c24d25e3667fe56e`。直接目錄另含 `expected_workspace_id`、`owner_key`（CLI 代管，已扣除）；搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

List all queryable tables and data sources in the current workspace: data files, cached tables, external DB tables, MCP sources (type=mcp_source), and MCP materialized snapshots (type=mcp_materialized). Pass source_kind and the saved sidebar identity/binding fields to inspect only that source. Oversized listings are truncated with next_cursor and by_source.

### 各模式補充

**observe**：MCP mode: observe. Side effect: read_only. Availability: selected workspace required. Data access: schema metadata.

**draft**：MCP mode: draft. Side effect: read_only. Availability: selected workspace required. Data access: schema metadata. Draft outputs are reviewable artifacts only. Do not treat this as formal execution or confirmed analysis. When a draft changes workspace content, hand off to GUI review before relying on it.

**execute**：MCP mode: execute. Side effect: read_only. Availability: selected workspace required. Data access: schema metadata. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output.

**admin**：MCP mode: admin. Side effect: read_only. Availability: selected workspace required. Data access: schema metadata. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 結果契約

A successful request may still be waiting for work or approval. Inspect state; save only when ready. Failures include code and message. Review approval does not imply saved.

輸出 schema（欄位是條件性的）：

```json
{
  "type": "object",
  "properties": {
    "tables": {
      "type": "array"
    },
    "truncated": {
      "type": "boolean"
    },
    "next_cursor": {
      "type": "string"
    },
    "status": {
      "type": "string"
    },
    "code": {
      "type": "string"
    },
    "message": {
      "type": "string"
    }
  }
}
```

輸入範例：

```json
[
  {
    "limit": 10
  }
]
```

適用範圍：Documented fields are conditional; error and pending responses may omit success fields.

## 即時契約與版本

- `bash ./lantide.sh describe show_tables`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.3` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.3`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
