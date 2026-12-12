# B03 資料庫連線

**目標**：把外部資料庫接進工作區、維護它的連線狀態與 schema，並知道哪些 SQL 寫法在該資料庫上可行。
**連線**：Execute 或 Admin；`admin_test_connection` 與 `admin_attach_connection` 只有 Admin。需要已綁定的 work。
**工具**：[`admin_list_connections`](../tools/admin_list_connections.md)、[`admin_preview_sqlserver_connection`](../tools/admin_preview_sqlserver_connection.md)、[`admin_create_sqlserver_connection`](../tools/admin_create_sqlserver_connection.md)、[`admin_rebind_sqlserver_credential`](../tools/admin_rebind_sqlserver_credential.md)、[`admin_test_connection`](../tools/admin_test_connection.md)、[`admin_attach_connection`](../tools/admin_attach_connection.md)、[`admin_reconnect_connection`](../tools/admin_reconnect_connection.md)、[`admin_detach_connection`](../tools/admin_detach_connection.md)、[`admin_remove_connection`](../tools/admin_remove_connection.md)、[`admin_read_connection_schema`](../tools/admin_read_connection_schema.md)、[`admin_refresh_connection_schema`](../tools/admin_refresh_connection_schema.md)

## 前置條件

- 已從使用者拿到連線資訊：`alias`、主機、port、資料庫、帳號；SQL Server 另需 `deployment`（`sqlserver` 或 `azure_sql`）。
- 密碼由使用者提供。Admin 連線可一次性代傳，**不要放在命令列**，改用私有的 `@file` 或 stdin；Execute 連線一律在 GUI 輸入。
- Admin 連線要先在對話確認意圖。

## 流程

1. 列出目前的連線。

```bash
bash ./lantide.sh call admin_list_connections --work review
```

2. SQL Server／Azure SQL：preview 不接受密碼；用回傳的 `preview_id` 建立連線。

```bash
bash ./lantide.sh call admin_preview_sqlserver_connection '{"alias":"erp","deployment":"sqlserver","server":"sql01.internal","port":1433,"database":"Sales","username":"reader","action":"create"}' --work review
bash ./lantide.sh call admin_create_sqlserver_connection @request.json --work review --expect-workspace sales
```

`request.json` 放 preview 的同一組欄位加 `preview_id`（Admin 另加 `password`；Execute 模式不要放密碼）。換帳密用 `admin_rebind_sqlserver_credential`，欄位相同。

3. Postgres／MySQL／SQLite（Admin）：先測試，再掛進工作區。

```bash
bash ./lantide.sh call admin_test_connection '{"alias":"pg_sales","db_type":"postgres","host":"pg01.internal","port":5432,"database":"sales","username":"reader"}' --work review
bash ./lantide.sh call admin_attach_connection '{"alias":"pg_sales","db_type":"postgres","host":"pg01.internal","port":5432,"database":"sales","username":"reader"}' --work review --expect-workspace sales
bash ./lantide.sh call admin_attach_connection '{"alias":"local_db","db_type":"sqlite","file_path":"D:\\data\\app.db"}' --work review --expect-workspace sales
```

已有 GUI 管理的憑證時優先用它，不要每次重傳明文密碼。

4. 維護連線狀態。

```bash
bash ./lantide.sh call admin_reconnect_connection '{"alias":"erp","idempotency_key":"reconnect-erp-2026-12-12"}' --work review --expect-workspace sales
bash ./lantide.sh call admin_detach_connection '{"alias":"erp","idempotency_key":"detach-erp-2026-12-12"}' --work review --expect-workspace sales
bash ./lantide.sh call admin_remove_connection '{"alias":"erp"}' --work review --expect-workspace sales
```

`detach` 保留設定、只斷線；`remove` 永久刪除設定。

5. 讀或刷新 schema，再從工作區側確認可查詢的表。

```bash
bash ./lantide.sh call admin_read_connection_schema '{"alias":"erp"}' --work review
bash ./lantide.sh call admin_refresh_connection_schema '{"alias":"erp"}' --work review
bash ./lantide.sh call show_tables '{"source_kind":"external_db","alias":"erp","connection_id":"<connection_id>"}' --work review
```

## 分支

| 情況 | 怎麼做 |
| --- | --- |
| Execute 連線 | 建立／重綁／重連／中斷會回 `pending_approval` 與 `review_id`（退出碼 `2`）；使用者在 **Pending Admin approvals** 核准；需要密碼時由 **Connections** 補齊 |
| Admin 連線 | 直接執行；讀 `ADMIN_OPERATION_WARNING`，保留 audit id |
| SQL Server／Azure SQL（ODBC） | staged-only：寫 `alias.schema.object` 的 DuckDB 相容 SQL，由 host 轉成 T-SQL 下推；**不可**在同一句裡混用本機檔案、快取、ATTACH 資料庫或 MCP 表 |
| SQL Server 要跨來源 | 兩步：先做單一來源的篩選查詢（persist tab 或 `run_query` 物化），再從快取名稱 `FROM`；混用會回 `SQLSERVER_CROSS_SOURCE_REQUIRES_MATERIALIZATION` |
| Postgres／MySQL／SQLite | 仍可用單句跨來源 JOIN |
| 遠端結果很大 | 回 `SQLSERVER_LARGE_REMOTE_WARNING_REQUIRED` 與 `warning_id`；向使用者確認後，帶 `acknowledge_large_remote_result: true` 與 `large_remote_warning_id` 重試 |
| `alias` 改名 | 舊的拖入 token 與歷史引用失效；不要猜替代名稱 |
| schema 過期 | 用 `admin_refresh_connection_schema`，再 `read_schema`（[B01](B01-schema.md)） |

## GUI 地標

- 頂端 **Pending Admin approvals**：Execute 連線的核准卡。
- **Connections**：SQL Server 與 Cloud folder 補齊憑證的表單。
- **Data** 側邊欄：連線下的表。

## 完成

- `admin_list_connections` 出現該 `alias`。
- `admin_read_connection_schema` 回出該連線的 schema。
- `show_tables` 以 `source_kind=external_db` 列出該連線的表，名稱為 `alias.schema.object`。

## 未完成

- 只做了 preview 或測試，沒有建立／掛入。
- 回執仍是 `pending_approval`（退出碼 `2`），或 Execute 的憑證 handoff 還停在 **Connections**。
- `admin_attach_connection` 失敗而 `admin_test_connection` 的結果被當成已連線。
- 查詢回 `SQLSERVER_CROSS_SOURCE_REQUIRES_MATERIALIZATION` 或未確認的大型結果警告。

## 相關

- [B01 讀 schema](B01-schema.md)、[B02 資料夾](B02-data-folders.md)、[B06 探索查詢](B06-exploration.md)、[B07 SQL 分頁](B07-sql-tabs.md)
- [核准與生命週期](../concepts/approval-and-lifecycle.md)、[GUI 地標](../concepts/gui-landmarks.md)
