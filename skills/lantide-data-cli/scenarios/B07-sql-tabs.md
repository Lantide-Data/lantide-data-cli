# B07 SQL 分頁

**目標**：把值得重用的 SQL 存成可審閱的分頁，修改它、執行它，並讀回最新結果。
**連線**：讀取 Observe 以上；建立、修改、執行需要 Execute 或 Admin。需要已綁定的 work。
**工具**：[`list_projects`](../tools/list_projects.md)、[`list_sql_tab`](../tools/list_sql_tab.md)、[`open_sql_tab`](../tools/open_sql_tab.md)、[`create_sql_tab`](../tools/create_sql_tab.md)、[`edit_sql_tab`](../tools/edit_sql_tab.md)、[`run_sql_tab`](../tools/run_sql_tab.md)、[`sql_tab_result`](../tools/sql_tab_result.md)

## 前置條件

- 表名來自 `show_tables`（[B01](B01-schema.md)）。
- 要掛到專案時，先知道 `project_id`（`list_projects`）。
- 分頁內容必須是**單一 SQL 敘述**；多敘述在執行時會失敗。

## 流程

1. 列出分頁。回傳包含已封存的項目，每筆有 `archived`；不包含暫存分頁與 Markdown 分頁。

```bash
bash ./lantide.sh call list_sql_tab '{"project_id":"sales-analysis","include_sql_preview":true,"limit":50}' --work review
```

`project_id` 與 `project_name` 互斥；帶 `project_id` 時可用 `include_unscoped` 一併列出沒有專案的舊分頁。

2. 讀一個分頁的完整 SQL 與 metadata。預設在背景開啟，不會搶走使用者的編輯器。

```bash
bash ./lantide.sh call open_sql_tab '{"tab_id":"<tab_id>","include_lineage":true}' --work review
```

`include_lineage` 只從目前保存的 SQL 推上下游，不會跑查詢；要看 `scan_complete` 與 `truncated`。

3. 建立分頁。

```bash
bash ./lantide.sh call create_sql_tab '{"name":"monthly_revenue","content":"SELECT month, SUM(amount) AS revenue FROM \"orders.xlsx\".\"Sheet1\" GROUP BY month","project_id":"sales-analysis","label":"月營收彙總"}' --work review --expect-workspace sales
```

4. 修改分頁。`content` 與 `label` 至少給一個，沒給的欄位保持原狀。

```bash
bash ./lantide.sh call edit_sql_tab '{"tab_id":"<tab_id>","content":"SELECT month, region, SUM(amount) AS revenue FROM \"orders.xlsx\".\"Sheet1\" GROUP BY month, region"}' --work review --expect-workspace sales
```

`tab_name` 可改名，但不會改寫下游 SQL。`action` 為 `update`（預設）或 `delete`。若回執說結構影響已暫存，先看 impact，再只帶 `tab_id` 與 `confirmation_id` 套用；過期或失效的票要重新評估。

5. 執行並讀回最新結果。

```bash
bash ./lantide.sh call run_sql_tab '{"tab_id":"<tab_id>"}' --work review --expect-workspace sales
bash ./lantide.sh call sql_tab_result '{"tab_id":"<tab_id>","limit":50}' --work review
```

執行會物化出以分頁標題為名的快取表，其他 SQL 可用 `FROM` 引用。要重建上游依賴鏈用 [B08](B08-cache-and-recompute.md) 的 Source Run。

## 分支

| 情況 | 怎麼做 |
| --- | --- |
| 正式執行中 | `run_sql_tab` 要帶 `purpose`（最多 40 字）與 `execution_plan_ref`（[C03](C03-formal-sql.md)） |
| Plan 宣告的 `persist_tab_dag` pipeline stage | 新分頁必填 `label`：`plan:<canonical executing plan file> · <短描述>`，例如 `plan:01_plan.md · step:02 · Build customer cohort`；不要用 `report:` 開頭，也不要沒事改既有分頁的 label |
| 多敘述 SQL | 拆成多個分頁；單一敘述的結尾分號可以留 |
| 只想改 label | 只帶 `tab_id` 與 `label`；空字串清除 label |
| 要讓使用者看分頁 | `open_sql_tab` 加 `gui_bring_front: true` |
| SQL Server 上游 | 上游階段用單一來源的 DuckDB 相容 SQL（`alias.schema.object`），優先用 persist tab（[B03](B03-database-connections.md)） |
| Observe 連線 | 可讀；不能建立、修改或執行 |
| Project changes = Block | `create_sql_tab`／`edit_sql_tab` 會回 `PROJECT_WRITE_BLOCKED`；請使用者切回 Allow 後重試 |

## GUI 地標

- SQL 分頁編輯器：使用者要審閱時，用 `gui_bring_front: true` 帶到前景。
- 右側 **External MCP Activity**：建立、修改、執行的 tool call 卡片。

## 完成

- `list_sql_tab` 出現該分頁，`name`、`label`、`project_id` 與預期一致。
- `open_sql_tab` 讀回的 `content` 與寫入的 SQL 相同。
- `run_sql_tab` 回執 `status` 為 ok；`sql_tab_result` 用同一個 `tab_id` 讀得到資料列。

## 未完成

- 編輯只到暫存階段，沒有第二次 `tab_id` + `confirmation_id` 的套用呼叫。
- 分頁內容含多敘述。
- `run_sql_tab` 回錯誤，或 `sql_tab_result` 用錯 `tab_id`（優先用快取資料的 persist tab id）。
- 正式執行時漏了 `purpose`，或把分頁當成已執行的證據。

## 相關

- [B01 讀 schema](B01-schema.md)、[B06 探索查詢](B06-exploration.md)、[B08 快取與重算](B08-cache-and-recompute.md)
- [C03 正式 SQL 與證據](C03-formal-sql.md)、[產物與介面](../concepts/artifacts-and-surfaces.md)
