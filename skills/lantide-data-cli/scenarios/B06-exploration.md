# B06 探索查詢

**目標**：在不做正式計畫的情況下先看數字：驗證 SQL、執行查詢、讀回結果，並清楚標示這些結果不是 Report 證據。
**連線**：Execute 或 Admin。需要已綁定的 work。
**工具**：[`validate_query`](../tools/validate_query.md)、[`run_query`](../tools/run_query.md)、[`query_result`](../tools/query_result.md)、[`list_query_steps`](../tools/list_query_steps.md)

## 前置條件

- 表名來自 `show_tables`（[B01](B01-schema.md)），不是自己拼的。
- 查詢的範圍是本機檔案、快取表、外部 SQL 資料庫與 `mcp_materialized` 快照。線上 MCP 來源（`type=mcp_source`）不在範圍內。
- 知道這次只是探索：呼叫裡**不放** `execution_plan_ref`。

## 流程

1. 先驗證。它以 `LIMIT 0` 執行，只回 ok 或錯誤，沒有資料列；不要拿它做分析。

```bash
bash ./lantide.sh call validate_query '{"sql":"SELECT region, SUM(amount) AS revenue FROM \"orders.xlsx\".\"Sheet1\" GROUP BY region"}' --work review
```

2. 執行查詢。

```bash
bash ./lantide.sh call run_query '{"sql":"SELECT region, SUM(amount) AS revenue FROM \"orders.xlsx\".\"Sheet1\" GROUP BY region","result_label":"probe-region-revenue"}' --work review --expect-workspace sales
```

回執會有 `result_id`、最多 200 筆預覽列，以及條件性的 `cached_table_name`。`materialize` 省略時由系統判斷；輕量的單表 `LIMIT` 探測不會物化。

3. 讀回結果與這段對話的步驟。

```bash
bash ./lantide.sh call query_result '{"result_id":"<result_id>"}' --work review
bash ./lantide.sh call list_query_steps '{"include_sql":true,"limit":20}' --work review
```

`query_result` 省略 `result_id` 會讀最新一筆；要重現特定一步就帶 id。`list_query_steps` 的 `auto_pitfalls` 是未確認草稿，驗證後才有意義。

4. 值得重用的 SQL 存成分頁（[B07](B07-sql-tabs.md)）；要成為正式證據就走 [C01](C01-plan-authoring.md)–[C03](C03-formal-sql.md)。

## 分支

| 情況 | 怎麼做 |
| --- | --- |
| 回 `PLAN_STEPS_NOT_RECORDED` | 查詢成功，但它是探索、Steps 沒更新；要正式記錄就重讀 Plan，帶 `execution_plan_ref` 與 `purpose` 重跑（[C03](C03-formal-sql.md)） |
| 回 `REPORT_LINEAGE_NOT_CAPTURED` | 結果沒連到任何 Report；只有使用者要求改**已結案** Report 時才帶 `post_execution_report_ref` |
| 目標是線上 MCP 來源 | `run_query` 不適用；先 [B05](B05-remote-refresh.md) 拉成 `mcp_materialized` |
| SQL Server 跨來源 | 混用會回 `SQLSERVER_CROSS_SOURCE_REQUIRES_MATERIALIZATION`；改兩步（[B03](B03-database-connections.md)） |
| 遠端結果很大 | 回 `SQLSERVER_LARGE_REMOTE_WARNING_REQUIRED` 與 `warning_id`；使用者確認後帶 `acknowledge_large_remote_result` 與 `large_remote_warning_id` 重試 |
| `validate_query` 回 `complexity_hint` | 先簡化或拆成較小的草稿步驟再審 |
| Observe 連線 | 不能執行查詢；只能讀既有結果（`query_result`） |
| 退出碼 `3` | 沒有已綁定的 work；先 [A03](A03-locate-and-switch-workspace.md) 或 [A05](A05-resume-work.md) |

## GUI 地標

- 右側 **External MCP Activity**：這次 `run_query` 的 tool call 卡片與結果摘要。
- 存成分頁後可在 SQL 分頁編輯器裡看同一段 SQL。

## 完成

- `validate_query` 回 ok。
- `run_query` 回執 `status` 為 ok，並帶 `result_id`。
- `query_result` 用同一個 `result_id` 讀回 `sql` 與預覽列。
- 呼叫參數裡沒有 `execution_plan_ref`；若回執有警告，已照分支處理。

## 未完成

- `validate_query` 回錯誤卻仍執行。
- `run_query` 回錯誤，或 `result_id` 對不上 `query_result` 讀的那筆。
- 把探索結果寫成 Report 的關鍵數字或宣稱「已有正式證據」。
- 忽略 `PLAN_STEPS_NOT_RECORDED`／`REPORT_LINEAGE_NOT_CAPTURED`。
- 對 `type=mcp_source` 跑 `run_query`。

## 相關

- [B01 讀 schema](B01-schema.md)、[B07 SQL 分頁](B07-sql-tabs.md)、[B08 快取與重算](B08-cache-and-recompute.md)、[B09 統計分析](B09-statistics.md)
- [C03 正式 SQL 與證據](C03-formal-sql.md)、[證據與血緣](../concepts/evidence-and-lineage.md)
