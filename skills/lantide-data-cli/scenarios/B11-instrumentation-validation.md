# B11 埋點資料校驗

**目標**：在信任一批事件資料之前，先確認它「量得到、量得對、量得齊」：覆蓋、重複、缺漏、新鮮度與分母。
**連線**：Execute 或 Admin（Observe 只能讀 schema 與既有結果）。需要已綁定的 work。
**工具**：[`read_schema`](../tools/read_schema.md)、[`validate_query`](../tools/validate_query.md)、[`run_query`](../tools/run_query.md)、[`query_result`](../tools/query_result.md)、[`run_descriptive_stats`](../tools/run_descriptive_stats.md)、[`run_anomaly_detection`](../tools/run_anomaly_detection.md)、[`record_analysis_note`](../tools/record_analysis_note.md)

## 前置條件

- 產品**沒有**專用的埋點校驗工具；這條流程是用探索查詢與統計工具組合出來的。
- 鎖定需求版本、環境、構建、資料窗口、必測平台／分支，以及預期事件、欄位和分母（使用者或 [Reference](D02-references.md)）。缺一項就說明阻塞；仍可盤點已觀察到的樣本，但不要從欄位名補造驗收口徑。
- 事件表與欄位以 `show_tables`／`read_schema` 為準（[B01](B01-schema.md)）。下面的 SQL 欄位名只是示意。

## 流程

1. 讀事件表的 schema，確認事件名、事件時間、使用者鍵與去重鍵的實際欄位。

```bash
bash ./lantide.sh call read_schema '{"table_names":["<事件表名>"]}' --work review
```

2. 覆蓋與新鮮度：每個事件的名稱、筆數、不重複使用者數、最早與最晚時間。

```bash
bash ./lantide.sh call validate_query '{"sql":"SELECT event_name, COUNT(*) AS n, COUNT(DISTINCT user_id) AS users, MIN(event_time) AS first_seen, MAX(event_time) AS last_seen FROM \"events\" GROUP BY event_name"}' --work review
bash ./lantide.sh call run_query '{"sql":"SELECT event_name, COUNT(*) AS n, COUNT(DISTINCT user_id) AS users, MIN(event_time) AS first_seen, MAX(event_time) AS last_seen FROM \"events\" GROUP BY event_name ORDER BY n DESC","result_label":"event-coverage"}' --work review --expect-workspace sales
```

3. 重複、缺漏與分母：同一去重鍵出現多次、預期事件在某些日期缺席、關鍵欄位為空、各期間分母是否一致。每一項都是一筆獨立的探索查詢，先 `validate_query` 再 `run_query`，並用 `query_result` 讀回 SQL 與結果。

```bash
bash ./lantide.sh call run_query '{"sql":"SELECT event_id, COUNT(*) AS c FROM \"events\" GROUP BY event_id HAVING COUNT(*) > 1 ORDER BY c DESC LIMIT 100","result_label":"event-duplicates"}' --work review --expect-workspace sales
```

4. 將必測分支（如日期 × 平台 × 關鍵事件）與實際觀測逐格對照，標成「已查／未覆蓋／受阻／未復現」。沒有關鍵事件的分支是**未覆蓋或待補測**，不是已量到零交易或 0% 轉換；不要用 `COALESCE` 或補零掩蓋未知。即使其他分支有樣本、Plan 已結案或已出 Report，必測分支缺一個就不能判定驗收通過。要做分布或異常分析時，先確認方法和欄位（[B09](B09-statistics.md)）。

```bash
bash ./lantide.sh call run_descriptive_stats '{"sql":"SELECT n_events FROM \"daily_user_events\"","columns_to_analyze":["n_events"]}' --work review --expect-workspace sales
bash ./lantide.sh call run_anomaly_detection '{"sql":"SELECT dt, n_events FROM \"daily_events\"","value_columns":["n_events"],"method":"iqr"}' --work review --expect-workspace sales
```

5. 把發現記成工作筆記，讓下一個 Agent 接得上。

```bash
bash ./lantide.sh call record_analysis_note '{"project_id":"sales-analysis","kind":"finding","summary":"事件 X 在 12/10 之後筆數歸零，其餘事件正常","reason":"同一期間其他事件仍有量，較像埋點或上游問題而非行為改變","next_step":"向埋點負責人確認 12/10 的版本變更","idempotency_key":"note-event-x-2026-12-12"}' --work review --expect-workspace sales
```

6. 校驗結論若要成為 Report 的依據，必須另走正式 Plan 流程（[C01](C01-plan-authoring.md)–[C05](C05-closeout-report.md)）；探索結果不能直接當證據。

## 分支

| 情況 | 怎麼做 |
| --- | --- |
| 數字怪 | 先檢查 grain、join、晚到資料與分母變動，再談行為 |
| 異常 | 是排序訊號，不是原因；用資料新鮮度、埋點、組成與已知業務事件驗證後才下判斷 |
| 資料品質發現 vs 使用者行為 | 兩者要分開陳述；不要把缺漏說成流失 |
| 事件在線上 MCP 來源 | 先 [B05](B05-remote-refresh.md) 拉成 `mcp_materialized` |
| 預期清單在 Reference | 用 `read_artifact(type="reference")` 讀 canonical 文件；不要從標籤或筆數推論 |
| 使用者只要口頭答案 | 可以只回覆；但有實質發現時仍要記筆記（除非使用者要求不存檔） |
| Project changes = Block | 查詢、schema 與統計不受影響；`record_analysis_note` 仍可寫 |

## GUI 地標

- 右側 **External MCP Activity**：每筆探索查詢與筆記的卡片。
- **Data** 側邊欄：事件表與來源狀態。

## 完成

- 每一項檢查都有對應的 `run_query` 回執（`status` 為 ok）與 `result_id`，`query_result` 讀得回 SQL。
- 覆蓋、重複、缺漏、新鮮度、分母五類都各有一個明確結論（正常或具體異常）。
- 實質發現已用 `record_analysis_note` 記錄。
- 對使用者的說法已標明這些是探索結果，不是 Report 證據。

## 未完成

- 只在聊天裡看過數字，沒有可回讀的查詢。
- 把探索數字寫成 Report 的關鍵依據。
- 把異常直接說成原因，或把資料品質問題說成使用者行為。
- 沒檢查分母或晚到資料就比較期間。
- 有實質發現卻沒記筆記，下一個 Agent 無法接續。

## 相關

- [B01 讀 schema](B01-schema.md)、[B06 探索查詢](B06-exploration.md)、[B09 統計分析](B09-statistics.md)
- [D02 Reference](D02-references.md)、[D03 工作筆記與 Skill](D03-work-notes-and-skills.md)、[證據與血緣](../concepts/evidence-and-lineage.md)
