# C07 修訂 Report、補證或開新一輪

**使用者可能說**：「把報告改一下」、「這個結論補上證據」、「這次把退貨排除再出一份」、「把兩份報告合成策劃簡報」。先區分是否要改原稿、取新數字、改分析契約，或只換呈現。

**前置條件**：用 workspace＋project＋file 定位，讀 `content_digest`、實際正文與證據鏈。需要的是 HTML 本身就走 [C09](C09-html-report.md)；有指定批註再串 [C08](C08-annotations.md)。兩者不是分析修訂路徑。

```bash
bash ./lantide.sh read_artifact '{"type":"report","project_id":"sales-analysis","file_name":"01_report.md"}' --work review --expect-workspace sales
bash ./lantide.sh read_artifact_evidence_chain '{"project_id":"sales-analysis","file_name":"01_report.md"}' --work review --expect-workspace sales
```

## 流程與分支

1. **有限修訂原稿**：同一 Report 的標題、措辭或局部表達，用 [`patch_report`](../tools/patch_report.md)。從正文精確複製 `old_text`，帶 `idempotency_key`、`change_context`（純呈現用 `presentation_only`）和 `context_operation_key`。不要自行更新數字或交換證據。刻意整稿替換是同一條路的例外，只有使用者明確要求才使用 [`update_report`](../tools/update_report.md)。

   ```bash
   bash ./lantide.sh patch_report @patch-report.json --work review --expect-workspace sales
   ```

2. **同契約補證並回連**：問題、口徑、範圍仍相同，且 Report 可接受結案後補證。用 [`run_query`](../tools/run_query.md) 等支援的查詢帶 `post_execution_report_ref` 與 `purpose`。等補證 ready，保留該操作的 evidence action ID，在 `patch_report` 以 `evidence_action_ids` 回連；讀證據鏈核對。普通探索的 `result_id` 不是 evidence action ID。若需要不同分母或期間，走下一條。

   ```bash
   bash ./lantide.sh run_query @supplement-query.json --work review --expect-workspace sales
   bash ./lantide.sh patch_report @patch-with-evidence.json --work review --expect-workspace sales
   bash ./lantide.sh read_artifact_evidence_chain '{"project_id":"sales-analysis","file_name":"01_report.md","include_execution_records":true}' --work review --expect-workspace sales
   ```

   `supplement-query.json`：

   ```json
   {"sql":"SELECT SUM(paid_amount) AS paid_amount FROM orders","purpose":"核對原報告同口徑總額","post_execution_report_ref":{"project_id":"sales-analysis","file_name":"01_report.md"}}
   ```

   SQL 只是形狀示例；實際查詢必須依原 Report 契約重建相同來源、期間和過濾。

3. **改契約，開新一輪**：新問題、期間、粒度、分母、核心來源或假設變了，不以原稿補證替代新分析。若原 Plan 尚執行中，先依 [C04](C04-revise-or-stop-plan.md) 保存可用證據並確認如何停止。走 [C01](C01-plan-authoring.md) → [C02](C02-plan-approval.md) → [C03](C03-formal-sql.md) → [C05](C05-closeout-report.md)。要引用舊稿，用 [`read_report`](../tools/read_report.md) 的 `upstream_ref_template` 鎖定版本，再傳給新 Plan 的 `upstream_report_refs`，區分舊稿引用和本輪證據。

4. **固定來源做衍生稿**：只換受眾、格式或敘事（例如合成簡報），鎖定每份來源的 file 和 digest，保留原數字與限制。若交接或使用者已指定 digest，先核對目前讀回是否仍相同；不符就停在來源確認，不得偷換成最新版本。若無法取得指定舊版，告知缺口，不覆寫現有來源來恢復。固定版本後不重跑取數、不改原稿、不因換版式就開 Plan。按指定交付路徑走 [C09](C09-html-report.md) 或 [C10](C10-delivery.md)；若使用者明確要一份新的正式 Markdown Report，再確認正式新產物契約。版本只有摘要或來源不可驗，明示衍生稿的證據限制。

## GUI 地標

Report 分頁的 **Visual／Markdown** 顯示確切稿件；**External MCP Activity** 核對修訂回執。改契約走指定 Plan 的 **Approve & Execute**，不是在舊 Report 內按 Save。衍生稿另外核對交付的檔案或連結版本。

## 完成

- 有限修訂：原 Report 讀回為預期新 revision，未改的數字和證據鏈保持。
- 同契約補證：查詢完成、action 已回連；讀回原 Report 和證據鏈。
- 新一輪：新 Plan 的當前版本取得獨立核准，證據和新 Report 實際保存；舊資料保留。
- 衍生稿：新交付物讀回正確，且可指出每份固定來源版本；舊稿未變。

## 未完成

只有探索結果、只收到暫存回執、補證 action 未回連、修訂仍引用錯誤證據／版本、把換版式當新取數，或把新口徑偽裝成原稿小改，都不能算完成。若原 Plan 尚執行中且寫入被擋，先辨別是結案還是重規劃，不為解除阻擋而擅自結案。
