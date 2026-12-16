# get_html_report_metadata

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.3 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.3）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.get_html_report_metadata` |
| 類別 | 長尾（搜尋 + invoker） |
| 顯示名稱 | Get Html Report Metadata |
| Domain | `html` |
| 副作用 | `none`（政策類別 `read_only`） |
| 風險 | `low` |
| 需要確認 | 否 |
| 需要核准 | 否 |
| 前置條件 | project_id, file_name |
| 政策 access mode | `observe` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: artifact content. |
| 資料存取 | artifact_content |
| 工作區讀取範圍 | `cross_workspace_snapshot` |
| Context-gated | 是 — 只有帶 session context 的投影才會出現（session-bound adapter） |
| Tags | html_artifact_metadata |
| Aliases | — |
| 對應 Skill | — |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:e462323e0fb57cc326ade94ec9dde700dbfd2df1d1d0c6dc3984ab878b49af31` |

## 用法

```bash
bash ./lantide.sh call get_html_report_metadata @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：這個工具不在精簡目錄裡；CLI 以 `capability_id` `lantide.tool.get_html_report_metadata` 把 `request.json` 當成 `arguments` 交給 `invoke_read_capability`。

跨工作區快照讀取（只走 `invoke_read_capability`；需要已保存的工作，且目標必須是另一個工作區）：

```bash
bash ./lantide.sh call get_html_report_metadata @request.json --in TARGET_WORKSPACE_ID [--snapshot SNAPSHOT_ID] [--source-workspace-id SOURCE_WORKSPACE_ID]
```

## 可用性

| Access mode | Scope | 直接目錄 | 搜尋能力 | CLI 路由 | 未選區時 | Context-gated |
| --- | --- | --- | --- | --- | --- | --- |
| `observe` | `single_workspace` | 否 | 是 | `invoke_read_capability` | `workspace_selection_required` | 是 |
| `observe` | `multi_workspace` | 否 | 是 | `invoke_read_capability` | `workspace_selection_required` | 是 |
| `draft` | `single_workspace` | 否 | 是 | `invoke_read_capability` | `workspace_selection_required` | 是 |
| `execute` | `single_workspace` | 否 | 是 | `invoke_read_capability` | `workspace_selection_required` | 是 |
| `execute` | `multi_workspace` | 否 | 是 | `invoke_read_capability` | `workspace_selection_required` | 是 |
| `admin` | `single_workspace` | 否 | 是 | `invoke_read_capability` | `workspace_selection_required` | 是 |
| `admin` | `multi_workspace` | 否 | 是 | `invoke_read_capability` | `workspace_selection_required` | 是 |

## 綁定

- 政策可用性：`bound` — Availability: selected workspace required. Data access: artifact content.
- 搜尋回報的未選區狀態 `workspace_selection_required`：observe/single_workspace、observe/multi_workspace、draft/single_workspace、execute/single_workspace、execute/multi_workspace、admin/single_workspace、admin/multi_workspace
- 選區後搜尋一律回報 `selected_workspace`；`binding_is_not_approval` 為 `true`，搜尋不會解鎖工具。
- 沒有已保存的工作也能呼叫：否；CLI 會回 `CLI_WORK_MISSING`，先 `bind` 或 `resume`。
- 跨工作區快照讀取：可以（`workspace_read_scope=cross_workspace_snapshot`），用 `--in`；不切區，也不改變寫入端。

## 請求 schema

`request.json` 的欄位契約；已扣除 CLI 代管的 `owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source`。

### 變體 1：搜尋能力 — observe、draft、execute、admin；single_workspace、multi_workspace

```json
{
  "type": "object",
  "properties": {
    "project_id": {
      "type": "string"
    },
    "file_name": {
      "type": "string",
      "description": "Existing HTML report reference: canonical source report name (e.g. '18_report.md'), matching HTML artifact name (e.g. '18_report.html'), stem (e.g. '18_report'), or user display alias. The response uses the canonical .md report name. Call list_project_files when unsure."
    }
  },
  "required": [
    "project_id",
    "file_name"
  ]
}
```

暴露 schema digest `sha256:1e368e023c99e607364b840cb7932fd517dd2a61e8ee9cd4e1fb7ac19b0492e3`；請求 schema digest `sha256:1e368e023c99e607364b840cb7932fd517dd2a61e8ee9cd4e1fb7ac19b0492e3`。搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Inspect one existing Lantide HTML report before deciding whether a user request is a scoped HTML edit or a full regenerate. Returns managed/contract status and stored canonical configuration when available; it never exposes a filesystem path. If the user says only 'change the report' and the target report or Markdown-vs-HTML surface is not clear from context, ask the user before calling any write tool.

### 各模式補充

**observe（搜尋能力）**：MCP mode: observe. Side effect: read_only. Availability: selected workspace required. Data access: artifact content.

**draft（搜尋能力）**：MCP mode: draft. Side effect: read_only. Availability: selected workspace required. Data access: artifact content. Draft outputs are reviewable artifacts only. Do not treat this as formal execution or confirmed analysis. When a draft changes workspace content, hand off to GUI review before relying on it.

**execute（搜尋能力）**：MCP mode: execute. Side effect: read_only. Availability: selected workspace required. Data access: artifact content. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output.

**admin（搜尋能力）**：MCP mode: admin. Side effect: read_only. Availability: selected workspace required. Data access: artifact content. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 即時契約與版本

- `bash ./lantide.sh describe get_html_report_metadata`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.3` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.3`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
