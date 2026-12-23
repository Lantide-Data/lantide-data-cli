# A05 接續工作

**目標**：在新的對話、重連、context 壓縮或交接之後，用已保存的工作身分回到同一份工作，讀回目前的進度與變更，而不是從頭來或重新綁定。
**連線**：任意；需要該 profile 下已保存的 work。
**工具**：[`get_analysis_context`](../tools/get_analysis_context.md)、[`read_workspace_manifest`](../tools/read_workspace_manifest.md)、[`read_workspace_changes`](../tools/read_workspace_changes.md)、[`read_workspace_change`](../tools/read_workspace_change.md)、[`read_artifact`](../tools/read_artifact.md)、[`read_artifact_evidence_chain`](../tools/read_artifact_evidence_chain.md)；CLI 的 `status`、`resume`。

## 前置條件

- 已完成 [A01](A01-setup.md)。
- 知道 profile 與 work 名稱。`status` 的 `work` 不是 `null`，代表本機有這份工作的 owner key。

## 流程

1. 先看狀態（不改變任何綁定）：

   ```bash
   bash ./lantide.sh status --work review
   ```

   看 `work`、`workspace_id`、`local_transition`。`local_transition` 存在表示有一次綁定或切區還沒收尾。

2. 接續並核對：

   ```bash
   bash ./lantide.sh resume --work review --expect-workspace sales
   ```

   `resume` 用已保存的 key 讀 context；`workspace_id` 必須與 `--expect-workspace` 相符。既有綁定有效且沒有未完成的轉移時，只讀確認，不拿工作鎖；需要恢復失效綁定或收尾時才拿鎖。

3. 讀工作區 manifest：

   ```bash
   bash ./lantide.sh call read_workspace_manifest --work review
   bash ./lantide.sh call read_workspace_manifest '{"project_id":"sales-analysis","cursor":"<next_cursor>"}' --work review
   ```

   第一頁就有 `work_notes`、`timeline`（每輪 Plan 與它的 Report）、`analysis_pivots`（由舊到新的分析轉折）、`recent_changes`、`resume_cursor`、`coverage`、`reader_guidance`。`has_more` 為 `true` 時帶 `next_cursor` 繼續讀到 `false`。

4. 讀快照之後的變更。`project_id` 過濾要與讀 manifest 時完全相同（都省略，或都填同一個）：

   ```bash
   bash ./lantide.sh call read_workspace_changes '{"project_id":"sales-analysis","since_cursor":"<resume_cursor>"}' --work review
   bash ./lantide.sh call read_workspace_change '{"change_seq":42}' --work review
   ```

   讀到 `has_more` 為 `false`，保留 `next_cursor` 作為下次的 `since_cursor`。事件帶 `detail_required` 時，用 `read_workspace_change` 看理由與依據。要讀快照**之前**的歷史，就省略 `since_cursor`。

5. 依任務讀受影響的正文與血緣；正式工作要讀回 Plan 的執行紀錄：

   ```bash
   bash ./lantide.sh call read_artifact '{"type":"plan","project_id":"sales-analysis","file_name":"01_plan.md","include_execution_record":true,"include_execution_sql":true}' --work review
   bash ./lantide.sh call read_artifact_evidence_chain '{"project_id":"sales-analysis","file_name":"01_report.md"}' --work review
   ```

6. 有新的決定、發現、阻礙或交接內容就寫工作筆記（[D03](D03-work-notes-and-skills.md)）；正在執行 Plan 時接續 Todo，不要從頭重跑已完成的步驟（[C03](C03-formal-sql.md)）。

7. 使用者要求把工作交給另一個 Agent 時：
   - 原 Agent 透過使用者選的私有管道提供 owner key、目前工作區與簡短進度；不把 key 寫進 artifact、筆記或日誌。
   - 接手者用**同一份本機狀態**，先 `resume` 讀回目前進度與工作區綁定，再依回傳的 context 工作。
   - 原 Agent 停手，避免同時切區或寫入。共用 key 不等於獨占移交。
   - CLI 沒有「匯入既有 owner key」的命令：接手者必須能讀到同一份本機狀態（同一台機器、同一個 `LANTIDE_CLI_HOME`、同一個 `--work`）。讀不到時，不要用 `bind` 冒充接續；改由使用者在同一份狀態上交接或確認重開工作。

## 分支

| 情況 | 處理 |
| --- | --- |
| `resume` 回 `CLI_WORK_MISSING` | 沒有已保存的 key。若 `status` 有 `local_transition.kind: "bind"`，是首次綁定沒拿到回執：只有**完全相同**的 `bind` 命令（profile、work、工作區、旗標都一樣）能沿用原 idempotency key 恢復。否則要求明確交接，不要用 `bind` 假裝接續 |
| `status` 回 `OWNER_KEY_INVALID` 並附 `next_action.command: "resume"` | 沿用回執的 `work` 與 `expected_workspace_id` 執行 `resume`。重綁成功回 `binding: "recreated"`；Plan 版本核准仍保留，但不要假定舊會話記憶或即時查詢快取仍有效 |
| `resume` 仍回 `OWNER_KEY_INVALID` 或 `WORKSPACE_OCCUPIED` | CLI 未能重綁（例如有未完成的切區，或原工作區已有 writer）。保留現況，不另起 work 或踢人來繞過 |
| `status` 顯示 `local_transition.kind: "resume"`，或提示對同一 work 執行 `resume` | 若上次重綁沒有回執，以相同 work／工作區重跑 `resume`；CLI 沿用原重試鍵，不重放工作操作 |
| `resume` 回 `WORKSPACE_BINDING_MISMATCH` | `status` 看後端實際綁定；不要 `bind` |
| 有未完成的切區（`local_transition.kind: "switch"`） | `resume` 會核對並收尾。若後端仍停在舊工作區，會回 `CLI_WORK_SWITCH_UNCERTAIN`：等進行中的切換結束，再重試**同一個** `switch` |
| 有未完成的綁定時呼叫工作工具 | `CLI_WORK_BINDING_UNCERTAIN`：先處理完那次綁定；探索讀取不受影響 |
| `CLI_RESULT_UNKNOWN` | 請求已送出但沒有可驗證的回執：先 `status` 或查對應 operation，不重送 |
| `resume` 回 `CLI_WORK_BUSY` | 另一程序正持有工作鎖。等該操作完成，再用回執 `next_action` 的 work 和預期工作區執行 `status`；不要重綁或清除活動中的鎖 |
| manifest 回 `CURSOR_RESET_REQUIRED` | 從 manifest 重新開始讀 |
| `coverage` 為 `baseline_only` 或有 `coverage_gap` | 揭露缺少的歷史，改以目前正文為準 |
| manifest 標示 `drift` | 重讀現況，不要把歷史語意當成現在的事實 |
| `CONTEXT_RECOVERY_REQUIRED`／`CONTEXT_INDEX_UNAVAILABLE` | 停止依賴索引，請有寫入權限的一方或使用者恢復；Observe 不能自行修復 |
| 正文 `content_digest` 與導航的 `expected_content_digest` 不符 | 重讀正文 |
| Observe 連線 | 只能讀；不能寫工作筆記 |
| context 被壓縮過 | 即使 Skill 收據與入口版本相符，也要重讀指引與 Plan |

## GUI 地標

- **External MCP Activity**：核對這份工作實際的 initialize、resource read、tool call、審批與錯誤；**History** 可切換過往 session，藍點只是未讀，不代表仍連線。
- Plan 分頁的 **Progress**：看 Steps 與執行進度。
- **Agent Integration**：session 是否 active、是否被 **Disconnect session** 或撤銷。

## 完成

- `resume` 退出碼 `0`，回執 `workspace_id` 與 `--expect-workspace` 相符。
- manifest 讀到 `has_more: false`；`read_workspace_changes` 讀到 `has_more: false` 並保存 `next_cursor`。
- 受影響的 artifact 與證據鏈已重讀；正在執行的 Plan 已讀回執行紀錄。

## 未完成

- 只跑 `status`，沒有 `resume` 核對。
- manifest 只讀第一頁，或把 `work_notes` 當成核准、證據或執行授權。
- key 遺失或失效卻直接 `bind` 同一個 work 名稱。
- 交接後原 Agent 仍在寫入同一份工作。
- 把 `label`、舊 cursor 或記憶中的 opaque id 當成現況。

## 相關

- [A03 定位與切換工作區](A03-locate-and-switch-workspace.md)、[A07 排查](A07-troubleshooting.md)、[C03 正式 SQL 與證據](C03-formal-sql.md)、[D03 工作筆記與 Skill](D03-work-notes-and-skills.md)、[D06 審閱與活動](D06-reviews-and-activity.md)
- [身分與狀態](../concepts/identity-and-state.md)、[證據與血緣](../concepts/evidence-and-lineage.md)
