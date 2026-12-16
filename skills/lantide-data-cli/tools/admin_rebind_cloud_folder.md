# admin_rebind_cloud_folder

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.3 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.3）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.admin_rebind_cloud_folder` |
| 類別 | 長尾（搜尋 + invoker） |
| 顯示名稱 | Admin Rebind Cloud Folder |
| Domain | `admin` |
| 副作用 | `admin`（政策類別 `admin_write`） |
| 風險 | `high` |
| 需要確認 | 是 |
| 需要核准 | 是 |
| 前置條件 | alias, preview_id |
| 政策 access mode | `admin` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: external source. |
| 資料存取 | external_source |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 是 — 只有帶 session context 的投影才會出現（session-bound adapter） |
| Tags | cloud_folder, workspace_setup, preview_first, credential_handoff |
| Aliases | — |
| 對應 Skill | — |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:6b9a865c35f1436c361c0e76f98ef64c23f3f4fbe0cd52b71de81ef240ceedaf` |

## 用法

```bash
bash ./lantide.sh call admin_rebind_cloud_folder @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：這個工具不在精簡目錄裡；CLI 以 `capability_id` `lantide.tool.admin_rebind_cloud_folder` 把 `request.json` 當成 `arguments` 交給 `invoke_write_capability`。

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

- 政策可用性：`bound` — Availability: selected workspace required. Data access: external source.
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
    "alias": {
      "type": "string"
    },
    "provider": {
      "type": "string",
      "enum": [
        "s3",
        "oss",
        "adls_gen2",
        "azure_blob",
        "azure_files"
      ]
    },
    "bucket": {
      "type": "string",
      "description": "S3/OSS only."
    },
    "prefix": {
      "type": "string",
      "description": "S3/OSS/ADLS Gen2/Azure Blob object prefix."
    },
    "region": {
      "type": "string",
      "description": "S3/OSS only."
    },
    "endpoint": {
      "type": "string",
      "description": "S3/OSS custom endpoint; required for oss."
    },
    "path_style": {
      "type": "boolean",
      "description": "S3/OSS path-style addressing."
    },
    "account": {
      "type": "string",
      "description": "ADLS Gen2/Azure Blob storage account."
    },
    "file_system": {
      "type": "string",
      "description": "ADLS Gen2 file system / Azure Blob container."
    },
    "mounted_path": {
      "type": "string",
      "description": "azure_files only: an already OS-mounted local path or UNC."
    },
    "allow_empty_prefix": {
      "type": "boolean",
      "description": "Explicitly allow scanning an entire bucket/container with no prefix."
    },
    "access_key_id": {
      "type": "string",
      "description": "S3/OSS access key id (not secret; safe to echo)."
    },
    "secret_access_key": {
      "type": "string",
      "description": "S3/OSS secret access key. One-shot for Admin delegation only; never echoed back or stored in an approval/audit record."
    },
    "account_key": {
      "type": "string",
      "description": "Azure storage account key. One-shot for Admin delegation only; never echoed back or stored in an approval/audit record."
    },
    "sas_token": {
      "type": "string",
      "description": "Azure SAS token (alternative to account_key). One-shot for Admin delegation only; never echoed back or stored."
    },
    "preview_id": {
      "type": "string",
      "description": "Preview token returned by admin_preview_cloud_folder."
    },
    "reason": {
      "type": "string",
      "description": "Optional human-readable reason for the change."
    },
    "idempotency_key": {
      "type": "string",
      "description": "Required in Execute mode; reuse only when retrying this exact preview-bound request."
    }
  },
  "required": [
    "alias",
    "provider",
    "preview_id"
  ],
  "additionalProperties": false
}
```

暴露 schema digest `sha256:522eb9895463d1ceb0ef2c349c38aff04a9ff202b58b473bca132dd52b5e5948`；請求 schema digest `sha256:522eb9895463d1ceb0ef2c349c38aff04a9ff202b58b473bca132dd52b5e5948`。搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Rebind the exact preview-bound Cloud Folder alias (new credentials, mounted path, or other binding fields) while preserving its alias. Execute mode never stores credentials and hands off entry to Lantide GUI.

### 各模式補充

**execute（搜尋能力）**：MCP mode: execute. Side effect: admin_write. Availability: selected workspace required. Data access: external source. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output. This tool may require an explicit execute approval acknowledgment before it runs.

**admin（搜尋能力）**：MCP mode: admin. Side effect: admin_write. Availability: selected workspace required. Data access: external source. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 即時契約與版本

- `bash ./lantide.sh describe admin_rebind_cloud_folder`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.3` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.3`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
