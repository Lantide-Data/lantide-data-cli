# list_skills

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.3 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.3）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.list_skills` |
| 類別 | 長尾（搜尋 + invoker） |
| 顯示名稱 | List Skills |
| Domain | `skill` |
| 副作用 | `none`（政策類別 `read_only`） |
| 風險 | `low` |
| 需要確認 | 否 |
| 需要核准 | 否 |
| 前置條件 | — |
| 政策 access mode | `observe` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: artifact content. |
| 資料存取 | artifact_content |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 是 — 只有帶 session context 的投影才會出現（session-bound adapter） |
| Tags | skill_catalog_read |
| Aliases | find methodology, methodology catalog, list runtime skills, refresh skill catalog, reload skill catalog, 刷新技能目錄, 刷新技能目录 |
| 對應 Skill | — |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:7957fed3445ff12a371150d335f80eb8e3bcbf7f67e3bcabc01f6eb934a7ccca` |

## 用法

```bash
bash ./lantide.sh call list_skills @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：這個工具不在精簡目錄裡；CLI 以 `capability_id` `lantide.tool.list_skills` 把 `request.json` 當成 `arguments` 交給 `invoke_read_capability`。

## 可用性

| Access mode | Scope | 直接目錄 | 搜尋能力 | CLI 路由 | 未選區時 | Context-gated |
| --- | --- | --- | --- | --- | --- | --- |
| `observe` | `single_workspace` | 否 | 是 | `invoke_read_capability` | `restricted_before_selection` | 是 |
| `observe` | `multi_workspace` | 否 | 是 | `invoke_read_capability` | `restricted_before_selection` | 是 |
| `draft` | `single_workspace` | 否 | 是 | `invoke_read_capability` | `restricted_before_selection` | 是 |
| `execute` | `single_workspace` | 否 | 是 | `invoke_read_capability` | `restricted_before_selection` | 是 |
| `execute` | `multi_workspace` | 否 | 是 | `invoke_read_capability` | `restricted_before_selection` | 是 |
| `admin` | `single_workspace` | 否 | 是 | `invoke_read_capability` | `restricted_before_selection` | 是 |
| `admin` | `multi_workspace` | 否 | 是 | `invoke_read_capability` | `restricted_before_selection` | 是 |

## 綁定

- 政策可用性：`bound` — Availability: selected workspace required. Data access: artifact content.
- 搜尋回報的未選區狀態 `restricted_before_selection`：observe/single_workspace、observe/multi_workspace、draft/single_workspace、execute/single_workspace、execute/multi_workspace、admin/single_workspace、admin/multi_workspace
- 選區後搜尋一律回報 `selected_workspace`；`binding_is_not_approval` 為 `true`，搜尋不會解鎖工具。
- 未選區限制：Only workspace-portability Skill reads and import_new invocations are supported, plus issue diagnostics export on All workspaces Admin connections.
- 沒有已保存的工作也能呼叫：是（CLI `SKILLS`）。
- 跨工作區快照讀取：不行（`bound_only`）。

## 請求 schema

`request.json` 的欄位契約；已扣除 CLI 代管的 `owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source`。

### 變體 1：搜尋能力 — observe、draft、execute、admin；single_workspace、multi_workspace

```json
{
  "type": "object",
  "properties": {
    "refresh_catalog": {
      "type": "boolean",
      "default": false,
      "description": "Rediscover eligible skill metadata, keeping only unchanged loaded receipts."
    },
    "reset_loaded": {
      "type": "boolean",
      "default": false,
      "description": "With refresh_catalog=true, clear only this session's loaded skill receipts and byte budget; reload before resource reads."
    }
  }
}
```

暴露 schema digest `sha256:1c73560d4fac9e025704f3dba22da81c5329f0b976a15a5cde7089cc7846f874`；請求 schema digest `sha256:1c73560d4fac9e025704f3dba22da81c5329f0b976a15a5cde7089cc7846f874`。搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

List shared skill metadata and backend read receipts. Set refresh_catalog=true after Skill edits; reset_loaded=true with refresh releases cached instruction receipts/budget. Neither changes work identity, tools or approvals. Unbound lists only workspace-portability. Model context retention is unknown.

### 各模式補充

**observe（搜尋能力）**：MCP mode: observe. Side effect: read_only. Availability: selected workspace required. Data access: artifact content.

**draft（搜尋能力）**：MCP mode: draft. Side effect: read_only. Availability: selected workspace required. Data access: artifact content. Draft outputs are reviewable artifacts only. Do not treat this as formal execution or confirmed analysis. When a draft changes workspace content, hand off to GUI review before relying on it.

**execute（搜尋能力）**：MCP mode: execute. Side effect: read_only. Availability: selected workspace required. Data access: artifact content. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output.

**admin（搜尋能力）**：MCP mode: admin. Side effect: read_only. Availability: selected workspace required. Data access: artifact content. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 即時契約與版本

- `bash ./lantide.sh describe list_skills`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.3` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.3`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
