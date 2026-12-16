# save_staged_result_export

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.3 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.3）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.save_staged_result_export` |
| 類別 | 長尾（搜尋 + invoker） |
| 顯示名稱 | Save Staged Result Export |
| Domain | `export` |
| 副作用 | `admin`（政策類別 `admin_write`） |
| 風險 | `high` |
| 需要確認 | 是 |
| 需要核准 | 是 |
| 前置條件 | export_id |
| 政策 access mode | `admin` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: query rows. |
| 資料存取 | query_rows |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 是 — 只有帶 session context 的投影才會出現（session-bound adapter） |
| Tags | result_delivery, local_file_write, immutable_destination |
| Aliases | — |
| 對應 Skill | — |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:d6a8c75230a99d249a2bf40e13f4ff01872493ca5889733f9ec377f83b8b4a5e` |

## 用法

```bash
bash ./lantide.sh call save_staged_result_export @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：這個工具不在精簡目錄裡；CLI 以 `capability_id` `lantide.tool.save_staged_result_export` 把 `request.json` 當成 `arguments` 交給 `invoke_write_capability`。

## 可用性

| Access mode | Scope | 直接目錄 | 搜尋能力 | CLI 路由 | 未選區時 | Context-gated |
| --- | --- | --- | --- | --- | --- | --- |
| `observe` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `observe` | `multi_workspace` | 否 | 否 | 不可用 | — | — |
| `draft` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `execute` | `single_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 是 |
| `execute` | `multi_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 是 |
| `admin` | `single_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 是 |
| `admin` | `multi_workspace` | 否 | 是 | `invoke_write_capability` | `workspace_selection_required` | 是 |

## 綁定

- 政策可用性：`bound` — Availability: selected workspace required. Data access: query rows.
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
    "export_id": {
      "type": "string"
    },
    "idempotency_key": {
      "type": "string",
      "description": "Required in Execute mode; reuse only for the exact save."
    }
  },
  "required": [
    "export_id"
  ],
  "additionalProperties": false
}
```

暴露 schema digest `sha256:d4cf78f41f2ee2279221aa3b62a9d00db1c7be4293320ceb7eddb91f65473af0`；請求 schema digest `sha256:d4cf78f41f2ee2279221aa3b62a9d00db1c7be4293320ceb7eddb91f65473af0`。搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Save a ready managed export to its immutable staged destination. It never accepts another path. In Execute mode this creates one GUI Admin approval and Lantide applies the stored save after approval. In Admin mode it writes directly under high-trust delegation after the agent has confirmed the user's intent in the external conversation.

### 各模式補充

**execute（搜尋能力）**：MCP mode: execute. Side effect: admin_write. Availability: selected workspace required. Data access: query rows. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output. This tool may require an explicit execute approval acknowledgment before it runs.

**admin（搜尋能力）**：MCP mode: admin. Side effect: admin_write. Availability: selected workspace required. Data access: query rows. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 結果契約

A successful request may still be waiting for work or approval. Inspect state; save only when ready. Failures include code and message. Review approval does not imply saved.

輸出 schema（欄位是條件性的）：

```json
{
  "type": "object",
  "properties": {
    "export_id": {
      "type": "string"
    },
    "state": {
      "type": "string"
    },
    "retry_blocked": {
      "type": "boolean"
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

- `bash ./lantide.sh describe save_staged_result_export`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.3` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.3`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
