# B09 統計分析

**目標**：在 Lantide 內執行統計檢定、模型、趨勢、預測、分群或異常偵測，並讓方法與假設先被使用者確認。
**連線**：Execute 或 Admin。需要已綁定的 work。
**工具**：[`run_descriptive_stats`](../tools/run_descriptive_stats.md)、[`run_ttest`](../tools/run_ttest.md)、[`run_chi_square`](../tools/run_chi_square.md)、[`run_proportion_test`](../tools/run_proportion_test.md)、[`run_correlation`](../tools/run_correlation.md)、[`run_regression`](../tools/run_regression.md)、[`run_ts_decompose`](../tools/run_ts_decompose.md)、[`run_forecast`](../tools/run_forecast.md)、[`run_trend_test`](../tools/run_trend_test.md)、[`run_clustering`](../tools/run_clustering.md)、[`run_anomaly_detection`](../tools/run_anomaly_detection.md)

## 前置條件

- 已經有能餵給統計工具的 SQL（可引用快取表）；表名與欄位以 [B01](B01-schema.md) 為準。
- 已載入方法論：`load_skill` `lantide:statistical-analysis`，再讀它指名的適用資源。
- 還沒決定方法前，先用描述統計建立筆數、分布、缺值、離散、偏態與資料合理性。

## 流程

1. 找到能力並看契約。統計能力在目錄外，`invocation` 為 `write`。

```bash
bash ./lantide.sh call load_skill '{"skill_id":"lantide:statistical-analysis"}' --work review
bash ./lantide.sh describe run_ttest --work review
bash ./lantide.sh call search_capabilities '{"query":"compare average revenue between two independent customer groups","domain":"statistics"}' --work review
```

2. 和使用者確認**精確方法、欄位、filter、對立假設、期間與其他假設**。方法不支援時要和使用者做決定，不要自己發明參數。

3. 第一次呼叫不帶 `_approval_ack`。回執會是 `pending_approval`（`EXECUTE_APPROVAL_REQUIRED`），退出碼 `2`。

```bash
bash ./lantide.sh call run_ttest '{"sql":"SELECT plan, revenue FROM \"cohort\"","value_column":"revenue","group_column":"plan","alternative":"two-sided"}' --work review --expect-workspace sales
```

4. 使用者明確確認後，用**完全相同的參數**加 `"_approval_ack": true` 重試。

```bash
bash ./lantide.sh call run_ttest '{"sql":"SELECT plan, revenue FROM \"cohort\"","value_column":"revenue","group_column":"plan","alternative":"two-sided","_approval_ack":true}' --work review --expect-workspace sales
```

5. 要讓結果成為正式證據時，帶 `read_plan` 的 `formal_evidence_ref_template`（[C03](C03-formal-sql.md)）；其餘必填欄位以 `describe` 為準。

可用工具與主要參數（以 `describe` 為準）：

| 工具 | 必填 | 選填 |
| --- | --- | --- |
| `run_descriptive_stats` | `sql`、`columns_to_analyze`（最多 20 個數值欄） | `include_correlation` |
| `run_ttest` | `sql`、`value_column`、`group_column`（恰好兩組） | `paired`、`alternative`（`two-sided`／`less`／`greater`） |
| `run_chi_square` | `sql`、`column_a`、`column_b` | — |
| `run_proportion_test` | `successes_a`、`total_a`、`successes_b`、`total_b` | `sql`（回傳各組彙總）、`alternative`（`two-sided`／`smaller`／`larger`） |
| `run_correlation` | `sql`、`column_x`、`column_y` | `method`（`pearson`／`spearman`）、`confidence_level` |
| `run_regression` | `sql`、`target_column`、`feature_columns` | `method`（`linear`／`logistic`） |
| `run_ts_decompose` | `sql`、`date_column`、`value_column` | `period`、`model`（`additive`／`multiplicative`） |
| `run_forecast` | `sql`、`date_column`、`value_column` | `periods`、`method`（`auto`／`ets`／`arima`）、`seasonal_period`、`confidence_level` |
| `run_trend_test` | `sql`、`date_column`、`value_column` | `alpha` |
| `run_clustering` | `sql`、`feature_columns` | `method`（`kmeans`／`dbscan`）、`n_clusters`、`eps`、`min_samples` |
| `run_anomaly_detection` | `sql`、`value_columns` | `method`（`zscore`／`iqr`／`isolation_forest`）、`threshold`、`contamination`、`max_anomalies` |

時間序列類的 `sql` 要依日期排序；`dbscan` 需要 `eps`。

## 分支

| 情況 | 怎麼做 |
| --- | --- |
| 使用者還沒確認 | 不要帶 `_approval_ack`；把方法與假設列出來問 |
| 退出碼 `2` | 這是流程的一部分：確認後以相同參數重試，不要換方法繞過 |
| 方法或參數不被支援 | 回到步驟 2 做決定；不要用近似工具冒充 |
| 結果要進 Report | 先有已核准的 Plan，帶 `execution_plan_ref`；否則它只是探索 |
| Observe 連線 | 不能執行；只能讀既有結果 |
| Project changes = Block | 統計執行不受影響 |
| 分群結果 | 視為假設：檢查大小、輪廓、分離與穩定性，並說明可行動的行為差異 |
| 異常結果 | 是排序訊號，不是原因；用資料新鮮度、埋點、組成與已知業務事件驗證後才下判斷 |

## GUI 地標

- 右側 **External MCP Activity**：統計呼叫的 tool call 卡片與核准狀態。
- Plan 的 **Progress**：正式步驟的紀錄。

## 完成

- 使用者確認的方法、欄位、filter、對立假設與期間，和實際送出的參數一致。
- 重試後回執 `status` 為 ok，並帶統計結果。
- 正式用途時，呼叫帶了 `execution_plan_ref`，且 Plan 的 Steps 看得到。

## 未完成

- 沒有使用者確認就帶 `_approval_ack: true`。
- 待核准後改了參數再重試。
- 停在 `pending_approval`（退出碼 `2`）卻已向使用者回報結果。
- 把分群標籤說成天然族群，或把異常說成原因。
- 沒有 Plan 卻宣稱統計結果是正式證據。

## 相關

- [B06 探索查詢](B06-exploration.md)、[B11 埋點資料校驗](B11-instrumentation-validation.md)
- [C01 撰寫 Plan](C01-plan-authoring.md)、[C03 正式 SQL 與證據](C03-formal-sql.md)、[證據與血緣](../concepts/evidence-and-lineage.md)
