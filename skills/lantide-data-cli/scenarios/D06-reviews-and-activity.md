# D06 審閱與活動

**目標**：回答「Agent 實際做了什麼、審批在哪、歷史怎麼讀」，並在需要時送出或查詢 GUI 審閱。
**連線**：Observe 以上；送審需要 Execute 或 Admin。
**工具**：[`list_gui_reviews`](../tools/list_gui_reviews.md)、[`get_gui_review`](../tools/get_gui_review.md)、[`request_gui_review`](../tools/request_gui_review.md)、[`read_workspace_manifest`](../tools/read_workspace_manifest.md)、[`read_workspace_changes`](../tools/read_workspace_changes.md)、[`read_workspace_change`](../tools/read_workspace_change.md)、[`read_human_edit_diffs`](../tools/read_human_edit_diffs.md)

## 前置條件

- 已綁定 work；歷史與審閱都綁在工作區上。
- 知道兩件事的差别：Lantide 的 artifact、Steps、Save History、External MCP Activity 是事實紀錄；外部對話不是稽核軌跡。
- Manifest 是導航，不是第二個真相，也不是權限。

## 流程

1. 重連或 context 被壓縮後，先把待審與已決的審閱找回來。

   ```bash
   bash ./lantide.sh call list_gui_reviews '{"state":"waiting"}' --work review
   bash ./lantide.sh call get_gui_review '{"review_id":"<review_id>"}' --work review
   ```

2. 需要使用者審閱時，送出 durable review。`plan_execute` 只是送出 Plan 的執行審閱，核准仍在 GUI；`review_only` 是不阻斷的回饋。

   ```bash
   bash ./lantide.sh call request_gui_review '{"kind":"plan_execute","reason":"…","idempotency_key":"review-2026-12-12-01","target":{"project_id":"sales-analysis","plan_file":"01_plan.md"}}' --work review
   bash ./lantide.sh call request_gui_review '{"kind":"review_only","reason":"…","idempotency_key":"review-2026-12-12-02","artifact_refs":[{"project_id":"sales-analysis","file_name":"01_report.md"}]}' --work review
   ```

3. 讀工作區歷史。Manifest 第一頁的 `timeline` 把每個 Plan 與它的 Report 配對，`analysis_pivots` 依時間正序列出分析轉折；先讀這兩塊，再決定要不要開正文。

   ```bash
   bash ./lantide.sh call read_workspace_manifest '{"project_id":"sales-analysis"}' --work review
   ```

4. 從 `resume_cursor` 讀增量變更，讀到 `has_more=false`；事件帶 `detail_required` 就補讀細節。

   ```bash
   bash ./lantide.sh call read_workspace_changes '{"project_id":"sales-analysis","since_cursor":"<manifest 的 resume_cursor>"}' --work review
   bash ./lantide.sh call read_workspace_change '{"change_seq":42}' --work review
   ```

5. 要看人工在 UI 改了什麼（寫作風格、覆寫檢討）時才讀 diff；它不是例行交接的一部分。

   ```bash
   bash ./lantide.sh call read_human_edit_diffs '{"project_id":"sales-analysis","previous_source":"external_agent","limit":20}' --work review
   ```

## 分支

| 情況 | 處理 |
| --- | --- |
| 審批逾期 | `REVIEW_EXPIRED`；用新的 `idempotency_key` 重新送審，不要沿用舊請求 |
| Execute 連線的 Admin 操作 | 直接呼叫該 Admin 工具，它會自建審批；不要再送 `request_gui_review` |
| Admin 連線 | 不建立 Admin review；先在對話確認意圖 |
| 要停止執行中的 Plan | Execute 連線用 `deprecate_plan`（它會建立阻斷式 `plan_deprecate` 審閱）；流程見 [C04](C04-revise-or-stop-plan.md) |
| `CURSOR_RESET_REQUIRED` | 重讀 Manifest；這不代表「沒有變更」 |
| `coverage` 是 `baseline_only` 或 `managed_writes_with_gap` | 明說歷史覆蓋不全，改讀目前正文 |
| 出現 drift | 重新評估目前正文；不要把歷史語意當成現況 |
| `CONTEXT_RECOVERY_REQUIRED`／`CONTEXT_INDEX_UNAVAILABLE` | 停止依賴索引，請 writer／admin 恢復；Observe 不能修復 |
| 事件理由是 unknown | 未知就是未知；它不是核准、不是授權、也不是證據 |
| `data_available=false`（人工 diff） | 代表沒有儲存歷史，不代表沒有人改過 |
| `diff_status=unavailable` 或 `truncated` | 該筆無法計算或被截斷（上限 256 KiB）；明說限制 |
| 使用者問「Agent 到底做了什麼」 | 指向 External MCP Activity 與具體 artifact，不要給聊天回顧 |

## GUI 地標

- 右側 **External MCP Activity**：initialize、resource read、tool call、審批結果與錯誤的事實紀錄。展開卡片可看遮蔽後的安全摘要，以及 `change_context` 的 meaning／reason（Agent 自述，標示未確認）。
- 成功的 content mutation 卡片有 **Undo／Revert**：只回退該筆；之後已被改動會以 content conflict 阻擋，不提供 force revert。Plan 生命週期、完成結案、lineage、匯出、workspace／connection 變更、knowledge 治理不支援回退。
- **History**（Activity 標題右側）：切換過往 session；藍點是未讀活動，不代表仍連線；**Mark all as read**、**Archive**。
- **Project changes**（Activity 面板底部）：對目前這份工作切 Allow／Block。
- 右側 **Save History**：managed 與手動存檔的狀態。
- Plan 工具列 **Approve & Execute**、**Progress**、**Resolve (N)**。

## 完成

- `get_gui_review` 讀得到 `review.state` 與 `resolution.decision`；待審是 `waiting`，核准後是 `resolved`。
- `read_workspace_changes` 讀到 `has_more=false`，且每個 `detail_required` 事件都補了 `read_workspace_change`。
- `read_human_edit_diffs` 讀到 `has_more=false`。
- 回答「做了什麼」時，列得出對應的 artifact、Activity 卡片或 Save History 項目。

## 未完成

- 用聊天摘要代替 External MCP Activity。
- 把 `change_context` 的 meaning／reason 說成已驗證的事實。
- 審閱仍是 `waiting` 或已 `expired`，卻說已核准。
- 把 Manifest 的導航當成第二個真相或權限。
- 遇到 `CONTEXT_RECOVERY_REQUIRED` 仍宣稱歷史完整。

## 相關

- [核准與生命週期](../concepts/approval-and-lifecycle.md)、[GUI 地標](../concepts/gui-landmarks.md)、[證據與血緣](../concepts/evidence-and-lineage.md)
- [A05 接續工作](A05-resume-work.md)、[C02 Plan 核准](C02-plan-approval.md)、[C04 修訂或停止 Plan](C04-revise-or-stop-plan.md)、[D03 工作筆記與 Skill](D03-work-notes-and-skills.md)
- [SKILL.md](../SKILL.md)
