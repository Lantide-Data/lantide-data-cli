# B10 結果匯出

**目標**：把一次已完成的查詢結果，存到使用者確認過的本機路徑，並讓存檔過程可被核對。
**連線**：Execute（存檔走 GUI 核准）或 Admin（直接存檔）。需要已綁定的 work。
**工具**：[`stage_result_export`](../tools/stage_result_export.md)、[`get_staged_result_export`](../tools/get_staged_result_export.md)、[`save_staged_result_export`](../tools/save_staged_result_export.md)

## 前置條件

- 有一個已完成的 `result_id`（來自 `run_query` 或 `run_sql_tab`）。
- 使用者已確認**完整的本機目的地路徑**，副檔名與 `format` 相符。沒有確認就不要 stage。
- 知道這筆結果的性質：是否含敏感欄位、是否很大。

## 流程

1. Stage。這會建立一筆 durable 的匯出紀錄並回傳 `export_id`；它還不會寫出目的地。

```bash
bash ./lantide.sh call stage_result_export '{"query_result_id":"<result_id>","format":"csv","suggested_destination":"D:\\exports\\region_revenue.csv","idempotency_key":"export-region-revenue-2026-12-12"}' --work review --expect-workspace sales
```

`format` 為 `csv`、`xlsx`、`tsv`、`jsonl`、`parquet`。`artifact_refs` 可附 Plan／Report 作為出處；`idempotency_key` 只用來重試同一個 stage 請求。內容較長或含敏感值時，參數改用私有 `@file` 或 stdin。

2. 用有上限的退避輪詢（例如 1 秒、2 秒、4 秒，設上限），直到 `state` 為 `ready`。不要 busy-loop，也不要在 staging 期間重新 stage 同一筆結果。

```bash
bash ./lantide.sh call get_staged_result_export '{"export_id":"<export_id>"}' --work review
```

3. 存檔。只接受 `export_id`；目的地在 stage 時就固定，**不能**在存檔時換路徑。

```bash
bash ./lantide.sh call save_staged_result_export '{"export_id":"<export_id>","idempotency_key":"save-region-revenue-2026-12-12"}' --work review --expect-workspace sales
```

- **Execute**：建立一筆 GUI Admin 核准（回 `pending_approval`，退出碼 `2`）；`idempotency_key` 必填，只用於這一次存檔的重試。
- **Admin**：先在對話確認意圖，再直接寫入；回執會帶安全警告與 audit id。

4. 確認結果。

```bash
bash ./lantide.sh call get_staged_result_export '{"export_id":"<export_id>"}' --work review
```

## 分支

| 情況 | 怎麼做 |
| --- | --- |
| `state` 還是 `staging` | 繼續輪詢；不能送審也不能存檔 |
| `state` 為 `failed` | 看回執的錯誤；中斷過的匯出可用 `recheck: true` 重新檢查，不重放寫入 |
| `state` 為 `expired` | 這筆已過期；重新 stage，並再次確認目的地 |
| `retry_blocked` | 不要重試同一筆；依回執的錯誤處理 |
| 使用者要換目的地 | 重新 stage 一筆新的；存檔工具不接受另一個路徑 |
| 結果很大 | 先告知使用者列數與格式；確認後再 stage |
| 要連到 Plan 或 Report | `stage_result_export` 可帶 `execution_plan_ref` 或 `post_execution_report_ref`（兩者互斥），否則它只是未連結的匯出 |
| 要匯出 HTML Report | 走 [C10](C10-delivery.md) 的 HTML 匯出流程 |

## GUI 地標

- 右側 **Save History**：`Preparing`、`Ready to save`、`Saved`、失敗或過期。
- 頂端 **Pending Admin approvals**：Execute 連線的存檔核准。

## 完成

- `get_staged_result_export` 的 `state` 為 `saved`。
- 使用者能在確認過的目的地看到檔案。
- **Save History** 顯示同一筆為 `Saved`。

## 未完成

- `state` 仍在 `staging` 或 `ready`，沒有存檔。
- Execute 連線的存檔還停在 `pending_approval`（退出碼 `2`）。
- 目的地不是使用者確認的那個路徑，或副檔名與 `format` 不符。
- staging 期間重複 stage，或對 `failed`／`expired` 的匯出直接再存檔。
- 把 `ready` 說成已存檔。

## 相關

- [B06 探索查詢](B06-exploration.md)、[B07 SQL 分頁](B07-sql-tabs.md)、[C10 交付](C10-delivery.md)
- [核准與生命週期](../concepts/approval-and-lifecycle.md)、[GUI 地標](../concepts/gui-landmarks.md)
