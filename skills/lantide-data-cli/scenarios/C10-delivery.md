# C10 交付

**目標**：把查詢結果或 HTML Report 存到使用者確認的本機位置，或在 Report 上記錄外部交付指標。
**連線**：Execute 或 Admin。
**工具**：[`stage_result_export`](../tools/stage_result_export.md)、[`get_staged_result_export`](../tools/get_staged_result_export.md)、[`save_staged_result_export`](../tools/save_staged_result_export.md)、[`stage_html_report_export`](../tools/stage_html_report_export.md)、[`get_staged_html_export`](../tools/get_staged_html_export.md)、[`save_staged_html_export`](../tools/save_staged_html_export.md)、[`request_html_report_export`](../tools/request_html_report_export.md)、[`list_external_deliveries`](../tools/list_external_deliveries.md)、[`link_external_delivery`](../tools/link_external_delivery.md)、[`update_external_delivery`](../tools/update_external_delivery.md)、[`unlink_external_delivery`](../tools/unlink_external_delivery.md)、[`open_artifact`](../tools/open_artifact.md)

## 前置條件

- `status` 的 `context_identity.bound_workspace` 是目標工作區。
- 要交付的結果有 `result_id`（來自 `run_query`／`run_sql_tab`），或 managed HTML Report 已存在。
- 使用者已確認**完整的本機目的地路徑**；副檔名要與格式相符。stage 之後目的地不能更換。
- 知道 Execute 連線的存檔要經 GUI 核准，Admin 連線直接存檔並留 audit。

## 流程

1. **結果檔**。stage 一次，輪詢到 ready，再存檔。

```bash
bash ./lantide.sh call stage_result_export '{"query_result_id":"<result_id>","format":"csv","suggested_destination":"D:\\deliveries\\sales-2026-12.csv","idempotency_key":"stage-sales-20261212"}' --work review --expect-workspace sales
bash ./lantide.sh call get_staged_result_export '{"export_id":"<export_id>"}' --work review
bash ./lantide.sh call save_staged_result_export '{"export_id":"<export_id>"}' --work review --expect-workspace sales
```

`format` 可選 `csv`、`xlsx`、`tsv`、`jsonl`、`parquet`。輪詢用有界退避（例如 1 秒、2 秒、4 秒，上限封頂）直到 `state` 為 `ready`；staging 期間不送審也不存檔。`save_staged_result_export` 只接受 `export_id`。

2. **HTML 檔**。

```bash
bash ./lantide.sh call stage_html_report_export '{"project_id":"sales-analysis","report_file_name":"01_report.md","destination":"D:\\deliveries\\01_report.html","idempotency_key":"stage-html-01-20261212"}' --work review --expect-workspace sales
bash ./lantide.sh call get_staged_html_export '{"export_id":"<export_id>"}' --work review
bash ./lantide.sh call save_staged_html_export '{"export_id":"<export_id>"}' --work review --expect-workspace sales
```

`report_file_name` 用來源 Markdown Report 的名字。`request_html_report_export` 是相容的一次呼叫流程（stage 後直接進入存檔）；需要分開觀察狀態時用上面三步。

3. **外部位置指標**。先讀目前 revision，再寫入。

```bash
bash ./lantide.sh call list_external_deliveries '{"project_id":"sales-analysis","file_name":"01_report.md"}' --work review
bash ./lantide.sh call link_external_delivery '{"project_id":"sales-analysis","file_name":"01_report.md","provider":"p4","label":"P4 歸檔","location":"//depot/analysis/sales/01_report.md","expected_revision":0,"idempotency_key":"link-p4-01-20261212"}' --work review --expect-workspace sales
bash ./lantide.sh call update_external_delivery '{"project_id":"sales-analysis","file_name":"01_report.md","delivery_id":"<delivery_id>","location":"//depot/analysis/sales/01_report_v2.md","expected_revision":1}' --work review --expect-workspace sales
bash ./lantide.sh call unlink_external_delivery '{"project_id":"sales-analysis","file_name":"01_report.md","delivery_id":"<delivery_id>","expected_revision":2}' --work review --expect-workspace sales
```

`provider` 可選 `p4`、`km`、`url`、`other`。指標只是 metadata：Lantide 不會開啟、抓取、正規化或驗證該位置；`unlink_external_delivery` 只刪 Lantide 的紀錄，不會動到外部目的地。

4. 讓使用者在 GUI 開啟交付物。

```bash
bash ./lantide.sh call open_artifact '{"type":"report","project_id":"sales-analysis","file_name":"01_report.md"}' --work review
```

## 分支

| 情況 | 處理 |
| --- | --- |
| 還在 staging | 不送審、不存檔；繼續輪詢 |
| `state` 不是 `ready` | 不存檔；失敗或過期就告知使用者後重新 stage（新的 `idempotency_key`） |
| 使用者想換目的地 | stage 之前可以改；stage 之後只能重新 stage |
| Execute 連線 | 存檔會建立一筆 GUI 核准，退出碼 `2`；不要重送同一請求 |
| Admin 連線 | 先在對話確認，直接存檔，保留 audit id |
| 目的地已存在同名檔 | 先問使用者是否覆寫；不要自行決定 |
| 使用者只給 P4／KM／URL | 用 `link_external_delivery` 記錄指標；它不代表檔案已上傳 |
| 使用者要匯出的是 Project | 外部 managed 流程以 Workspace 為單位；Project 匯出交給 GUI，不要改用 Workspace 匯出代替（[D05](D05-portability.md)） |
| 中斷後不確定存檔狀態 | 先 `get_staged_result_export`／`get_staged_html_export`，不要盲目重送 |

## GUI 地標

- 右側 **Save History**：`Preparing`、`Ready to save`、`Saved`、失敗或過期。
- 頂端 **Pending Admin approvals**（Execute 連線）：**Approve**／**Reject**／**Approve all**。
- External MCP Activity：stage、審批與存檔的紀錄。
- Report 分頁工具列 **Export HTML Report**：HTML 的 GUI 匯出入口。

## 完成

- 存檔回執 `status: "ok"`（Admin 直接存檔，或 Execute 的審批已套用）。
- **Save History** 顯示 `Saved`。
- 目的地檔案存在，副檔名與格式相符，路徑就是使用者確認的那一個。
- 外部指標在 `list_external_deliveries` 看得到，`provider`、`label`、`location` 與使用者提供的一致。

## 未完成

- 只有 stage 的 `export_id`，還沒存檔。
- `state` 還在 staging，或停在失敗／過期。
- Execute 連線只有 `pending_approval`，使用者還沒核准。
- 目的地不是使用者確認的路徑。
- 把 `link_external_delivery` 的指標當成「已上傳到外部」。

## 相關

- [產物與介面](../concepts/artifacts-and-surfaces.md)、[GUI 地標](../concepts/gui-landmarks.md)
- [B10 結果匯出](B10-result-export.md)、[C05 結案 Report](C05-closeout-report.md)、[C07 Report 的四種修訂](C07-report-revisions.md)、[C09 HTML Report](C09-html-report.md)
- [D05 可攜性](D05-portability.md)、[D06 審閱與活動](D06-reviews-and-activity.md)
