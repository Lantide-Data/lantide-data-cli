# mcp_promote_source_to_global

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.2 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.2）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.mcp_promote_source_to_global` |
| 類別 | 長尾（搜尋 + invoker） |
| 顯示名稱 | Mcp Promote Source To Global |
| Domain | `mcp_source` |
| 副作用 | `admin`（政策類別 `mcp_client_write`） |
| 風險 | `high` |
| 需要確認 | 否 |
| 需要核准 | 否 |
| 前置條件 | alias |
| 政策 access mode | `admin` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: external source. |
| 資料存取 | external_source |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 是 — 只有帶 session context 的投影才會出現（session-bound adapter） |
| Tags | mcp_source_control, global_source_registry, onboarding |
| Aliases | — |
| 對應 Skill | — |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:36d54d3bdf3a2ebd1734c8270415ac0b66be3830fd909bae0696b596ec6465c7` |

## 用法

```bash
bash ./lantide.sh call mcp_promote_source_to_global @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：這個工具不在精簡目錄裡；CLI 以 `capability_id` `lantide.tool.mcp_promote_source_to_global` 把 `request.json` 當成 `arguments` 交給 `invoke_write_capability`。

## 可用性

| Access mode | Scope | 直接目錄 | 搜尋能力 | CLI 路由 | 未選區時 | Context-gated |
| --- | --- | --- | --- | --- | --- | --- |
| `observe` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `observe` | `multi_workspace` | 否 | 否 | 不可用 | — | — |
| `draft` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `execute` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `execute` | `multi_workspace` | 否 | 否 | 不可用 | — | — |
| `admin` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `admin` | `multi_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 是 |

## 綁定

- 政策可用性：`bound` — Availability: selected workspace required. Data access: external source.
- 搜尋回報的未選區狀態 `workspace_selection_required`：admin/multi_workspace
- 選區後搜尋一律回報 `selected_workspace`；`binding_is_not_approval` 為 `true`，搜尋不會解鎖工具。
- 沒有已保存的工作也能呼叫：否；CLI 會回 `CLI_WORK_MISSING`，先 `bind` 或 `resume`。
- 跨工作區快照讀取：不行（`bound_only`）。

## 請求 schema

`request.json` 的欄位契約；已扣除 CLI 代管的 `owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source`。

### 變體 1：搜尋能力 — admin；multi_workspace

```json
{
  "type": "object",
  "properties": {
    "alias": {
      "type": "string",
      "minLength": 1
    }
  },
  "required": [
    "alias"
  ],
  "additionalProperties": false
}
```

暴露 schema digest `sha256:2d96649b218f28eb93ccfdc984589be53b284818db72c33ae302385b4faf7c93`；請求 schema digest `sha256:2d96649b218f28eb93ccfdc984589be53b284818db72c33ae302385b4faf7c93`。搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Promote a saved MCP source from the bound workspace into Global and inject it into all workspaces. Existing same-name configurations are skipped, not overwritten. New workspaces inherit the template. No confirmation, connection or data materialization is performed. Inspect per-workspace results.

MCP mode: admin. Side effect: mcp_client_write. Availability: selected workspace required. Data access: external source. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 結果契約

A successful request may still be waiting for work or approval. Inspect state; save only when ready. Failures include code and message. Review approval does not imply saved.

輸出 schema（欄位是條件性的）：

```json
{
  "type": "object",
  "properties": {
    "alias": {
      "type": "string"
    },
    "template_action": {
      "type": "string"
    },
    "distributed": {
      "type": "boolean"
    },
    "results": {
      "type": "array"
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

輸入範例：無。

適用範圍：Documented fields are conditional; error and pending responses may omit success fields.

## 即時契約與版本

- `bash ./lantide.sh describe mcp_promote_source_to_global`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.2` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.2`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
