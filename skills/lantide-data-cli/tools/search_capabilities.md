# search_capabilities

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.3 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.3）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.search_capabilities` |
| 類別 | Meta（搜尋與 invoker） |
| 顯示名稱 | Search Capabilities |
| Domain | `artifact` |
| 副作用 | `none`（政策類別 `read_only`） |
| 風險 | `low` |
| 需要確認 | 否 |
| 需要核准 | 否 |
| 前置條件 | query |
| 政策 access mode | `observe` |
| 可用性 | `unbound` — Availability: available before workspace selection. Data access: none. |
| 資料存取 | none |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 不適用 — 不屬於 `get_callable_tools`（目錄／meta 投影） |
| Tags | capability_discovery, external_mcp_surface |
| Aliases | — |
| 對應 Skill | — |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:de837ed1a06c7bce55ecac87c9c1a7e60d3aca854d237d8331d36b741bcc470e` |
| 目錄揭露（`x-lantide`） | `{"availability": "unbound", "dataAccess": ["none"], "workspaceReadScope": "bound_only"}` |

## 用法

```bash
bash ./lantide.sh call search_capabilities @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：精簡目錄裡的直接工具；未綁定時也能呼叫，搜尋不會執行任何能力。

## 可用性

| Access mode | Scope | 直接目錄 | 搜尋能力 | CLI 路由 | 未選區時 | Context-gated |
| --- | --- | --- | --- | --- | --- | --- |
| `observe` | `single_workspace` | 是 | 否 | `direct`（直接呼叫） | — | — |
| `observe` | `multi_workspace` | 是 | 否 | `direct`（直接呼叫） | — | — |
| `draft` | `single_workspace` | 是 | 否 | `direct`（直接呼叫） | — | — |
| `execute` | `single_workspace` | 是 | 否 | `direct`（直接呼叫） | — | — |
| `execute` | `multi_workspace` | 是 | 否 | `direct`（直接呼叫） | — | — |
| `admin` | `single_workspace` | 是 | 否 | `direct`（直接呼叫） | — | — |
| `admin` | `multi_workspace` | 是 | 否 | `direct`（直接呼叫） | — | — |

## 綁定

- 政策可用性：`unbound` — Availability: available before workspace selection. Data access: none.
- 這個名稱不是 capability，搜尋不會回報它。
- 沒有已保存的工作也能呼叫：是（CLI `DISCOVERY`）。
- 跨工作區快照讀取：不行（`bound_only`）。

## 請求 schema

`request.json` 的欄位契約；已扣除 CLI 代管的 `owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source`。

### 變體 1：直接呼叫 — observe、draft、execute、admin；single_workspace、multi_workspace

```json
{
  "type": "object",
  "properties": {
    "include_contract": {
      "type": "boolean",
      "default": false,
      "description": "Include documented output fields and next-step guidance for high-frequency tools."
    },
    "query": {
      "type": "string",
      "minLength": 1,
      "description": "Describe the Lantide action or exact tool name to find."
    },
    "domain": {
      "type": "string",
      "enum": [
        "workspace",
        "project",
        "query",
        "statistics",
        "plan",
        "report",
        "html",
        "skill",
        "reference",
        "mcp_source",
        "export",
        "governance",
        "admin",
        "artifact"
      ],
      "description": "Optional single exact domain. Omit when uncertain; multi-step workflows must search each action separately."
    },
    "side_effect": {
      "type": "string",
      "enum": [
        "any",
        "none",
        "workspace_write",
        "external_write",
        "admin"
      ],
      "default": "any",
      "description": "Filter the target capability's effect class, not the search operation. Searching is always read-only; keep any to discover both read and write capabilities."
    },
    "limit": {
      "type": "integer",
      "minimum": 1,
      "maximum": 10,
      "default": 5
    }
  },
  "required": [
    "query"
  ],
  "additionalProperties": false
}
```

暴露 schema digest `sha256:e58ad018f9e27d6b2cfd7b2ea374175adbbac362dba39cdf9624dd0b54dfaa57`；請求 schema digest `sha256:aaf98c1d03ef33afefb6cf428b1851064136ef9dc5b609dbf1b7ed45d62bc2ee`。直接目錄另含 `owner_key`（CLI 代管，已扣除）。

## 說明

Search the complete Lantide capability catalog for this connection. Use one concise English or Chinese action-plus-object query for one action at a time. Searching never executes a capability; leave side_effect as any unless you specifically need to filter the target capability by its effect class. Domain is an optional single-category filter, not a tool activation mechanism; omit it when uncertain. If a filtered search returns no result, retry once without domain using a more specific query. Returns at most ten policy-filtered descriptors with binding prerequisites; matching builtin/shared managed methodology may appear under skills (load_skill only, never invoke_read/write). It never executes a capability.

## 標註

本頁的綁定／探索 meta 工具標註。伺服器目錄不會送出 MCP `annotations`；`readOnlyHint`／`destructiveHint` 由投影的 `safety` 推導，其餘來自目錄 schema、政策與後端綁定常數。

| 標註 | 值 | 來源 |
| --- | --- | --- |
| `readOnlyHint` | true | 投影 `ToolDefinition.safety=safe` |
| `destructiveHint` | false | 投影 `ToolDefinition.safety=safe` |
| `binding.owner_key` | 暴露（選填） | 目錄 `inputSchema.properties` |
| `binding.expected_workspace_id` | 未暴露 | 目錄 `inputSchema.properties` |
| `binding.availability` | `unbound` | `ToolPolicy.availability` |
| `cli.route` | `direct` | CLI 路由規則 |
| `binding.available_before_selection` | true | 政策 `availability=unbound`、CLI `DISCOVERY` |
| `binding.states` | `available_before_selection`、`restricted_before_selection`、`selected_workspace`、`workspace_selection_required` | 搜尋投影 `binding_state` |
| `binding.is_not_approval` | true | 搜尋投影 `binding_is_not_approval` |
| `binding.unbound_limit` | Only workspace-portability Skill reads and import_new invocations are supported, plus issue diagnostics export on All workspaces Admin connections. | 搜尋投影 `unbound_limit` |
| `binding.note` | Search is available before workspace selection and never executes a capability. Most results still require select_workspace. Desktop issue diagnostics are available unbound to authorized All workspaces Admin connections. A new Workspace import (import_new) can finish while unbound; do not create an empty Workspace first. Only the built-in lantide:workspace-portability skill can be listed or loaded while unbound; other skills require a selected workspace. | `unbound_capability_surface.UNBOUND_SEARCH_BINDING_NOTE` |
| `binding.never_executes` | true | 搜尋只回 descriptor，不執行能力 |

## 即時契約與版本

- `bash ./lantide.sh describe search_capabilities`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.3` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.3`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
