# C02 Plan 核准

**目標**：讓目前保存的 Plan 版本被核准，Plan 從 `planning` 進入 `executing`。
**連線**：Execute（只能由 GUI 核准）或 Admin（可在使用者明確委託後代為記錄核准）。
**工具**：[`read_plan`](../tools/read_plan.md)、[`read_artifact`](../tools/read_artifact.md)、[`request_gui_review`](../tools/request_gui_review.md)、[`get_gui_review`](../tools/get_gui_review.md)、[`list_gui_reviews`](../tools/list_gui_reviews.md)、[`claim_plan_approved`](../tools/claim_plan_approved.md)

## 前置條件

- `status` 的 `context_identity.bound_workspace` 是目標工作區。
- Plan 狀態是 `planning`，而且已讀回目前正文，確認它就是使用者同意的那一版。
- 使用者明確表示要執行的是「目前保存的版本」。
- 知道核准跟著 Plan 版本：核准後再改 Plan 內容，舊核准不能沿用。

## 流程

1. 讀回 Plan，確認內容與狀態。

```bash
bash ./lantide.sh call read_plan '{"project_id":"sales-analysis","file_name":"01_plan.md","mode":"outline"}' --work review
```

2. 選一條核准路徑。

   **A. 使用者在 GUI 按 Approve & Execute（預設）**：請使用者到 Plan 分頁工具列按下按鈕。Execute 與 Admin 連線都適用，使用者正在看 Lantide 時優先走這條。

   **B. Execute 連線的 review 流程**：

```bash
bash ./lantide.sh call request_gui_review '{"kind":"plan_execute","reason":"Plan 已完成審閱，請核准執行","idempotency_key":"review-01-plan-20261212","target":{"project_id":"sales-analysis","plan_file":"01_plan.md"}}' --work review --expect-workspace sales
```

   `target` 需要 `project_id` 與 `plan_file`（`file_name` 可當別名）。回執是 `status: "ok"`、`review_id`、`state`、`blocking`、`next_action`，退出碼 `0`；**這只代表審批請求已建立，不代表已核准**。之後用 `get_gui_review` 查結果。

   **C. Admin 代確認（使用者明確委託）**：

```bash
bash ./lantide.sh call claim_plan_approved @claim.json --work review --expect-workspace sales
```

   `claim.json`：

```json
{
  "project_id": "sales-analysis",
  "plan_file": "01_plan.md",
  "plan_revision_digest": "sha256:…",
  "user_confirmation_summary": "使用者於對話中明確同意執行目前保存的 01_plan.md",
  "idempotency_key": "claim-01-plan-20261212",
  "change_context": {"kind": "lifecycle_change", "meaning": "記錄使用者對目前 Plan 版本的核准", "reason": "使用者明確委託 Admin 代為確認", "basis_refs": []},
  "context_operation_key": "claim-01-plan-20261212"
}
```

   `plan_revision_digest` 必須等於 `read_plan` 回的 `plan_revision_digest`。回執會帶 `plan_file`、`plan_status`、`approval`、`execution_startup`、`formal_evidence_ref_template`，以及 `ADMIN_PLAN_CLAIM_WARNING`：確認摘要是 Agent 的記錄，外部對話內容不會被系統獨立驗證。

3. 確認核准結果，不要用「我按下去了」當成已核准。

```bash
bash ./lantide.sh call get_gui_review '{"review_id":"<review_id>"}' --work review
bash ./lantide.sh call read_plan '{"project_id":"sales-analysis","file_name":"01_plan.md","mode":"outline"}' --work review
```

4. 重連、壓縮或切區後要恢復審批狀態時，列出既有的 review。

```bash
bash ./lantide.sh call list_gui_reviews --work review
```

5. 核准成立後不要直接跑 SQL；啟動步驟在 [C03](C03-formal-sql.md)。

## 分支

| 情況 | 處理 |
| --- | --- |
| 使用者正在看 Lantide | 走 GUI **Approve & Execute** |
| 連線是 Execute | 不能 claim；用 `request_gui_review` 或請使用者按按鈕 |
| Admin，使用者明確要求代確認 | `claim_plan_approved` |
| Admin，使用者只說「好，繼續」但沒委託 | 先問是否要代為確認，不要自行 claim |
| Plan 已是 `executing` 或 `executed` | 不需要再核准；`plan_execute` 的 review 會被拒 |
| `PLAN_APPROVAL_STALE` 或 `PLAN_REVISION_STALE` | Plan 內容變過：重讀 Plan 取新 digest，再重新走核准 |
| Plan 內容變過，舊版待審 `plan_execute` 請求 | 核准目前版本或重送新版審查會把舊版待審請求標記為 `expired`；不要沿用舊請求，重讀 Plan 取新 digest 後用新的 `idempotency_key` 重送 |
| `CLAIM_CONFIRMATION_REQUIRED` | 補上 `user_confirmation_summary`；沒有使用者明確委託就不要補 |
| `CLAIM_PLAN_TARGET_REQUIRED` | 補 `project_id` 與 `plan_file`（或 `file_name`） |
| `REVIEW_PLAN_TARGET_REQUIRED` 或 `REVIEW_PLAN_TARGET_INVALID` | 檢查 `target` 形狀與 Plan 狀態 |
| `REVIEW_EXPIRED` | 重新送 `request_gui_review`，用新的 `idempotency_key` |
| 核准後使用者又要改 Plan | 改完要重新核准；舊核准不能沿用 |
| 切區或重連 | 核准保留；回到原區後確認 Plan 版本仍有效即可 |
| 後端重啟 | owner key 失效要重新綁定；已保存的 Plan 版本核准仍保留 |

## GUI 地標

- Plan 分頁工具列 **Approve & Execute**；Plan 狀態由 `planning` 變成 `executing`。
- Header 的綠色 **External agent mode enabled** 表示 writer session 正在操作這個工作區。
- External MCP Activity 會記錄審批請求與結果。

## 完成

- `read_plan` 或 `list_project_files` 顯示 Plan 狀態為 `executing`；GUI 的 Plan 分頁狀態一致。
- `claim_plan_approved` 回執 `plan_status` 為 `executing`，並取得 `formal_evidence_ref_template`。
- `get_gui_review` 的 `review` 顯示已核准的狀態（值以回執為準）。
- 核准的是目前保存版本：之後讀回的 Plan digest 與核准時相同。

## 未完成

- 只有 `request_gui_review` 的 `review_id`，Plan 仍是 `planning`。
- claim 被拒，或 Plan 在核准後又被修改。
- 把使用者一句「開始執行」或路由提示當成已核准。
- 還沒有人讀回 Plan 確認核准的版本就是將要執行的版本。

## 相關

- [核准與生命週期](../concepts/approval-and-lifecycle.md)、[身分與狀態](../concepts/identity-and-state.md)
- [C01 撰寫 Plan](C01-plan-authoring.md)、[C03 正式 SQL](C03-formal-sql.md)、[C04 修訂或停止](C04-revise-or-stop-plan.md)、[D06 審閱與活動](D06-reviews-and-activity.md)
