# C03 正式 SQL 與證據

**目標**：在已核准的 Plan 版本下執行查詢，讓每一步寫入 Plan 的 execution progress，成為 Report 可以引用的正式證據。
**連線**：Execute 或 Admin。
**工具**：[`load_skill`](../tools/load_skill.md)、[`read_skill_resource`](../tools/read_skill_resource.md)、[`read_plan`](../tools/read_plan.md)、[`write_plan_todo`](../tools/write_plan_todo.md)、[`run_query`](../tools/run_query.md)、[`create_sql_tab`](../tools/create_sql_tab.md)、[`run_sql_tab`](../tools/run_sql_tab.md)、[`source_run_sql_tab`](../tools/source_run_sql_tab.md)、[`open_sql_tab`](../tools/open_sql_tab.md)、[`list_query_steps`](../tools/list_query_steps.md)、[`query_result`](../tools/query_result.md)、[`sql_tab_result`](../tools/sql_tab_result.md)

## 前置條件

- Plan 狀態是 `executing`，而且核准的就是目前保存版本。
- 已載入 `lantide:plan-execution` 與它的啟動資源（`references/startup-and-resume.md`、`references/plan-contract.md`、`references/todo-progress.md`；外部 MCP 再讀 `references/mcp-execution-context.md`）。
- 已從 `read_plan` 取得 `formal_evidence_ref_template`。核准本身不會載入方法論，也不會建立進度。

## 流程

1. 啟動：載入方法論、讀回 Plan。

```bash
bash ./lantide.sh call load_skill '{"skill_id":"lantide:plan-execution"}' --work review
bash ./lantide.sh call read_skill_resource '{"skill_id":"lantide:plan-execution","relative_path":"references/startup-and-resume.md"}' --work review
bash ./lantide.sh call read_plan '{"project_id":"sales-analysis","file_name":"01_plan.md","mode":"outline"}' --work review
```

2. 第一個正式 SQL 之前建立 Todo。Todo 是 sidecar 檔，不是 Plan 正文。

```bash
bash ./lantide.sh call write_plan_todo @todo.json --work review --expect-workspace sales
```

`todo.json`：

```json
{
  "todo_markdown": "- [ ] 步驟 1：彙總每月營收\n- [ ] 步驟 2：計算月增率\n- [ ] 步驟 3：核對分母",
  "execution_plan_ref": {"project_id": "sales-analysis", "file_name": "01_plan.md", "plan_revision_digest": "sha256:…"}
}
```

外部 `write_plan_todo` 必帶 `execution_plan_ref`（否則 `EXECUTION_PLAN_REF_REQUIRED`）；另外給的 `project_id`／`file_name` 必須與 ref 一致。已完成項寫成 `- [x] {步驟} - {一句話發現}`，待辦項保持簡短；清單有「寫 Report」這一項時，用 `report_todo_label` 指出它的精確文字（結案在 [C05](C05-closeout-report.md)）。

3. 執行正式查詢。`purpose` 必填且最多 40 字。

```bash
bash ./lantide.sh call run_query @formal-query.json --work review --expect-workspace sales
```

`formal-query.json`：

```json
{
  "sql": "SELECT month, SUM(revenue) AS revenue FROM sales GROUP BY month ORDER BY month",
  "purpose": "彙總每月營收",
  "execution_plan_ref": {"project_id": "sales-analysis", "file_name": "01_plan.md", "plan_revision_digest": "sha256:…"}
}
```

回執會帶 `result_id` 與最多 200 筆預覽列；`cached_table_name` 只有在物化時才出現。

4. 分頁與 Source Run。Plan 宣告 `persist_tab_dag` 的 Pipeline Stage 時，新分頁要帶 `label`。

```bash
bash ./lantide.sh call create_sql_tab '{"name":"02_cohort","content":"SELECT …","project_id":"sales-analysis","label":"plan:01_plan.md · step:02 · Build customer cohort"}' --work review --expect-workspace sales
bash ./lantide.sh call run_sql_tab '{"tab_id":"<tab_id>","purpose":"建立客群分組","execution_plan_ref":{"project_id":"sales-analysis","file_name":"01_plan.md","plan_revision_digest":"sha256:…"}}' --work review --expect-workspace sales
bash ./lantide.sh call source_run_sql_tab '{"tab_id":"<tab_id>","purpose":"重建上游並更新客群","execution_plan_ref":{"project_id":"sales-analysis","file_name":"01_plan.md","plan_revision_digest":"sha256:…"}}' --work review --expect-workspace sales
```

`label` 只是探索提示；不要加 `report:` 前綴，也不要改既有分頁的 label。正式 `source_run_sql_tab` 的回執會帶 `source_run_snapshot`（完整 DAG 與各節點執行時 SQL）。普通 Run 用目前輸入與快取，不等於重建上游。

5. 檢查進度與結果。

```bash
bash ./lantide.sh call list_query_steps '{"limit":20,"include_sql":true}' --work review
bash ./lantide.sh call query_result '{"result_id":"<result_id>"}' --work review
```

6. 每個有意義的里程碑更新 Todo；完成必要的更新後才結案。Todo 勾完不代表 Steps 有證據。

## 分支

| 情況 | 處理 |
| --- | --- |
| 忘了帶 `execution_plan_ref` | 查詢會成功但回 `PLAN_STEPS_NOT_RECORDED`；重讀 Plan 後帶 ref 重跑 |
| 沒帶 `purpose` | `PURPOSE_REQUIRED` |
| Plan 內容改過 | `EXECUTION_PLAN_REF_STALE`：重讀 Plan 取新 digest |
| Plan 已停止 | `PLAN_DEPRECATED`：走 [C04](C04-revise-or-stop-plan.md) |
| 正式步驟失敗 | 失敗也要留著；不要把失敗查詢當證據，也不要無限重試 |
| 只想先看數字再決定 | 走 [B06](B06-exploration.md) 的探索查詢；不能當 Report 依據 |
| SQL Server 要跨來源 | 兩步：先做單一來源的 persist tab 或 materialized `run_query`，再從快取名稱 `FROM` |
| 大型遠端結果 | `SQLSERVER_LARGE_REMOTE_WARNING_REQUIRED`：先告知使用者，確認後帶 `acknowledge_large_remote_result=true` 與 `large_remote_warning_id` |
| 需要統計方法 | 走 [B09](B09-statistics.md)；統計工具要 `_approval_ack` |
| 中斷後恢復 | `resume` → `read_plan`（`include_execution_record`）→ 檢查 Todo 與 Steps，不重跑已完成步驟 |
| **Project changes** 是 **Block** | 執行查詢不受影響；`create_sql_tab` 這類結構變更會被擋 |

## GUI 地標

- Plan 分頁工具列的 **Progress** 與 Plan 的 Steps：正式步驟會出現在這裡。
- SQL 分頁預設在背景開啟；只有要讓使用者看時才帶 `gui_bring_front=true`。
- External MCP Activity 會記錄每次 tool call 與審批結果。

## 完成

- `list_query_steps` 與 Plan 的 execution progress 出現帶 Plan 的正式步驟。
- `run_query` 回執 `status: "ok"`，`result_id` 可用 `query_result` 讀回。
- Todo 反映目前進度；已完成的項目附一句話發現。
- 每一個要進 Report 的數字都能對到某一步正式步驟。

## 未完成

- 只有探索查詢，或回執帶 `PLAN_STEPS_NOT_RECORDED`。
- Todo 還沒建立，或停在舊狀態。
- 步驟只存在於聊天，沒有寫入 Plan 的 execution progress。
- 用 Todo 的勾選代替 Steps。

## 相關

- [證據與血緣](../concepts/evidence-and-lineage.md)、[核准與生命週期](../concepts/approval-and-lifecycle.md)
- [C02 Plan 核准](C02-plan-approval.md)、[C04 修訂或停止](C04-revise-or-stop-plan.md)、[C05 結案 Report](C05-closeout-report.md)、[C06 證據鏈](C06-evidence-lineage.md)
- [B06 探索查詢](B06-exploration.md)、[B07 SQL 分頁](B07-sql-tabs.md)、[B08 快取與重算](B08-cache-and-recompute.md)、[B09 統計分析](B09-statistics.md)
