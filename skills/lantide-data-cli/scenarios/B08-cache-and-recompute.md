# B08 快取與重算

**目標**：查清楚一個快取表是怎麼算出來的、目前結果是什麼，以及什麼時候該用 Source Run 重建上游。
**連線**：讀取 Observe 以上；執行需要 Execute 或 Admin。需要已綁定的 work。
**工具**：[`get_cache_source`](../tools/get_cache_source.md)、[`run_sql_tab`](../tools/run_sql_tab.md)、[`source_run_sql_tab`](../tools/source_run_sql_tab.md)、[`sql_tab_result`](../tools/sql_tab_result.md)、[`query_result`](../tools/query_result.md)、[`open_sql_tab`](../tools/open_sql_tab.md)

## 前置條件

- 知道快取表的名稱或分頁 id；不確定就先 `show_tables '{"source_kind":"cache"}'`。
- 分清楚三種識別：`tab_id`（persist tab UUID 或 `agent_qr_*`）、`cache_name`（快取表名／分頁標題）、`result_id`（`qr_*`，釘住某一次執行）。

## 流程

1. 讀快取的來源 SQL。三個識別**只能給一個**。

```bash
bash ./lantide.sh call get_cache_source '{"cache_name":"monthly_revenue"}' --work review
bash ./lantide.sh call get_cache_source '{"result_id":"<result_id>"}' --work review
```

`query_result` 的 `sql` 不見了（已溢出或過期）但快取還在時，用它補回來源。

2. 讀結果。最新結果與釘住的結果是兩個不同的問題。

```bash
bash ./lantide.sh call sql_tab_result '{"tab_id":"<tab_id>","limit":100}' --work review
bash ./lantide.sh call query_result '{"result_id":"<result_id>"}' --work review
```

`sql_tab_result` 讀分頁**最新**一次執行的快取；`query_result` 讀某一次執行。

3. 決定要不要重建上游。

```bash
bash ./lantide.sh call run_sql_tab '{"tab_id":"<tab_id>"}' --work review --expect-workspace sales
bash ./lantide.sh call source_run_sql_tab '{"tab_id":"<tab_id>"}' --work review --expect-workspace sales
```

`run_sql_tab` 是普通 Run：用目前的輸入與快取，**不會**重跑上游。`source_run_sql_tab` 是 Source Run：依拓撲順序重跑上游 persist tab，再跑目標分頁；它不適用 Agent 建立的快取。

4. 重建後檢查實際節點結果。

```bash
bash ./lantide.sh call open_sql_tab '{"tab_id":"<tab_id>","include_lineage":true}' --work review
bash ./lantide.sh call sql_tab_result '{"tab_id":"<tab_id>","limit":100}' --work review
bash ./lantide.sh call list_query_steps '{"include_sql":true,"limit":20}' --work review
```

正式 Source Run 的回執會帶 `source_run_snapshot`（完整 DAG 與各節點執行時 SQL）；`list_query_steps` 只給 `snapshot_summary`。

## 分支

| 情況 | 怎麼做 |
| --- | --- |
| 使用者說「數字變了」 | 先確認上游快取是否過期；普通 Run 不會更新它，要用 Source Run |
| 拖入的是 `cached_table` token | 它釘住 `result_id`：`get_cache_source(result_id)` + `query_result(result_id)`；不要用 `sql_tab_result(tab_id)`，那讀的是最新結果 |
| 快取範圍 | 是動態的；沒有 `result_id` 的快取沒有釘住任何一次執行 |
| Agent 快取（`agent_qr_*`） | 不是 Source Run 的目標；要看來源用 `get_cache_source`，要重跑就重發原本的 `run_query` |
| 回 `TAB_CACHE_NOT_READY` | 還沒物化完成；先跑分頁或等它完成 |
| 正式執行中 | 兩種執行都要 `purpose`；正式步驟還要 `execution_plan_ref`（[C03](C03-formal-sql.md)） |
| SQL Server 上游 | 上游階段是單一來源的 DuckDB 相容 SQL（`alias.schema.object`）；大型遠端結果的警告用 `large_remote_warning_ids` 帶回 |
| Observe 連線 | 可讀；不能執行 |

## GUI 地標

- **Cached** 側邊欄：快取表名稱與分頁標題的對照。
- SQL 分頁編輯器：Source Run 後可對照各節點的 SQL。

## 完成

- `get_cache_source` 對所給的那一個識別回出來源 SQL。
- Source Run 回執 `status` 為 ok，且每個節點的結果都看過。
- `sql_tab_result` 反映的是剛剛那次執行。
- 對使用者的說法與實際用的執行方式一致（普通 Run 或 Source Run）。

## 未完成

- 用 `run_sql_tab` 卻宣稱上游已重建。
- 用 `sql_tab_result` 回答「某一次歷史執行」的問題。
- Source Run 在上游節點失敗，卻把目標分頁的舊結果當成新的。
- 給了多於一個識別給 `get_cache_source`，或快取已不存在卻仍引用。

## 相關

- [B07 SQL 分頁](B07-sql-tabs.md)、[B06 探索查詢](B06-exploration.md)、[B03 資料庫連線](B03-database-connections.md)
- [C03 正式 SQL 與證據](C03-formal-sql.md)、[C06 證據鏈](C06-evidence-lineage.md)、[產物與介面](../concepts/artifacts-and-surfaces.md)
