# B01 讀 schema

**目標**：列出工作區裡可查詢的表與來源，讀出指定表的欄位定義，並確認每個名稱在 SQL 裡該怎麼寫。
**連線**：Observe 以上；需要已綁定的 work（All workspaces 連線先完成 [A03](A03-locate-and-switch-workspace.md)）。
**工具**：[`show_tables`](../tools/show_tables.md)、[`read_schema`](../tools/read_schema.md)

## 前置條件

- `status` 回報的 `workspace_id` 就是你要看的工作區。
- 知道要看哪一類來源；不確定就先整個工作區列出。

## 流程

1. 列出整個工作區。回執的 `tables[]` 會標出種類：資料檔、快取表、外部資料庫表、`mcp_source`（線上的 MCP 來源）、`mcp_materialized`（已拉下來的快照）。

```bash
bash ./lantide.sh call show_tables --work review
```

2. 只看某一個來源時，帶 `source_kind` 與該來源的識別欄位。

```bash
bash ./lantide.sh call show_tables '{"source_kind":"initial_folder","binding":"D:/data/sales"}' --work review
bash ./lantide.sh call show_tables '{"source_kind":"folder","alias":"archive","source_id":"<source_id>","binding":"<binding>"}' --work review
bash ./lantide.sh call show_tables '{"source_kind":"cloud_folder","alias":"lake","source_id":"<source_id>","binding":"<binding>"}' --work review
bash ./lantide.sh call show_tables '{"source_kind":"external_db","alias":"erp","connection_id":"<connection_id>"}' --work review
bash ./lantide.sh call show_tables '{"source_kind":"cache"}' --work review
bash ./lantide.sh call show_tables '{"source_kind":"mcp","alias":"warehouse"}' --work review
```

`folder`、`cloud_folder`、`external_db`、`mcp` 必須帶 `alias`。`binding` 是來源登記的位置快照，只用來比對，不是掃描路徑。`connection_id` 只用來核對身分，**不是 SQL 名稱**。

3. 清單太長時回執會有 `truncated: true` 與 `next_cursor`；帶 `cursor` 繼續讀到 `truncated` 為 false。

```bash
bash ./lantide.sh call show_tables '{"source_kind":"folder","alias":"archive","source_id":"<source_id>","binding":"<binding>","cursor":"<next_cursor>"}' --work review
```

4. 把 `show_tables` 回傳的表名**原樣**放進 `table_names`；一次可以給多張。

```bash
bash ./lantide.sh call read_schema '{"table_names":["\"orders.xlsx\".\"Sheet1\"","\"archive\".\"2025.csv\""]}' --work review
```

回傳的是 ANSI `CREATE TABLE` 文字，**只供閱讀**，不是可執行的 SQL。之後寫查詢時用同一個名稱（見 [B06](B06-exploration.md)）。

## 分支

| 情況 | 怎麼做 |
| --- | --- |
| `type=mcp_source` | 線上來源，不能用 `run_query` 直接查；先用 [B05](B05-remote-refresh.md) 拉成 `mcp_materialized` |
| `type=mcp_materialized` | 已落地的快照，可以查；欄位以 `read_schema` 為準 |
| 外部資料庫 | 名稱是 `alias.schema.object`；SQL Server 的限制見 [B03](B03-database-connections.md) |
| 快取表 | 範圍是動態的；要看來源 SQL 用 `get_cache_source`（[B08](B08-cache-and-recompute.md)） |
| 檔案從磁碟被刪除或改名 | 來源登記還在，可能顯示 Source not found；這是使用者的 GUI 動作（見下） |
| Observe 連線 | 可以讀；不能執行查詢 |
| 未綁定 | `WORKSPACE_SELECTION_REQUIRED`；先 [A03](A03-locate-and-switch-workspace.md) |
| 退出碼 `4` | 名稱或範圍不對；用 `describe show_tables` 核對參數 |

## GUI 地標

- **Data** 側邊欄：已索引的檔案與來源狀態。
- `source(s) need attention`：**Clear**／**Clear all**。這是使用者的動作，沒有對應的 MCP 工具；清除後保留檔案、SQL 分頁、查詢歷史與資料夾綁定。
- 單檔 **Relocate**、資料夾 **Locate folder**：重新定位或重綁。同磁碟的改名與移動由 Lantide 自動追蹤；同路徑覆寫後請 Refresh 再讀目前版本。

## 完成

- `show_tables` 回執 `status` 為 ok，`truncated` 為 false（或已翻完所有 `next_cursor`）。
- `read_schema` 對 `table_names` 裡每個名稱都回出欄位定義。
- 每個名稱都來自 `show_tables`，不是自己拼的。

## 未完成

- 只讀了第一頁，`truncated` 仍是 true。
- `read_schema` 回錯誤（找不到表、種類不符）。
- 來源顯示 Source not found 而未處理。
- 把 `connection_id`、`source_id` 或 label 當成 SQL 名稱寫進查詢。

## 相關

- [B06 探索查詢](B06-exploration.md)、[B03 資料庫連線](B03-database-connections.md)、[B05 遠端探索與刷新](B05-remote-refresh.md)、[B08 快取與重算](B08-cache-and-recompute.md)
- [A04 解讀拖入的物件](A04-dropped-object.md)、[產物與介面](../concepts/artifacts-and-surfaces.md)
