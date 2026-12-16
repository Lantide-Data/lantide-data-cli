# export_issue_diagnostics

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.3 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.3）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.export_issue_diagnostics` |
| 類別 | 長尾（搜尋 + invoker） |
| 顯示名稱 | Export Issue Diagnostics |
| Domain | `report` |
| 副作用 | `external_write`（政策類別 `local_diagnostics_file_write`） |
| 風險 | `medium` |
| 需要確認 | 否 |
| 需要核准 | 否 |
| 前置條件 | — |
| 政策 access mode | `admin` |
| 可用性 | `unbound` — Availability: available before workspace selection. Data access: workspace metadata. |
| 資料存取 | workspace_metadata |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 不適用 — 不屬於 `get_callable_tools`（目錄／meta 投影） |
| Tags | desktop_diagnostics, issue_report, local_export |
| Aliases | report issue, diagnostics zip, export diagnostic bundle, 匯出診斷包, 导出诊断包 |
| 對應 Skill | — |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:b4cd78409cb8c56ad6282c137d2131dae3c6a305fa6a0862b9e8e52b4bb27a68` |

## 用法

```bash
bash ./lantide.sh call export_issue_diagnostics @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 不由 CLI 帶入，寫在 `request.json` 一樣會被拒絕。
路由：這個工具不在精簡目錄裡；CLI 以 `capability_id` `lantide.tool.export_issue_diagnostics` 把 `request.json` 當成 `arguments` 交給 `invoke_write_capability`。

應用層能力：不需要 `bind`／`resume`，CLI 不送工作身分，也不讀寫工作狀態；`--work`、`--expect-workspace`、`--in`、`--snapshot`、`--source-workspace-id` 一律拒絕（`CLI_USAGE`）。呼叫前 CLI 以 `search_capabilities` 確認 `invocation=write` 與 `binding_state=available_before_selection`，契約不符就拒絕（`CLI_TOOL_UNAVAILABLE`）。
欄位見下方「請求 schema」；省略時走 schema 的 `default`。範例（各布林開關取預設值）：

```bash
bash ./lantide.sh call export_issue_diagnostics '{"include_frontend_errors":true,"include_backend_log":false,"include_screenshot":false}'
```

## 可用性

| Access mode | Scope | 直接目錄 | 搜尋能力 | CLI 路由 | 未選區時 | Context-gated |
| --- | --- | --- | --- | --- | --- | --- |
| `observe` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `observe` | `multi_workspace` | 否 | 否 | 不可用 | — | — |
| `draft` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `execute` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `execute` | `multi_workspace` | 否 | 否 | 不可用 | — | — |
| `admin` | `single_workspace` | 否 | 否 | 不可用 | — | — |
| `admin` | `multi_workspace` | 否 | 是 | `invoke_write_capability` | `available_before_selection` | — |

## 綁定

- 政策可用性：`unbound` — Availability: available before workspace selection. Data access: workspace metadata.
- 搜尋回報的未選區狀態 `available_before_selection`：admin/multi_workspace
- 選區後搜尋一律回報 `selected_workspace`；`binding_is_not_approval` 為 `true`，搜尋不會解鎖工具。
- 沒有已保存的工作也能呼叫：是（CLI `APP_CAPABILITIES` 應用層能力）。
- 工作區旗標：CLI 拒絕 `--work`、`--expect-workspace`、`--in`、`--snapshot`、`--source-workspace-id`（`CLI_USAGE`）；不送 `owner_key`，不拿工作鎖，不查或修復既有綁定。
- 跨工作區快照讀取：不行（`bound_only`）。

## 請求 schema

`request.json` 的欄位契約；`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 拒絕，不會帶入。

### 變體 1：搜尋能力 — admin；multi_workspace

```json
{
  "type": "object",
  "properties": {
    "include_frontend_errors": {
      "type": "boolean",
      "default": true
    },
    "include_backend_log": {
      "type": "boolean",
      "default": false
    },
    "include_screenshot": {
      "type": "boolean",
      "default": false
    }
  },
  "additionalProperties": false
}
```

暴露 schema digest `sha256:cf08c01a51589b7081d3d4a7f061bb7ee889e30862811c2e9948814c2801e1c2`；請求 schema digest `sha256:cf08c01a51589b7081d3d4a7f061bb7ee889e30862811c2e9948814c2801e1c2`。搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Export a local Help → Report issue diagnostics ZIP without selecting a workspace, opening a form, or uploading. Returns the ZIP path and collection status. Enable the main-window screenshot only when explicitly requested; screenshots are not redacted.

## 結果契約

A successful ZIP can be complete or partial. Inspect items for included, skipped, or unavailable and its reason. Report only the local path and collection status; do not upload or share automatically. Do not retry automatically if the desktop result is unknown.

輸出 schema（欄位是條件性的）：

```json
{
  "type": "object",
  "properties": {
    "zip_path": {
      "type": "string"
    },
    "completeness": {
      "type": "string"
    },
    "items": {
      "type": "object"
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

- `bash ./lantide.sh describe export_issue_diagnostics`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.3` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.3`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
