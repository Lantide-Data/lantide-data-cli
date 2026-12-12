# 證據與血緣

## 探索與正式證據

| | 探索 | 正式證據 |
| --- | --- | --- |
| 呼叫 | `run_query`／`run_sql_tab`／`source_run_sql_tab` **不帶** `execution_plan_ref` | 同一組工具**帶** `execution_plan_ref` 與 `purpose` |
| 結果 | 可稽核，留在查詢步驟裡 | 寫入 Plan 的 execution progress（Steps） |
| 能不能當 Report 的關鍵數字 | 不能 | 可以 |

聊天裡的推論或數字不能替代 Lantide 的探索或正式證據；反過來，探索結果也不能因為「看起來合理」就被寫成 Report 的依據。

## `execution_plan_ref`

正式步驟要帶的物件：

```json
{"project_id": "<project>", "file_name": "01_plan.md", "plan_revision_digest": "sha256:…"}
```

- `file_name` 必須是 `_plan.md` 結尾的 Plan 檔。
- `plan_revision_digest` 必須等於**目前保存版本**的 digest；從 `read_plan` 的 `formal_evidence_ref_template` 複製。Plan 改過就要重讀。
- Plan 不是 `executing` 會回 `EXECUTION_PLAN_REF_INVALID`；digest 過期回 `EXECUTION_PLAN_REF_STALE`；Plan 已停止回 `PLAN_DEPRECATED`。
- `execution_plan_ref` 與 `post_execution_report_ref` 不能同時出現（`FORMAL_AND_POST_EXECUTION_REF_CONFLICT`）。

`purpose` 是這一步的簡短業務目的（最多 40 字），正式執行時必填，否則 `PURPOSE_REQUIRED`。

## Todo 與 Steps

- **Todo**：`write_plan_todo` 寫的執行待辦（sidecar，不是 Plan 正文）。它讓使用者看見打算怎麼做、做到哪裡；第一個正式 SQL 之前就要建立，里程碑時更新。
- **Steps**：帶 `execution_plan_ref` 的正式查詢與 Source Run 紀錄。

Todo 勾完不代表 Steps 有證據；探索查詢也不算正式步驟。結案前要把必要的 Todo 更新做完：`add_report` 成功會把 Plan 轉成 `executed`，之後不能再寫 Todo。

## 讀證據

| 問題 | 工具 |
| --- | --- |
| 這個數字怎麼來的 | `read_artifact_evidence_chain(project_id, file_name, input_kind, include_execution_records, include_execution_sql, max_depth)` |
| 這一步的 SQL 與結果 | `query_result(result_id)`、`list_query_steps(include_sql=true)` |
| 這個快取表的來源 SQL | `get_cache_source(tab_id \| cache_name \| result_id)` |
| 分頁目前的 SQL 與 lineage | `open_sql_tab(tab_id, include_lineage=true)` |

證據鏈的讀法：

- 先用 metadata 起步；需要重現或稽核時才要求 execution records 與 execution-time SQL。
- **直接執行的 Plan 是正式證據**；被取代或已停止的祖先是歷史脈絡，沿用前要重新評估。
- 鏈不明確、斷裂或截斷要明說；artifact 身分不清楚就問使用者，不要用「最新的一份」代替。
- 正式 `source_run_sql_tab` 的回執帶 `source_run_snapshot`（完整 DAG 與各節點執行時 SQL）；`list_query_steps` 只有 `snapshot_summary`。

## 沒接上時的警告

| 警告 | 意思 |
| --- | --- |
| `PLAN_STEPS_NOT_RECORDED` | 查詢成功，但沒帶 `execution_plan_ref`，Steps 沒更新 |
| `REPORT_LINEAGE_NOT_CAPTURED` | 結果沒有連到任何 Report |
| `PLAN_PULL_NOT_RECORDED` | 拉表沒有記到 Plan |
| `POST_EXECUTION_EVIDENCE_NOT_LINKED` | 補充證據沒有連到 Report |

出現這些警告時，該結果仍是探索或未連結的補充資料，不能宣稱已成為正式證據。

## 結案後的補充證據

Report 完成後，使用者要求補資料時：

1. 查詢帶 `post_execution_report_ref: {project_id, file_name}`（該 Report 必須已完成）。
2. 回執的 `post_execution_action_id` 保留下來。
3. `patch_report` 時帶 `evidence_action_ids`，把修訂連回補充證據。

`mcp_pull_table` 帶 `execution_plan_ref` 會自動把拉表記入 Plan；帶 `post_execution_report_ref` 會自動記成補充證據。

## 接續時

重連、壓縮或切區後，先 `status`（`get_analysis_context`），正式工作再 `read_artifact(type="plan", include_execution_record=true, include_execution_sql=true)`。不要憑記憶重建 opaque id，也不要從頭重跑已完成的步驟。
