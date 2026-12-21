# 核准與生命週期

## Access mode 是能力上限

Access mode 由使用者在 GUI 建立連線時選擇，是這條連線**能做到什麼**的上限；它不會因為 Plan 從 planning 變成 executing 而改變，外部 Agent 也不能透過 MCP 調整它。Draft 已停用，不要推薦。

| Mode | 能做什麼 | 不能做什麼 |
| --- | --- | --- |
| Observe | 讀工作區脈絡、artifact、schema、既有結果 | 任何寫入與執行 |
| Execute | 建立／修訂 Plan、正式證據、Report；Admin 級操作要 GUI 核准 | 不能代確認 Plan、不能建立工作區 |
| Admin | Execute 全部，加上高信任的本機設定與組織操作 | 仍受 Plan 版本核准、證據與稽核約束 |

## Plan 生命週期

| 狀態 | 意義 | 可以做的事 |
| --- | --- | --- |
| `planning` | 已保存、尚未核准 | `patch_plan`／`update_plan` 直接修訂；送審 |
| `executing` | 目前版本已核准，正在執行 | 帶 `execution_plan_ref` 的正式步驟；`write_plan_todo`；停止 |
| `executed` | 已由 `add_report` 結案 | 只能修訂它產出的 Report，或另開新一輪 |
| `deprecated` | 被停止；不是 executed | 不能執行、不能結案；只能當歷史脈絡 |

**核准跟著 Plan 的保存版本，不跟著 session。** 切區、重連、換 client 都不撤銷核准；Plan 內容一改、明確停止或撤回，舊核准就不能沿用（`PLAN_APPROVAL_STALE`、`EXECUTION_PLAN_REF_STALE`、`PLAN_DEPRECATED`）。核准與 GUI 執行只納入符合目前 Plan 摘要的待審 `plan_execute` 請求；核准目前版本或重送新版審查時，同專案同 Plan 的舊版待審請求會標記為 `expired`。系統不再核發 session 或 runtime 的 execution grant。

## 三種核准路徑

| 路徑 | 適用 | 做法 |
| --- | --- | --- |
| GUI **Approve & Execute** | Execute／Admin，使用者正在看 Lantide | 使用者在 Plan 工具列按下去；Plan 進入 executing |
| `request_gui_review(kind="plan_execute")` | Execute 連線 | 建立 durable review；使用者在 Plan 分頁核准；之後用 `get_gui_review(review_id)` 確認 |
| `claim_plan_approved` | **只有 Admin**，且使用者明確委託 | 帶 `plan_revision_digest`、`user_confirmation_summary`、`idempotency_key`，把目前保存的 Plan 記為已核准並推進到 executing |

Admin 雙開時預設仍由使用者在 GUI 按 **Approve & Execute**；只有使用者明確要求代為確認時才 claim。單開／雙開不影響權限。

## 核准之後、執行之前

核准本身不會載入方法論，也不會建立進度。啟動步驟固定是：

1. `load_skill("lantide:plan-execution")` 與它要求的啟動資源。
2. `read_plan`（或 `read_artifact(type="plan")`）讀回**目前已保存**的 Plan，取 `formal_evidence_ref_template`。
3. `write_plan_todo` 建立或檢查 Todo，再開始計畫內的正式步驟。

## Execute 連線的 Admin 操作

在 Execute 連線呼叫 Admin 級工具（工作區／專案設定、連線動作、knowledge patch、已 stage 的結果存檔）時，Lantide 會建立一筆不可變的 `admin_operation` 審批：

- 回執是 `status: "pending_approval"`、`code: "ADMIN_OPERATION_REVIEW_REQUIRED"`、`review_id`、`expires_at`、`pollable: true`；CLI 退出碼 `2`。
- 使用者在頂端 **Pending Admin approvals** 逐筆 **Approve**／**Reject** 或 **Approve all**；逾時約 5 分鐘，過期後不能核准。
- 需要帳密的操作，核准後會開啟 **Connections** 讓使用者補齊憑證；在那之前操作仍未完成。
- 不要為它再呼叫 `request_gui_review`，也不要重送同一請求。

Admin 連線直接執行，但仍要：先在對話確認意圖、讀 `ADMIN_OPERATION_WARNING`、保留 audit id。

## 其他待確認的情境

- **統計工具**在所有 transport 都要 `_approval_ack=true` 才會執行；先和使用者確認方法、欄位、filter、對立假設與期間。
- **待核准回執**一律退出碼 `2`：到 GUI 處理，再查 `get_gui_review` 或原工具的狀態，不要用同一組參數盲目重送。
- **Project changes = Block**（External MCP Activity 面板底部）會擋下會留下或改動專案產物的寫入，回 `PROJECT_WRITE_BLOCKED`；這是可重試的錯誤，使用者切回 **Allow** 後重試即可。`record_analysis_note` 不受限。

## 後端重啟與切區

- 後端重啟讓 owner key 失效，必須重新綁定；**Plan 版本核准保留**。
- 切換工作區沿用同一把 key，保留 Plan 核准與待審紀錄；執行中或待恢復的操作要先完成（`WORKSPACE_SWITCH_IN_FLIGHT`）。
- 回到原工作區後要重新取得 writer 並確認 Plan 版本仍有效；未變更的已核准 Plan 不需要再核准一次。
