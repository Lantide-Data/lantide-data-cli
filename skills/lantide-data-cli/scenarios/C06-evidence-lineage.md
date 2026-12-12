# C06 證據鏈

**目標**：回答「這個數字怎麼來的」，並在需要時能重現或稽核。
**連線**：Observe 以上（讀取）；All workspaces 連線要先綁定，或用 [A06](A06-cross-workspace-snapshot-read.md) 的快照讀取。
**工具**：[`read_artifact_evidence_chain`](../tools/read_artifact_evidence_chain.md)、[`read_artifact`](../tools/read_artifact.md)、[`list_project_files`](../tools/list_project_files.md)、[`open_sql_tab`](../tools/open_sql_tab.md)、[`list_query_steps`](../tools/list_query_steps.md)、[`query_result`](../tools/query_result.md)、[`get_cache_source`](../tools/get_cache_source.md)

## 前置條件

- 知道要查的是哪一份 artifact：Plan、Markdown Report 或 managed HTML Report 的 `file_name`。
- artifact 身分不明時先問使用者；不要用「最新的一份」或 context 裡的提示代替。
- 跨工作區的 artifact 要用快照讀取（[A06](A06-cross-workspace-snapshot-read.md)），不要切區。

## 流程

1. 先只讀 metadata，看鏈的形狀。

```bash
bash ./lantide.sh call read_artifact_evidence_chain '{"project_id":"sales-analysis","file_name":"01_report.md","input_kind":"report"}' --work review
```

`input_kind` 可省略；明確時填 `plan`、`report` 或 `html_report`。HTML Report 的 `file_name` 用來源 Markdown Report 的名字。

2. 需要重現或稽核時才展開執行紀錄與執行時 SQL。

```bash
bash ./lantide.sh call read_artifact_evidence_chain '{"project_id":"sales-analysis","file_name":"01_report.md","input_kind":"report","include_execution_records":true,"include_execution_sql":true,"max_depth":10}' --work review
```

`include_execution_sql` 需要 `include_execution_records=true`。`max_depth` 是 1 到 25，預設 10；被截斷時依回執的 `next_ref` 或載入更多欄位繼續（以回執為準）。

3. 判讀：

   - **直接執行的 Plan 是正式證據**；被取代或已 `deprecated` 的祖先是歷史脈絡，沿用前要重新評估。
   - 回執的 `agent_action` 與帶真實參數的 `next_steps` 會指出下一步該讀什麼。
   - 鏈不明確、斷裂或截斷要明說，不要補成看似完整的結論。

4. 比對目前腳本與執行時 SQL 的漂移。`open_sql_tab` 預設在背景開啟，不搶使用者的編輯器。

```bash
bash ./lantide.sh call open_sql_tab '{"tab_id":"<tab_id>","include_lineage":true}' --work review
```

發現漂移時，問使用者要用執行快照還是現況；只有要讓使用者看分頁時才加 `gui_bring_front: true`。

5. 對話連續性：查詢步驟、單一結果與快取來源各有分工。

```bash
bash ./lantide.sh call list_query_steps '{"limit":20,"include_sql":true}' --work review
bash ./lantide.sh call query_result '{"result_id":"<result_id>"}' --work review
bash ./lantide.sh call get_cache_source '{"result_id":"<result_id>"}' --work review
```

`get_cache_source` 的 `tab_id`、`cache_name`、`result_id` 三選一；`query_result` 已經沒有 `sql`（被清掉或過期）但快取還在時，用它取來源 SQL。

6. 重連、壓縮或切區後，用證據鏈恢復，不要靠聊天記憶。

## 分支

| 情況 | 處理 |
| --- | --- |
| 純 CSS 或視覺調整 | 免查證據鏈 |
| artifact 身分不明 | 問使用者；不要用最新檔或非權威的 context 提示代替 |
| 鏈斷裂或截斷 | 明說缺口；用讀回的 Plan、Steps 補足，補不到的標為未知 |
| 祖先 Plan 已 `deprecated` | 歷史脈絡；沿用前重新評估 |
| 進度是 `steps_not_migrated` 或空的 | 先警告；它不是執行快照，改用其他來源 |
| 執行紀錄裡的 SQL 與目前分頁不同 | 這是漂移；問使用者要用快照還是現況 |
| 只想知道最近做了什麼 | `list_query_steps`；它只有 `snapshot_summary`，需要完整 DAG 時看正式 `source_run_sql_tab` 的 `source_run_snapshot` |
| 要查另一個工作區的 artifact | [A06](A06-cross-workspace-snapshot-read.md) 的 `--in` 快照讀取 |
| Observe 連線 | 可讀；不能展開寫入類的修復 |

## GUI 地標

- Plan 分頁的 **Progress** 與 Steps：正式步驟與執行時 SQL。
- Report 分頁：正文與它引用的數字。
- SQL 分頁只在需要使用者看時才帶到前景。

## 完成

- 取得明確 root 的證據鏈回執，`status` 為 `ok`。
- 能指出每個數字對應的 Plan、step 與 SQL。
- 鏈的缺口、截斷、漂移與「未知」都已列出。

## 未完成

- 只讀了 metadata，卻宣稱已重現。
- 把 `deprecated` 的祖先當成正式證據。
- 用聊天記憶或 Report 的敘述代替證據鏈。
- 沒有揭露斷裂或截斷。

## 相關

- [證據與血緣](../concepts/evidence-and-lineage.md)、[產物與介面](../concepts/artifacts-and-surfaces.md)
- [C03 正式 SQL](C03-formal-sql.md)、[C05 結案 Report](C05-closeout-report.md)、[C07 Report 的四種修訂](C07-report-revisions.md)、[C09 HTML Report](C09-html-report.md)
- [A06 跨工作區快照讀取](A06-cross-workspace-snapshot-read.md)、[B08 快取與重算](B08-cache-and-recompute.md)
