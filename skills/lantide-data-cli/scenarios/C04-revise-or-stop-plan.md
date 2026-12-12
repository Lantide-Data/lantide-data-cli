# C04 修訂或停止 Plan

**目標**：方向改變時修訂還在 `planning` 的 Plan；計畫走不下去時停止 `executing` 的 Plan，保留部分成果，並在需要時建立替代 Plan。
**連線**：Execute 或 Admin。
**工具**：[`read_artifact`](../tools/read_artifact.md)、[`patch_plan`](../tools/patch_plan.md)、[`update_plan`](../tools/update_plan.md)、[`deprecate_plan`](../tools/deprecate_plan.md)、[`get_gui_review`](../tools/get_gui_review.md)、[`add_plan`](../tools/add_plan.md)、[`record_analysis_note`](../tools/record_analysis_note.md)

## 前置條件

- `status` 的 `context_identity.bound_workspace` 是目標工作區。
- 已知 Plan 的狀態與目前 digest。
- 停止是不可逆的治理動作：停止後的 Plan 是 `deprecated`，不能復活、不能編輯、不能結案。

## 流程

1. 先看狀態，決定走修訂還是停止。

```bash
bash ./lantide.sh call read_artifact '{"type":"plan","project_id":"sales-analysis","file_name":"01_plan.md","mode":"outline"}' --work review
```

2. **Plan 還在 `planning`**：直接修訂。局部修改用 `patch_plan`，刻意整份替換用 `update_plan`；兩者都要 `change_context` 與 `context_operation_key`。`planning` 的 Plan 還沒開始執行，沒有東西可停；對它呼叫 `deprecate_plan` 會回 `PLAN_NOT_EXECUTING`。

3. **Plan 在 `executing` 且出現無法解除的阻礙**：先讀執行紀錄，確認阻礙與可重用的證據都是現況。

```bash
bash ./lantide.sh call read_artifact '{"type":"plan","project_id":"sales-analysis","file_name":"01_plan.md","include_execution_record":true,"include_execution_sql":true}' --work review
```

4. 停止 Plan。

```bash
bash ./lantide.sh call deprecate_plan @deprecate.json --work review --expect-workspace sales
```

`deprecate.json`：

```json
{
  "project_id": "sales-analysis",
  "file_name": "01_plan.md",
  "plan_revision_digest": "sha256:…",
  "reason_code": "data_unavailable",
  "reason": "來源月份分區在執行期間被封存，無法在時限內取得",
  "partial_outcome_summary": "已完成步驟 1 的月營收彙總；步驟 2、3 未執行",
  "user_confirmation_summary": "使用者於對話中明確要求停止此 Plan",
  "idempotency_key": "deprecate-01-plan-20261212",
  "change_context": {"kind": "lifecycle_change", "meaning": "停止執行中的 Plan 並保留部分成果", "reason": "來源不可用，計畫無法完成", "basis_refs": []},
  "context_operation_key": "deprecate-01-plan-20261212"
}
```

`reason_code` 只能是 `data_unavailable`、`access_unavailable`、`assumption_invalidated`、`method_not_viable`、`requirements_changed`、`external_dependency`、`user_cancelled`、`other`。`partial_outcome_summary` 要如實寫已完成的步驟與未完成的部分。

   - **Execute 連線**：`deprecate_plan` 會建立一筆 blocking 的 `plan_deprecate` GUI review。回執是 `status: "ok"`、`review_id`、`blocking: true`；**在使用者核准前 Plan 不會變更**。之後用 `get_gui_review` 確認。
   - **Admin 連線**：先在對話取得使用者明確確認，再直接執行；`user_confirmation_summary` 必填，否則 `PLAN_DEPRECATION_CONFIRMATION_REQUIRED`。

```bash
bash ./lantide.sh call get_gui_review '{"review_id":"<review_id>"}' --work review
```

5. 停止成立後：舊核准不再可執行、待審的 Plan review 過期、舊的 `execution_plan_ref` 一律回 `PLAN_DEPRECATED`。回執的 `replacement_context` 會帶 `deprecation_operation_id`。

6. 只有在確實需要時才建立替代 Plan：

   - 把先前的證據分成四類：可重用、已失效、必須重跑、新增需要；每一類都要先驗證。
   - 用 `add_plan` 建立，並帶 `supersedes_plan_ref`：

```json
{"supersedes_plan_ref": {"project_id": "sales-analysis", "file_name": "01_plan.md", "plan_revision_digest": "sha256:…", "deprecation_operation_id": "<operation_id>"}}
```

   - 替代 Plan 回到 `planning`，必須獨立審閱與核准（[C02](C02-plan-approval.md)）；舊核准不會沿用。

7. 阻礙只是暫時、還沒到要停止的程度時，不要停：用 `record_analysis_note` 記下阻礙與下一步（[D03](D03-work-notes-and-skills.md)），等恢復後繼續。

## 分支

| 情況 | 處理 |
| --- | --- |
| `planning`，使用者改範圍 | `patch_plan` 或 `update_plan` |
| `planning`，想「停止」 | 沒有執行中的東西可停；直接修訂 |
| `executing`，暫時卡住但可恢復 | 不停；記錄阻礙，等恢復 |
| `executing`，阻礙無法解除 | `deprecate_plan` |
| Execute 連線 | 停止要經 GUI review；核准前 Plan 仍是 `executing` |
| Admin 連線 | 先在對話確認，再直接執行 |
| `PLAN_REVISION_STALE` | digest 不符：重讀 Plan 取目前 digest |
| `PLAN_DEPRECATION_INCOMPLETE` | 補齊理由或部分成果摘要後重試 |
| 使用者取消 | `reason_code: "user_cancelled"`，仍要寫 `partial_outcome_summary` |
| 需要新一輪 | `add_plan`（不是 `update_plan`）；替代 Plan 要獨立核准 |
| 不需要替代 | 停在 `deprecated`，保留紀錄與部分成果 |

## GUI 地標

- Plan 分頁的狀態由 `executing` 變成 `deprecated`；執行進度與終止紀錄留在 Plan 的 Progress。
- Execute 連線的 `plan_deprecate` review 在 GUI 審批；External MCP Activity 會記錄請求與結果。

## 完成

- `read_plan` 或 `list_project_files` 顯示 Plan 狀態為 `deprecated`。
- `deprecate_plan` 回執 `status: "ok"`、`plan_status` 為 `deprecated`，並帶 `operation_id` 與終止紀錄（欄位以回執為準）。
- 有替代 Plan 時，它存在、狀態是 `planning`，且 `supersedes_plan_ref` 指向已停止的那一份。

## 未完成

- Execute 模式只送出 review，Plan 仍是 `executing`。
- 沒有如實的 `partial_outcome_summary` 或理由。
- 用 `patch_plan`／`update_plan` 去改已停止的 Plan。
- 替代 Plan 沿用了舊核准，或沒有經過獨立審閱。

## 相關

- [核准與生命週期](../concepts/approval-and-lifecycle.md)、[證據與血緣](../concepts/evidence-and-lineage.md)
- [C01 撰寫 Plan](C01-plan-authoring.md)、[C02 Plan 核准](C02-plan-approval.md)、[C03 正式 SQL](C03-formal-sql.md)、[C05 結案 Report](C05-closeout-report.md)、[C06 證據鏈](C06-evidence-lineage.md)
- [D03 工作筆記與 Skill](D03-work-notes-and-skills.md)
