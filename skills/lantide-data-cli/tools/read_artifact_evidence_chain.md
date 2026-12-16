# read_artifact_evidence_chain

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.3 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.3）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.read_artifact_evidence_chain` |
| 類別 | 核心（精簡目錄直接呼叫） |
| 顯示名稱 | Read Artifact Evidence Chain |
| Domain | `governance` |
| 副作用 | `none`（政策類別 `read_only`） |
| 風險 | `low` |
| 需要確認 | 否 |
| 需要核准 | 否 |
| 前置條件 | project_id, file_name |
| 政策 access mode | `observe` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: workspace metadata. |
| 資料存取 | workspace_metadata |
| 工作區讀取範圍 | `cross_workspace_snapshot` |
| Context-gated | 否 — 不帶 session context 也會出現 |
| Tags | artifact_read, evidence_lineage |
| Aliases | evidence lineage, report lineage |
| 對應 Skill | — |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:e9447d260436381b58236f4b8e32fb78523c696196ca49c04dfb848634355074` |
| 目錄揭露（`x-lantide`） | `{"availability": "bound", "dataAccess": ["workspace_metadata"], "workspaceReadScope": "cross_workspace_snapshot"}` |

## 用法

```bash
bash ./lantide.sh call read_artifact_evidence_chain @request.json
```

在 `lantide-data-cli` 目錄執行；`request.json` 是一個 JSON 物件，欄位見下方「請求 schema」。
`owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source` 由 CLI 帶入，寫在 `request.json` 會被拒絕。
路由：精簡目錄有這個工具時，CLI 直接呼叫它；各模式是否可用見下表。

跨工作區快照讀取（只走 `invoke_read_capability`；需要已保存的工作，且目標必須是另一個工作區）：

```bash
bash ./lantide.sh call read_artifact_evidence_chain @request.json --in TARGET_WORKSPACE_ID [--snapshot SNAPSHOT_ID] [--source-workspace-id SOURCE_WORKSPACE_ID]
```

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

- 政策可用性：`bound` — Availability: selected workspace required. Data access: workspace metadata.
- 搜尋回報的未選區狀態 `workspace_selection_required`：observe/single_workspace、observe/multi_workspace、draft/single_workspace、execute/single_workspace、execute/multi_workspace、admin/single_workspace、admin/multi_workspace
- 選區後搜尋一律回報 `selected_workspace`；`binding_is_not_approval` 為 `true`，搜尋不會解鎖工具。
- 沒有已保存的工作也能呼叫：否；CLI 會回 `CLI_WORK_MISSING`，先 `bind` 或 `resume`。
- 跨工作區快照讀取：可以（`workspace_read_scope=cross_workspace_snapshot`），用 `--in`；不切區，也不改變寫入端。

## 請求 schema

`request.json` 的欄位契約；已扣除 CLI 代管的 `owner_key`、`expected_workspace_id`、`target_workspace_id`、`expected_source`。

### 變體 1：直接呼叫與搜尋能力 — observe、draft、execute、admin；single_workspace、multi_workspace

```json
{
  "type": "object",
  "properties": {
    "project_id": {
      "type": "string",
      "description": "Project ID."
    },
    "file_name": {
      "type": "string",
      "description": "Explicit Plan, Markdown Report, or managed HTML Report file name, alias, or unique stem."
    },
    "input_kind": {
      "type": "string",
      "enum": [
        "plan",
        "report",
        "html_report"
      ],
      "description": "Optional expected root kind."
    },
    "include_execution_records": {
      "type": "boolean",
      "default": false,
      "description": "Hydrate execution records for all resolved Plan nodes."
    },
    "include_execution_sql": {
      "type": "boolean",
      "default": false,
      "description": "Include execution-time SQL; requires include_execution_records=true."
    },
    "max_depth": {
      "type": "integer",
      "minimum": 1,
      "maximum": 25,
      "default": 10,
      "description": "Maximum number of Plan nodes to return. Use next_ref/load more when truncated."
    }
  },
  "required": [
    "project_id",
    "file_name"
  ]
}
```

暴露 schema digest `sha256:9c730c06cc08bdde32173b8a719d60123958d4ba0b896230ea97de8eeeec7fab`、`sha256:e505a66b7fdf4db35680d6895f1a02da4fb2ba83f75ccb513c63eabff030eabb`；請求 schema digest `sha256:e505a66b7fdf4db35680d6895f1a02da4fb2ba83f75ccb513c63eabff030eabb`。直接目錄另含 `expected_workspace_id`、`owner_key`（CLI 代管，已扣除）；搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Resolve the explicit evidence lineage for a Plan, Markdown Report, or managed HTML Report. Returns the paired Report relationship and the complete Plan replacement ancestry, with authority labels and completeness warnings. Use the metadata-only default first. For audit, reproduction, calculation explanation, material Report changes, or full HTML regeneration, retry with include_execution_records=true and include_execution_sql=true when SQL evidence is needed. Never substitute the latest artifact when the target file is unknown.

### 各模式補充

**observe**：MCP mode: observe. Side effect: read_only. Availability: selected workspace required. Data access: workspace metadata.

**draft**：MCP mode: draft. Side effect: read_only. Availability: selected workspace required. Data access: workspace metadata. Draft outputs are reviewable artifacts only. Do not treat this as formal execution or confirmed analysis. When a draft changes workspace content, hand off to GUI review before relying on it.

**execute**：MCP mode: execute. Side effect: read_only. Availability: selected workspace required. Data access: workspace metadata. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output.

**admin**：MCP mode: admin. Side effect: read_only. Availability: selected workspace required. Data access: workspace metadata. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 即時契約與版本

- `bash ./lantide.sh describe read_artifact_evidence_chain`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.3` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.3`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
