# invoke_write_capability

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.3 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.3）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.invoke_write_capability` |
| 類別 | Meta（搜尋與 invoker） |
| 顯示名稱 | Invoke Write Capability |
| Domain | `artifact` |
| 副作用 | `workspace_write`（政策類別 `capability_write`） |
| 風險 | `high` |
| 需要確認 | 否 |
| 需要核准 | 否 |
| 前置條件 | capability_id, arguments |
| 政策 access mode | `observe` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: workspace metadata, schema metadata, query rows, artifact content, user knowledge, project knowledge, external source. |
| 資料存取 | workspace_metadata, schema_metadata, query_rows, artifact_content, user_knowledge, project_knowledge, external_source |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 不適用 — 不屬於 `get_callable_tools`（目錄／meta 投影） |
| Tags | capability_invocation, external_mcp_surface |
| Aliases | — |
| 對應 Skill | — |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:f46e92a25fe4631c4def3437cf47fb00d44a3aa447f69be069fa5e4666910968` |
| 目錄揭露（`x-lantide`） | `{"availability": "bound", "dataAccess": ["workspace_metadata", "schema_metadata", "query_rows", "artifact_content", "user_knowledge", "project_knowledge", "external_source"], "workspaceReadScope": "bound_only"}` |

## 用法

CLI 會拒絕直接呼叫這個 invoker（`CLI_USAGE`），並在呼叫目標工具時自己選用它：

```bash
# 被拒絕：bash ./lantide.sh call invoke_write_capability @request.json
bash ./lantide.sh call TARGET_TOOL @request.json
```

CLI 把 `request.json` 當成 `arguments`，外層帶 `capability_id`、`owner_key`、`expected_workspace_id`。

## 可用性

| Access mode | Scope | 直接目錄 | 搜尋能力 | CLI 路由 | 未選區時 | Context-gated |
| --- | --- | --- | --- | --- | --- | --- |
| `observe` | `single_workspace` | 是 | 否 | CLI 內部路由 | — | — |
| `observe` | `multi_workspace` | 是 | 否 | CLI 內部路由 | — | — |
| `draft` | `single_workspace` | 是 | 否 | CLI 內部路由 | — | — |
| `execute` | `single_workspace` | 是 | 否 | CLI 內部路由 | — | — |
| `execute` | `multi_workspace` | 是 | 否 | CLI 內部路由 | — | — |
| `admin` | `single_workspace` | 是 | 否 | CLI 內部路由 | — | — |
| `admin` | `multi_workspace` | 是 | 否 | CLI 內部路由 | — | — |

## 綁定

- 政策可用性：`bound` — Availability: selected workspace required. Data access: workspace metadata, schema metadata, query rows, artifact content, user knowledge, project knowledge, external source.
- 這個名稱不是 capability，搜尋不會回報它。
- 沒有已保存的工作也能呼叫：不適用；CLI 不接受直接呼叫這個 invoker。
- 跨工作區快照讀取：拒絕（`CROSS_WORKSPACE_READ_FORBIDDEN`）。

## 請求 schema

`request.json` 的欄位契約；已扣除 CLI 代管的 `owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source`。

### 變體 1：直接呼叫 — observe、draft、execute、admin；single_workspace、multi_workspace

```json
{
  "type": "object",
  "properties": {
    "capability_id": {
      "type": "string",
      "pattern": "^lantide\\.tool\\.[a-z0-9_]+$"
    },
    "descriptor_digest": {
      "type": "string",
      "deprecated": true,
      "description": "Legacy client compatibility only. Optional and ignored; omit it in new calls."
    },
    "arguments": {
      "type": "object",
      "description": "Arguments validated and executed as the original typed tool input."
    }
  },
  "required": [
    "capability_id",
    "arguments"
  ],
  "additionalProperties": false
}
```

暴露 schema digest `sha256:6dbd7ca441da5c18679bae0dff963b9abd20a69bd9309affb9837588a97873bd`；請求 schema digest `sha256:25e9099fa9e9119b0bda99617894f65f1b13ffddd3d5afc4a0c4206cfcbaf3c6`。直接目錄另含 `expected_workspace_id`、`owner_key`（CLI 代管，已扣除）。

## 說明

Invoke one searched non-read Lantide capability. This wrapper is conservatively write/destructive; the original capability policy, confirmation, and validation still apply.

## 標註

本頁的綁定／探索 meta 工具標註。伺服器目錄不會送出 MCP `annotations`；`readOnlyHint`／`destructiveHint` 由投影的 `safety` 推導，其餘來自目錄 schema、政策與後端綁定常數。

| 標註 | 值 | 來源 |
| --- | --- | --- |
| `readOnlyHint` | false | 投影 `ToolDefinition.safety=destructive` |
| `destructiveHint` | true | 投影 `ToolDefinition.safety=destructive` |
| `binding.owner_key` | 暴露（選填） | 目錄 `inputSchema.properties` |
| `binding.expected_workspace_id` | 暴露 | 目錄 `inputSchema.properties` |
| `binding.availability` | `bound` | `ToolPolicy.availability` |
| `cli.route` | CLI 內部路由 | CLI 路由規則 |
| `binding.outer_fields` | `owner_key`、`expected_workspace_id` | CLI `FIELDS`；放在 invoker 外層 |
| `binding.unbound_targets` | `apply_workspace_import`、`cancel_workspace_import`、`get_workspace_import`、`plan_workspace_import`、`prepare_workspace_import` | `UNBOUND_NEW_IMPORT_TOOLS`（新工作區匯入） |
| `binding.unbound_skill_reads` | `list_skills`、`load_skill`、`read_skill_resource`（只限 `lantide:workspace-portability`） | `UNBOUND_CAPABILITY_TOOLS`、`UNBOUND_SKILL_ID` |
| `binding.refused_targets` | bootstrap：`create_workspace_and_select`、`get_workspace_overview`、`list_available_workspaces`、`list_workspace_projects`、`select_workspace`（`CAPABILITY_DIRECT_CALL_REQUIRED`）；meta：`invoke_read_capability`、`invoke_write_capability`、`search_capabilities`（`CAPABILITY_RECURSION_DENIED`） | `BOOTSTRAP_MODES`、`META_TOOL_NAMES` |
| `binding.side_effect_rule` | 只接受非讀取能力 | 否則 `CAPABILITY_SIDE_EFFECT_MISMATCH` |
| `binding.cross_workspace` | 拒絕（`CROSS_WORKSPACE_READ_FORBIDDEN`） | `build_capability_invoker_tool` |
| `cli.direct_call` | 拒絕（`CLI_USAGE`） | CLI `INVOKERS` |

## 即時契約與版本

- `bash ./lantide.sh describe invoke_write_capability`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.3` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.3`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
