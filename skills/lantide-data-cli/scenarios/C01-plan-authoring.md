# C01 撰寫 Plan

**目標**：把一個需要審閱與正式證據的分析問題，寫成一份可核准的 Plan artifact。
**連線**：Execute 或 Admin；All workspaces 連線要先綁定工作區。
**工具**：[`list_projects`](../tools/list_projects.md)、[`focus_project`](../tools/focus_project.md)、[`list_project_files`](../tools/list_project_files.md)、[`load_skill`](../tools/load_skill.md)、[`read_skill_resource`](../tools/read_skill_resource.md)、[`verify_plan`](../tools/verify_plan.md)、[`add_plan`](../tools/add_plan.md)、[`read_artifact`](../tools/read_artifact.md)、[`patch_plan`](../tools/patch_plan.md)、[`update_plan`](../tools/update_plan.md)、[`open_artifact`](../tools/open_artifact.md)、[`read_report`](../tools/read_report.md)

## 前置條件

- `status` 的 `context_identity.bound_workspace` 是目標工作區；已有 work，或已 `bind`。
- 使用者要的是可審閱的正式分析。一次性探索不建 Plan，走 [B06](B06-exploration.md)。
- 已決定 Plan 放哪個專案；沒有合適專案時走 [D04](D04-organize.md)，不要把 Plan 塞進不相關專案。
- 對話裡談定的範圍、指標、分母、checkpoint 都要能逐項寫進 Plan 正文。

## 流程

1. 確認專案與既有產物。`focus_project` 只改導覽上下文，不改工作區也不給權限。

```bash
bash ./lantide.sh call list_projects --work review
bash ./lantide.sh call list_project_files '{"project_id":"sales-analysis"}' --work review
bash ./lantide.sh call focus_project '{"project_id":"sales-analysis"}' --work review
```

2. 載入方法論。只讀當下用得到的資源；讀 Skill 不等於核准。

```bash
bash ./lantide.sh call load_skill '{"skill_id":"lantide:plan-authoring"}' --work review
bash ./lantide.sh call read_skill_resource '{"skill_id":"lantide:plan-authoring","relative_path":"references/plan-template.md"}' --work review
bash ./lantide.sh call load_skill '{"skill_id":"lantide:plan-verifier"}' --work review
```

3. 寫 Plan Markdown。必備條件：

   - `## Report Contract` 區段含 `audience`、`intended_use`、`depth`、`delivery_surface`、`outline_policy`、`additional_sections`，以及 `### Required Outline`。沒有可解析的 Report Contract，`add_plan` 會拒絕。
   - 執行策略三選一：`direct_sql`、`persist_tab_dag`、`background_materialized`，並保留 `- strategy:` 與 `- reason:` 兩行。
   - 每個步驟寫清楚問題、來源、方法、產出與驗證。
   - 這是延續既有 Report 的新一輪時，先用 `read_report` 讀每一份明確的 Report，取它的 `upstream_ref_template`。

4. 寫入前先自我驗證。`verify_plan` 只審查，不會建立、核准或執行 Plan。

```bash
bash ./lantide.sh call verify_plan @verify-plan.json --work review
```

`verify-plan.json`：

```json
{
  "project_id": "sales-analysis",
  "content": "<完整 Plan Markdown>",
  "section_map": {"decision_audience": "問題與範圍", "primary_question": "問題與範圍", "information_dependencies": "問題與範圍", "definitions_scope": "問題與範圍", "analysis_steps": "分析步驟", "execution_strategy": "分析步驟", "completion_criteria": "交付與完成標準"},
  "findings": [
    {"severity": "warning", "section": "definitions_scope", "message": "分母尚未定義"}
  ]
}
```

`section_map` 的七個鍵是固定的語意角色，值是 Plan 裡實際可見的 H2 標題（可加 `## ` 前綴；多個角色可以共用一個 H2）。`findings` 每筆要有 `severity`（`blocker`、`warning`、`suggestion`）、`section`（語意鍵或 `overall`）與 `message`。有 blocker 就先修再驗。

5. 一次寫入完整 Markdown 與 inline verification。

```bash
bash ./lantide.sh call add_plan @add-plan.json --work review --expect-workspace sales
```

`add-plan.json`：

```json
{
  "project_id": "sales-analysis",
  "content": "<完整 Plan Markdown>",
  "verification": {"section_map": {"decision_audience": "問題與範圍", "primary_question": "問題與範圍", "information_dependencies": "問題與範圍", "definitions_scope": "問題與範圍", "analysis_steps": "分析步驟", "execution_strategy": "分析步驟", "completion_criteria": "交付與完成標準"}, "findings": []},
  "change_context": {"kind": "analysis_change", "meaning": "新增 12 月營收變化的正式分析計畫", "reason": "使用者要求可審閱的口徑與步驟", "basis_refs": []},
  "context_operation_key": "add-plan-20261212-01"
}
```

新 session 只送 inline `verification`，不要送舊式的 `verification_ref`。需要時加 `upstream_report_refs`（每筆 `project_id`、`file_name`、`content_digest`）；替代已停止的 Plan 時加 `supersedes_plan_ref`（見 [C04](C04-revise-or-stop-plan.md)）。內容很長時改用 stdin：

```bash
bash ./lantide.sh call add_plan - --work review --expect-workspace sales < add-plan.json
```

6. 寫完讀回，再請使用者到 Plan 分頁審閱。聊天只給導航摘要；Admin 單開時，轉述前也要先讀回 artifact。

```bash
bash ./lantide.sh call read_artifact '{"type":"plan","project_id":"sales-analysis","file_name":"01_plan.md","mode":"outline"}' --work review
bash ./lantide.sh call open_artifact '{"type":"plan","project_id":"sales-analysis","file_name":"01_plan.md"}' --work review
```

7. 使用者要求修改時：局部修改用 `patch_plan`（先讀目前 Plan，`old_text` 逐位元組相同，`edits` 依序套用）；刻意整份替換才用 `update_plan`。兩者都要 `change_context` 與 `context_operation_key`。新一輪、新問題或替代 Plan 一律用 `add_plan`。

## 分支

| 情況 | 處理 |
| --- | --- |
| Plan 還在 `planning`，使用者要改 | `patch_plan` 或 `update_plan`；改完要重新核准 |
| 這是新一輪或替代 Plan | `add_plan`，不要用 `update_plan` 覆蓋舊 Plan |
| 有既有 Report 當輸入 | 用 `read_report` 的 `upstream_ref_template` 填完整 `upstream_report_refs`；不要猜「最新的一份」 |
| 使用者只想快速看一個數字 | 不建 Plan，走 [B06](B06-exploration.md) |
| `verify_plan` 有 blocker | 修 Plan 再驗，不要帶 blocker 送 `add_plan` |
| 回執出現 `report_contract_errors` | 補上可解析的 `## Report Contract` 與 `### Required Outline` |
| 還有會改變答案的未決選擇 | 依 `references/grilling-protocol.md` 一次問完，再批次修改 |
| 使用者說「直接開始」 | 仍然先寫 Plan 並走 [C02](C02-plan-approval.md)；一句「開始執行」不記錄核准 |
| `WRONG_TOOL` 或 `FILE_REF_NOT_FOUND` | 檔案不存在或種類不符；`patch_plan` 遇到不存在的 Plan 會建議 `add_plan` |
| `PROJECT_WRITE_BLOCKED` | 使用者在 External MCP Activity 把 **Project changes** 切回 **Allow** 後重試 |

## GUI 地標

- Plan 分頁：正文、**Visual／Markdown** 切換、**Save**、**Progress**、**Resolve (N)**、**Approve & Execute**。
- 寫入後 External MCP Activity 會出現這次 content mutation 的卡片，展開可見 `change_context` 的 meaning／reason（未確認）。

## 完成

- `add_plan` 退出碼 `0`，回執 `status: "ok"` 並帶新 Plan 的 `file_name`。
- `list_project_files` 出現該檔，`file_type` 為 plan，狀態是 `planning`。
- Plan 分頁開啟後看得到完整正文與 `## Report Contract`。
- 對話裡談定的範圍、指標、checkpoint 都能在 Plan 正文裡找到。

## 未完成

- 只有聊天裡的 Plan 草稿或摘要，沒有 artifact。
- `verify_plan` 仍有 blocker，或 `add_plan` 被拒絕。
- 範圍、指標或 checkpoint 只存在於對話，Plan 正文沒有。
- Plan 已寫但沒有人審閱；那是 [C02](C02-plan-approval.md) 的起點。

## 相關

- [核准與生命週期](../concepts/approval-and-lifecycle.md)、[證據與血緣](../concepts/evidence-and-lineage.md)、[產物與介面](../concepts/artifacts-and-surfaces.md)、[知識分層](../concepts/knowledge-layers.md)
- [C02 Plan 核准](C02-plan-approval.md)、[C03 正式 SQL](C03-formal-sql.md)、[C04 修訂或停止](C04-revise-or-stop-plan.md)、[C05 結案 Report](C05-closeout-report.md)
- [B06 探索查詢](B06-exploration.md)、[D04 整理](D04-organize.md)
