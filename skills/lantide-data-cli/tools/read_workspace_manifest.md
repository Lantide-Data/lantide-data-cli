# read_workspace_manifest

由 `lantide_cli_skill/scripts/generate_tool_reference.py` 依 Lantide Data 0.4.2 的外部 MCP 投影生成（伺服器 `lantide-data` 0.4.2）。請勿手改。[工具索引](index.md)

| 欄位 | 值 |
| --- | --- |
| Capability id | `lantide.tool.read_workspace_manifest` |
| 類別 | 核心（精簡目錄直接呼叫） |
| 顯示名稱 | Read Workspace Manifest |
| Domain | `artifact` |
| 副作用 | `none`（政策類別 `read_only`） |
| 風險 | `low` |
| 需要確認 | 否 |
| 需要核准 | 否 |
| 前置條件 | — |
| 政策 access mode | `observe` |
| 可用性 | `bound` — Availability: selected workspace required. Data access: workspace metadata, artifact content, project knowledge. |
| 資料存取 | workspace_metadata, artifact_content, project_knowledge |
| 工作區讀取範圍 | `bound_only` |
| Context-gated | 否 — 不帶 session context 也會出現 |
| Tags | analysis_context, incremental_context |
| Aliases | — |
| 對應 Skill | — |
| 僅可直接呼叫 | 否 |
| Descriptor digest | `sha256:8f86e6e84de9c3645d4cd68608c725eae641704ca4166d9dd0d3cbd36926da29` |
| 目錄揭露（`x-lantide`） | `{"availability": "bound", "dataAccess": ["workspace_metadata", "artifact_content", "project_knowledge"], "workspaceReadScope": "bound_only"}` |

## 用法

```bash
bash ./lantide.sh call read_workspace_manifest @request.json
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

- 政策可用性：`bound` — Availability: selected workspace required. Data access: workspace metadata, artifact content, project knowledge.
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
    "project_id": {
      "type": "string"
    },
    "cursor": {
      "type": "string"
    },
    "limit": {
      "type": "integer",
      "minimum": 1,
      "maximum": 100
    }
  },
  "additionalProperties": false
}
```

暴露 schema digest `sha256:1b7841c59674f3f4de43244514401ae51c9d444147b4862643a3ad12677c3e9a`、`sha256:99ab6506c2994162dd0c5f7bceb3e50b933ab86cea92a98e4a680240ed634047`；請求 schema digest `sha256:99ab6506c2994162dd0c5f7bceb3e50b933ab86cea92a98e4a680240ed634047`。直接目錄另含 `expected_workspace_id`、`owner_key`（CLI 代管，已扣除）；搜尋能力的 `inputSchema` 不含 CLI 代管欄位。

## 說明

Orientation entry for a workspace. Page 1 includes work_notes with important discussion progress, blockers and next steps outside formal files; read the recent slice oldest to newest, follow omitted history when needed; newer notes do not invalidate all earlier constraints. Distinguish unconfirmed discussion from approval. Detail/list readers are searchable. Page 1 alone answers 'what happened here and why': timeline pairs every Plan with its Report (archived rounds included), and analysis_pivots lists each recorded analysis turn oldest-first with a meaning excerpt. Read those before opening any body — do not re-derive project history by reading every artifact. Then: detail for one pivot is read_workspace_change(change_seq); a single artifact's provenance is navigation.evidence (read_artifact_evidence_chain with file_name already filled in); newer changes only are read_workspace_changes(since_cursor=resume_cursor). Finish has_more pages with next_cursor. Read coverage/freshness and reader_guidance before relying on this index. Semantics are unconfirmed assertions; unknown stays unknown. Observe never repairs state.

### 各模式補充

**observe**：MCP mode: observe. Side effect: read_only. Availability: selected workspace required. Data access: workspace metadata, artifact content, project knowledge.

**draft**：MCP mode: draft. Side effect: read_only. Availability: selected workspace required. Data access: workspace metadata, artifact content, project knowledge. Draft outputs are reviewable artifacts only. Do not treat this as formal execution or confirmed analysis. When a draft changes workspace content, hand off to GUI review before relying on it.

**execute**：MCP mode: execute. Side effect: read_only. Availability: selected workspace required. Data access: workspace metadata, artifact content, project knowledge. Execute mode is formal analysis execution. Successful runs should be treated as traceable evidence, not exploratory draft output.

**admin**：MCP mode: admin. Side effect: read_only. Availability: selected workspace required. Data access: workspace metadata, artifact content, project knowledge. Admin mode is an explicit workspace delegation to the external agent. Admin mutations run without a per-action GUI approval, but each successful mutation returns an ADMIN_OPERATION_WARNING and a redacted audit id; confirm user intent in the external conversation.

## 即時契約與版本

- `bash ./lantide.sh describe read_workspace_manifest`：回傳目前連線的目錄項與 capability descriptor（即時 schema、說明、`invocation`、`binding_state`、結果契約）。即時結果優先於本頁。
- 版本：本頁由 Lantide Data `0.4.2` 的外部 MCP 投影生成（MCP 伺服器 `lantide-data` `0.4.2`）。
- 這個 CLI 版本沒有 `version` 命令；App 更新後請重新生成本目錄。
