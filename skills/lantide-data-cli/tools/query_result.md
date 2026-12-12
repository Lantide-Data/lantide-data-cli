# query_result

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.2 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.2）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.query_result` |
| 類別 | 核心（精簡目錄直接呼叫） |
| 顯示名稱 | Query Result |
| Domain | `query` |
| 副作用 | `none`（政策類別 `read_only`） |
| 風險 | `medium` |
| 需要確認 | 否 |
| 需要核准 | 否 |
| 前置條件 | recent_result_or_result_id |
| 政策 access mode | `observe` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: query rows. |
| 資料存取 | query_rows |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 否 — 不帶 session context 也會出現 |
| Tags | result_read, lineage_context |
| Aliases | fetch query result, result rows |
| 對應 Skill | — |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:9cd065fae33c30e36b8bf69cff5e74f62c1760584cdca308f28db14f71a3ea1f` |
| 目錄揭露（`x-lantide`） | `{"availability": "bound", "dataAccess": ["query_rows"], "workspaceReadScope": "bound_only"}` |

## 用法

```bash
bash ./lantide.sh call query_result @request.json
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

- 政策可用性：`bound` — Availability: selected workspace required. Data access: query rows.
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
    "result_id": {
      "type": "string",
      "description": "Result ID from run_query. Omit to read the latest result."
    }
  },
  "required": []
}
```

暴露 schema digest `sha256:a9970d61594d8cf343f32c55af3c0311160713c659e0ce8f4b26572776e1e1d9`、`sha256:0e386f4d0b1aae66e1cb41e8443de89c318fa1945ef146b90448dd387a0978c2`；請求 schema digest `sha256:0e386f4d0b1aae66e1cb41e8443de89c318fa1945ef146b90448dd387a0978c2`。直接目錄另含 `expected_workspace_id`、`owner_key`（CLI 代管，已扣除）；搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Read summary and preview (up to 200 rows) of a stored query result; includes full `sql`. Pass `result_id` from a prior `run_query` (Recent Query Steps, [[QUERY_STEP]], or tool history) to retrieve that step's SQL; omit to read the latest result.

### 各模式補充

**observe**：MCP mode: observe. Side effect: read_only. Availability: selected workspace required. Data access: query rows.

**draft**：MCP mode: draft. Side effect: read_only. Availability: selected workspace required. Data access: query rows. Draft outputs are reviewable artifacts only. Do not treat this as formal execution or confirmed analysis. When a draft changes workspace content, hand off to GUI review before relying on it.

**execute**：MCP mode: execute. Side effect: read_only. Availability: selected workspace required. Data access: query rows. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output.

**admin**：MCP mode: admin. Side effect: read_only. Availability: selected workspace required. Data access: query rows. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 結果契約

A successful request may still be waiting for work or approval. Inspect state; save only when ready. Failures include code and message. Review approval does not imply saved.

輸出 schema（欄位是條件性的）：

```json
{
  "type": "object",
  "properties": {
    "result_id": {
      "type": "string"
    },
    "sql": {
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

輸入範例：無。

適用範圍：Documented fields are conditional; error and pending responses may omit success fields.

## 即時契約與版本

- `bash ./lantide.sh describe query_result`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.2` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.2`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
